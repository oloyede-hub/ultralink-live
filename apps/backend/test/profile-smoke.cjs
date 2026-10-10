// Local HTTP/database smoke check. Creates random synthetic fixtures, then deletes only those fixtures.
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { Client } = require('pg');
const { JwtService } = require('@nestjs/jwt');
const bcrypt = require('bcrypt');
require('dotenv').config({ path: '../../.env.development', quiet: true });
const database = new URL(process.env.DATABASE_URL);
if (!['localhost', '127.0.0.1'].includes(database.hostname))
  throw Error('Local database only.');
const origin = 'http://127.0.0.1:3106';
const users = [randomUUID(), randomUUID()],
  workspaces = [randomUUID(), randomUUID()],
  sessionIds = [randomUUID(), randomUUID(), randomUUID()];
const client = new Client({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
});
const token = (userId, sid) =>
  new JwtService().sign(
    { sub: userId, sid, role: 'USER' },
    { secret: process.env.JWT_SECRET, expiresIn: '10m' },
  );
let server;
async function request(
  route,
  method = 'GET',
  body,
  access = token(users[0], sessionIds[0]),
) {
  const headers = access ? { Authorization: `Bearer ${access}` } : {};
  if (body && !(body instanceof FormData))
    headers['Content-Type'] = 'application/json';
  const response = await fetch(origin + route, {
    method,
    headers,
    body:
      body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(8000),
  });
  return { status: response.status, data: await response.json() };
}
async function run() {
  await client.connect();
  try {
    const portCheck = await fetch(origin + '/profile', {
      signal: AbortSignal.timeout(500),
    }).catch(() => null);
    assert.equal(portCheck, null, 'Smoke-test port must be unused');
    server = spawn(process.execPath, ['dist/src/main.js'], {
      windowsHide: true,
      stdio: 'ignore',
      env: {
        ...process.env,
        NODE_ENV: 'development',
        NODE_PATH: path.resolve('dist'),
        PORT: '3106',
        SUPABASE_URL: '',
        SUPABASE_KEY: '',
        SUPABASE_ANON_KEY: '',
        SUPABASE_SERVICE_ROLE_KEY: '',
      },
    });
    let ready = false;
    for (let i = 0; i < 100; i++) {
      const response = await fetch(origin + '/profile', {
        signal: AbortSignal.timeout(500),
      }).catch(() => null);
      if (response) {
        assert.equal(response.status, 401);
        ready = true;
        break;
      }
      if (server.exitCode !== null)
        throw Error('Local backend could not start');
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    assert.ok(ready, 'Local backend started with the complete module graph');
    const hash = await bcrypt.hash('OldPassword123!', 10);
    for (const [i, id] of users.entries()) {
      await client.query(
        'INSERT INTO "User" (id,email,"firstName","lastName","updatedAt","profileCompleted") VALUES ($1,$2,$3,$4,NOW(),true)',
        [
          id,
          `profile-smoke-${id}@example.invalid`,
          'Synthetic',
          i ? 'Foreign' : 'Self',
        ],
      );
    }
    await client.query(
      'INSERT INTO "AuthAccount" (id,"userId",provider,"passwordHash","updatedAt") VALUES ($1,$2,\'PASSWORD\',$3,NOW())',
      [randomUUID(), users[0], hash],
    );
    for (const [i, sid] of sessionIds.entries())
      await client.query(
        'INSERT INTO "Session" (id,"userId","refreshTokenHash","expiresAt","updatedAt") VALUES ($1,$2,$3,NOW()+INTERVAL \'1 day\',NOW())',
        [sid, users[i === 2 ? 1 : 0], 'synthetic-refresh-hash'],
      );
    for (const [i, id] of workspaces.entries()) {
      await client.query(
        'INSERT INTO "Workspace" (id,name,slug,"ownerId","updatedAt") VALUES ($1,$2,$3,$4,NOW())',
        [id, 'Synthetic profile workspace', `profile-smoke-${id}`, users[i]],
      );
      await client.query(
        'INSERT INTO "WorkspaceMember" (id,"workspaceId","userId",role,"updatedAt") VALUES ($1,$2,$3,\'OWNER\',NOW())',
        [randomUUID(), id, users[i]],
      );
    }
    await client.query(
      'INSERT INTO "WorkspaceMember" (id,"workspaceId","userId",role,"updatedAt") VALUES ($1,$2,$3,\'EXPERT\',NOW())',
      [randomUUID(), workspaces[1], users[0]],
    );
    const profile = await request('/profile');
    assert.equal(profile.status, 200);
    assert.equal(profile.data.id, users[0]);
    assert.equal(profile.data.hasPassword, true);
    for (const field of [
      'authAccounts',
      'sessions',
      'emailVerificationToken',
      'passwordHash',
      'auditLogs',
    ])
      assert.equal(field in profile.data, false);
    assert.equal((await request('/profile', 'GET', undefined, '')).status, 401);
    assert.equal(
      (
        await request('/profile', 'PATCH', {
          userId: users[1],
          email: 'other@example.invalid',
          role: 'SUPER_ADMIN',
        })
      ).status,
      400,
    );
    const edited = await request('/profile', 'PATCH', {
      firstName: 'Updated',
      bio: 'Synthetic smoke test',
      phoneNumber: '+234 803 123 4567',
      yearsExperience: 4,
    });
    assert.equal(edited.status, 200);
    assert.equal(edited.data.firstName, 'Updated');
    assert.equal(
      (
        await client.query('SELECT "firstName" FROM "User" WHERE id=$1', [
          users[1],
        ])
      ).rows[0].firstName,
      'Synthetic',
    );
    assert.equal(
      (await request('/profile', 'PATCH', { firstName: null })).status,
      400,
    );
    assert.equal(
      (await request('/profile', 'PATCH', { bio: 'x'.repeat(501) })).status,
      400,
    );
    assert.equal(
      (await request('/profile/preferences', 'PATCH', { darkMode: 'false' }))
        .status,
      400,
    );
    assert.equal(
      (await request('/profile/preferences', 'PATCH', { darkMode: null }))
        .status,
      400,
    );
    assert.equal(
      (
        await request('/profile/preferences', 'PATCH', {
          timezone: 'Fake/Zone',
        })
      ).status,
      400,
    );
    const prefs = await request('/profile/preferences', 'PATCH', {
      darkMode: true,
      emailNotifications: false,
      desktopNotifications: false,
      timezone: 'Africa/Lagos',
    });
    assert.equal(prefs.status, 200);
    assert.equal((await request('/profile')).data.darkMode, true);
    assert.equal(prefs.data.emailNotifications, false);
    const memberships = await request('/profile/workspaces');
    assert.equal(memberships.status, 200);
    assert.equal(memberships.data.length, 2);
    assert.deepEqual(
      new Set(memberships.data.map((m) => m.role)),
      new Set(['OWNER', 'EXPERT']),
    );
    const fakePhoto = new FormData();
    fakePhoto.append(
      'avatar',
      new Blob(['<svg/>'], { type: 'image/png' }),
      'fake.png',
    );
    assert.equal(
      (await request('/profile/avatar', 'POST', fakePhoto)).status,
      400,
    );
    const ownSessions = await request('/sessions');
    assert.equal(ownSessions.status, 200);
    assert.equal(ownSessions.data.length, 2);
    assert.equal(ownSessions.data.filter((s) => s.current).length, 1);
    assert.equal('refreshTokenHash' in ownSessions.data[0], false);
    assert.equal(
      (await request('/sessions/' + sessionIds[2], 'DELETE')).status,
      404,
    );
    assert.equal(
      (await request('/sessions/' + sessionIds[0], 'DELETE')).status,
      400,
    );
    assert.equal(
      (await request('/sessions/' + sessionIds[1], 'DELETE')).status,
      200,
    );
    assert.equal(
      (
        await request(
          '/profile',
          'GET',
          undefined,
          token(users[0], sessionIds[1]),
        )
      ).status,
      401,
    );
    assert.equal(
      (
        await request('/auth/change-password', 'POST', {
          currentPassword: 'Incorrect123!',
          newPassword: 'NewPassword123!',
        })
      ).status,
      401,
    );
    assert.equal(
      (
        await request('/auth/change-password', 'POST', {
          currentPassword: 'OldPassword123!',
          newPassword: 'NewPassword123!',
        })
      ).status,
      200,
    );
    const savedHash = (
      await client.query(
        'SELECT "passwordHash" FROM "AuthAccount" WHERE "userId"=$1',
        [users[0]],
      )
    ).rows[0].passwordHash;
    assert.equal(await bcrypt.compare('NewPassword123!', savedHash), true);
    assert.equal((await request('/profile')).status, 200);
    console.log(
      'Passed local profile HTTP/database smoke: authentication, safe responses, field allowlists, strict validation, persistence, membership isolation, forged-image rejection, session ownership/revocation, password hashing. Synthetic fixtures cleaned up.',
    );
  } finally {
    server?.kill();
    for (const table of [
      'WorkspaceMember',
      'Session',
      'AuthAccount',
      'AuditLog',
    ])
      await client.query(
        `DELETE FROM "${table}" WHERE "userId"=ANY($1::uuid[])`,
        [users],
      );
    await client.query('DELETE FROM "Workspace" WHERE id=ANY($1::uuid[])', [
      workspaces,
    ]);
    await client.query('DELETE FROM "User" WHERE id=ANY($1::uuid[])', [users]);
    await client.end();
  }
}
run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
