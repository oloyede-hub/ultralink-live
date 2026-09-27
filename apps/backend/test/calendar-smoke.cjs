// Opt-in local integration checks using isolated fixtures and an ephemeral API.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const path = require('node:path');
require('dotenv').config({
  path: path.resolve(__dirname, '../../../.env.development'),
  quiet: true,
});
if (process.env.RUN_CALENDAR_SMOKE !== '1')
  throw new Error('Set RUN_CALENDAR_SMOKE=1 to run.');
if (
  !['localhost', '127.0.0.1', '[::1]'].includes(
    new URL(process.env.DATABASE_URL).hostname,
  )
)
  throw new Error('Local database only.');
const { NestFactory } = require('@nestjs/core');
const { ValidationPipe } = require('@nestjs/common');
const { JwtService } = require('@nestjs/jwt');
const { AppModule } = require('../dist/src/app.module');
const { PrismaService } = require('../dist/src/prisma/prisma.service');
const { CalendarService } = require('../dist/src/calendar/calendar.service');
const prisma = new PrismaService();
const workspaceId = randomUUID(),
  foreignWorkspace = randomUUID();
const ids = Object.fromEntries(
  ['owner', 'manager', 'operator', 'expert', 'outsider'].map((role) => [
    role,
    randomUUID(),
  ]),
);
const tokens = Object.fromEntries(
  Object.entries(ids).map(([role, id]) => [
    role,
    new JwtService().sign(
      { sub: id, sid: randomUUID(), role: 'USER' },
      { secret: process.env.JWT_SECRET, expiresIn: '10m' },
    ),
  ]),
);
const now = Date.now(),
  startsAt = new Date(now + 86400000),
  endsAt = new Date(now + 88200000);
const range = {
  start: new Date(now - 86400000).toISOString(),
  end: new Date(now + 7 * 86400000).toISOString(),
  scope: 'all',
};
let app,
  base,
  checks = 0;
async function http(
  role,
  workspace = workspaceId,
  query = range,
  status = 200,
) {
  const response = await fetch(
    base +
      '/workspaces/' +
      workspace +
      '/calendar?' +
      new URLSearchParams(query),
    {
      signal: AbortSignal.timeout(15000),
      headers: role ? { Authorization: 'Bearer ' + tokens[role] } : {},
    },
  );
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  checks++;
  return data;
}
async function run() {
  try {
    app = await NestFactory.create(AppModule, { logger: false });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.listen(0, '127.0.0.1');
    base = await app.getUrl();
    await prisma.user.createMany({
      data: Object.values(ids).map((id) => ({
        id,
        email: id + '@calendar-test.invalid',
        firstName: 'Calendar',
        lastName: 'Test',
      })),
    });
    await prisma.workspace.createMany({
      data: [
        {
          id: workspaceId,
          ownerId: ids.owner,
          name: 'Calendar smoke',
          slug: randomUUID(),
        },
        {
          id: foreignWorkspace,
          ownerId: ids.outsider,
          name: 'Foreign calendar smoke',
          slug: randomUUID(),
        },
      ],
    });
    const members = {};
    for (const [role, userId] of Object.entries(ids))
      members[role] = await prisma.workspaceMember.create({
        data: {
          workspaceId: role === 'outsider' ? foreignWorkspace : workspaceId,
          userId,
          role: role === 'outsider' ? 'EXPERT' : role.toUpperCase(),
        },
      });
    const cases = [];
    for (const [index, creator] of [
      'owner',
      'operator',
      'owner',
      'outsider',
    ].entries())
      cases.push(
        await prisma.clinicalCase.create({
          data: {
            workspaceId: index === 3 ? foreignWorkspace : workspaceId,
            createdById: ids[creator],
            title: 'Calendar fixture ' + index,
            modality: 'ULTRASOUND',
            priority: 'NORMAL',
            status: 'OPEN',
          },
        }),
      );
    const records = [];
    for (let i = 0; i < 4; i++)
      records.push(
        await prisma.scheduledCollaboration.create({
          data: {
            clinicalCaseId: cases[i].id,
            clientRequestId: randomUUID(),
            startsAt,
            endsAt,
            requesterMemberId:
              members[i === 1 ? 'operator' : i === 3 ? 'outsider' : 'owner'].id,
            expertMemberId: members[i === 0 ? 'expert' : 'outsider'].id,
          },
        }),
      );
    await prisma.clinicalCaseAssignment.create({
      data: {
        clinicalCaseId: cases[0].id,
        memberId: members.expert.id,
        assignedById: ids.owner,
        status: 'ACCEPTED',
      },
    });
    const live = await prisma.liveSession.create({
      data: {
        clinicalCaseId: cases[0].id,
        startedById: ids.owner,
        provider: 'TEXT',
        roomId: randomUUID(),
        status: 'ACTIVE',
        startedAt: new Date(now - 60000),
        participants: {
          create: [
            { memberId: members.owner.id, role: 'HOST' },
            { memberId: members.expert.id, role: 'EXPERT' },
          ],
        },
      },
    });
    await http(null, workspaceId, range, 401);
    const owner = await http('owner');
    assert.equal(owner.events.length, 4);
    assert.ok(owner.events.every((e) => e.workspaceId === workspaceId));
    assert.equal(
      owner.events.find((e) => e.collaborationId === records[1].id).canCancel,
      false,
    );
    assert.equal((await http('manager')).events.length, 4);
    const operator = await http('operator');
    assert.equal(operator.events.length, 1);
    assert.equal(operator.events[0].caseId, cases[1].id);
    assert.equal(operator.events[0].canCancel, true);
    const expert = await http('expert');
    assert.equal(expert.events.length, 2);
    assert.ok(expert.events.every((e) => e.caseId === cases[0].id));
    assert.ok(expert.events.every((e) => !e.canCancel));
    await http('outsider', workspaceId, range, 403);
    await http('owner', foreignWorkspace, range, 403);
    await http('owner', workspaceId, { ...range, end: range.start }, 400);
    const pending = await http('owner', workspaceId, {
      ...range,
      type: 'SCHEDULED_COLLABORATION',
      status: 'pending',
    });
    assert.equal(pending.events.length, 3);
    await http('owner', workspaceId, { ...range, scope: 'invalid' }, 400);
    // Exercise additional semantics through the same service without exceeding the API rate limit.
    const service = app.get(CalendarService);
    const list = (role, patch = {}) =>
      service.list(workspaceId, ids[role], { ...range, ...patch });
    assert.equal(
      (
        await list('owner', {
          start: startsAt.toISOString(),
          type: 'LIVE_COLLABORATION',
        })
      ).events.length,
      0,
    );
    assert.equal(
      (await list('operator', { scope: 'created' })).events.length,
      1,
    );
    assert.equal(
      (await list('expert', { scope: 'assigned' })).events.length,
      2,
    );
    assert.equal((await list('manager', { scope: 'mine' })).events.length, 0);
    assert.equal(
      (
        await list('owner', {
          start: endsAt.toISOString(),
          end: new Date(now + 3 * 86400000).toISOString(),
          type: 'SCHEDULED_COLLABORATION',
        })
      ).events.length,
      0,
    );
    const originalId = 'collaboration:' + records[0].id;
    await prisma.scheduledCollaboration.update({
      where: { id: records[0].id },
      data: { status: 'ACCEPTED', liveSessionId: live.id },
    });
    const accepted = await list('owner');
    assert.equal(accepted.events.length, 3);
    assert.equal(
      accepted.events.filter((e) => e.caseId === cases[0].id).length,
      1,
    );
    assert.equal(
      accepted.events.find((e) => e.id === originalId).status,
      'active',
    );
    assert.equal(
      accepted.events.find((e) => e.id === originalId).canJoin,
      true,
    );
    await prisma.liveSession.update({
      where: { id: live.id },
      data: { status: 'ENDED', endedAt: new Date() },
    });
    const ended = (await list('expert')).events.find(
      (e) => e.id === originalId,
    );
    assert.equal(ended.status, 'completed');
    assert.equal(ended.canJoin, false);
    await prisma.scheduledCollaboration.update({
      where: { id: records[1].id },
      data: { status: 'CANCELLED' },
    });
    assert.equal((await list('operator')).events.length, 0);
    assert.equal(
      (await list('operator', { status: 'cancelled' })).events.length,
      1,
    );
    await prisma.scheduledCollaboration.update({
      where: { id: records[2].id },
      data: {
        startsAt: new Date(now - 3600000),
        endsAt: new Date(now - 1800000),
      },
    });
    assert.equal((await list('owner', { status: 'expired' })).events.length, 1);
    await prisma.clinicalCaseAssignment.deleteMany({
      where: { clinicalCaseId: cases[0].id },
    });
    await prisma.scheduledCollaboration.update({
      where: { id: records[0].id },
      data: { status: 'DECLINED' },
    });
    assert.equal((await list('expert', { status: 'all' })).events.length, 0);
    await assert.rejects(
      list('owner', { end: new Date(now + 90 * 86400000).toISOString() }),
      /62 days/,
    );
    console.log(
      'Passed ' +
        checks +
        ' Calendar HTTP checks and service assertions: roles, workspace isolation, scopes, ranges, status changes, permission revocation, join/cancel actions, and session deduplication.',
    );
  } finally {
    await prisma.workspace.deleteMany({
      where: { id: { in: [workspaceId, foreignWorkspace] } },
    });
    await prisma.user.deleteMany({ where: { id: { in: Object.values(ids) } } });
    await prisma.$disconnect();
    if (app) await app.close();
    console.log('Temporary calendar fixtures removed.');
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
