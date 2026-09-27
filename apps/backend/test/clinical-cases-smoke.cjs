// Opt-in local database/API integration checks; creates and removes isolated fixtures.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const path = require('node:path');
require('dotenv').config({
  path: path.resolve(__dirname, '../../../.env.development'),
  quiet: true,
});
if (process.env.RUN_CASES_SMOKE !== '1')
  throw new Error('Set RUN_CASES_SMOKE=1 to run.');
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
const prisma = new PrismaService();
const workspaceId = randomUUID(),
  foreignWorkspace = randomUUID();
const ids = Object.fromEntries(
  ['owner', 'admin', 'operator', 'expert', 'outsider'].map((role) => [
    role,
    randomUUID(),
  ]),
);
const jwt = new JwtService();
const tokens = Object.fromEntries(
  Object.entries(ids).map(([role, id]) => [
    role,
    jwt.sign(
      { sub: id, sid: randomUUID(), role: 'USER' },
      { secret: process.env.JWT_SECRET, expiresIn: '10m' },
    ),
  ]),
);
let app,
  base,
  checks = 0;
async function call(method, route, role, body, status = 200) {
  const response = await fetch(base + route, {
    method,
    signal: AbortSignal.timeout(15000),
    headers: {
      'Content-Type': 'application/json',
      ...(role ? { Authorization: 'Bearer ' + tokens[role] } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  assert.equal(
    response.status,
    status,
    `${method} ${route}: ${JSON.stringify(data)}`,
  );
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
        email: id + '@case-test.invalid',
        firstName: 'Case',
        lastName: 'Test',
      })),
    });
    await prisma.workspace.createMany({
      data: [
        {
          id: workspaceId,
          ownerId: ids.owner,
          name: 'Case smoke',
          slug: randomUUID(),
        },
        {
          id: foreignWorkspace,
          ownerId: ids.outsider,
          name: 'Foreign case smoke',
          slug: randomUUID(),
        },
      ],
    });
    await prisma.workspaceMember.createMany({
      data: Object.entries({
        owner: 'OWNER',
        admin: 'MANAGER',
        operator: 'OPERATOR',
        expert: 'EXPERT',
      }).map(([key, role]) => ({ workspaceId, userId: ids[key], role })),
    });
    const expert = await prisma.workspaceMember.findUniqueOrThrow({
      where: { workspaceId_userId: { workspaceId, userId: ids.expert } },
    });
    const foreignExpert = await prisma.workspaceMember.create({
      data: {
        workspaceId: foreignWorkspace,
        userId: ids.outsider,
        role: 'EXPERT',
      },
    });
    const root = `/workspaces/${workspaceId}/cases`;
    const input = {
      title: 'Abdominal review',
      modality: 'ultrasound',
      priority: 'urgent',
      patientReference: 'MRN-321',
      laterality: 'not-applicable',
      reason: 'second-opinion',
      clinicalHistory: 'Fixture clinical history.',
    };
    const ownerCase = await call(
      'POST',
      root,
      'owner',
      { ...input, requestId: randomUUID() },
      201,
    );
    const adminCase = await call(
      'POST',
      root,
      'admin',
      {
        ...input,
        title: 'CT follow-up',
        modality: 'ct',
        requestId: randomUUID(),
      },
      201,
    );
    const operatorCase = await call(
      'POST',
      root,
      'operator',
      {
        ...input,
        patientReference: 'MRN-OPERATOR',
        modality: 'mri',
        requestId: randomUUID(),
      },
      201,
    );
    for (const role of ['expert', 'outsider'])
      await call(
        'POST',
        root,
        role,
        { ...input, requestId: randomUUID() },
        403,
      );
    await call('GET', root, null, undefined, 401);
    await call('GET', root, 'outsider', undefined, 403);
    const listing = await call('GET', root, 'operator');
    assert.equal(listing.total, 1);
    assert.equal(listing.counts.open, 1);
    assert.equal(listing.items[0].id, operatorCase.id);
    assert.ok(listing.items.every((item) => item.workspaceId === workspaceId));
    assert.equal(
      (
        await call(
          'GET',
          root + '?search=MRN-321&modality=ULTRASOUND&priority=HIGH',
          'owner',
        )
      ).total,
      1,
    );
    assert.equal(
      (await call('GET', root + '?page=2&pageSize=10', 'owner')).items.length,
      0,
    );
    await call('GET', root + '?from=2026-02-31', 'owner', undefined, 400);
    const assignPath = root + '/' + ownerCase.id + '/assignments';
    for (const role of ['operator', 'expert', 'outsider'])
      await call('POST', assignPath, role, { expertId: expert.id }, 403);
    await call(
      'POST',
      assignPath,
      'admin',
      { expertId: foreignExpert.id },
      404,
    );
    const assigned = await call(
      'POST',
      assignPath,
      'admin',
      { expertId: expert.id },
      201,
    );
    assert.equal(
      (await call('POST', assignPath, 'owner', { expertId: expert.id }, 201))
        .id,
      assigned.id,
    );
    assert.equal(
      await prisma.notification.count({
        where: { userId: ids.expert, type: 'CASE_ASSIGNED' },
      }),
      1,
    );
    const mine = await call('GET', root + '?tab=mine', 'expert');
    assert.equal(mine.total, 1);
    assert.equal(mine.items[0].id, ownerCase.id);
    assert.equal(mine.items[0].experts[0].id, expert.id);
    assert.equal(mine.counts.progress, 1);
    assert.equal(
      (await call('GET', root + '?expertId=' + expert.id, 'admin')).total,
      1,
    );
    await prisma.clinicalCase.update({
      where: { id: adminCase.id },
      data: { status: 'COMPLETED' },
    });
    await call(
      'POST',
      root + '/' + adminCase.id + '/assignments',
      'owner',
      { expertId: expert.id },
      400,
    );
    const closed = await call('GET', root + '?tab=closed', 'owner');
    assert.equal(closed.total, 1);
    assert.equal(closed.items[0].id, adminCase.id);
    await require('./case-permissions-smoke-checks.cjs')({
      app,
      prisma,
      call,
      root,
      workspaceId,
      foreignWorkspace,
      ids,
      expert,
      ownerCase,
      operatorCase,
      adminCase,
    });
    await require('./assignment-smoke-checks.cjs')({
      prisma,
      call,
      root,
      workspaceId,
      ids,
      expert,
      foreignExpert,
    });
    console.log(
      `Passed ${checks} HTTP checks: role restrictions, creation, list filters, pagination, bulk assignments, responses, messages, idempotency and workspace isolation.`,
    );
  } finally {
    await prisma.workspace.deleteMany({
      where: { id: { in: [workspaceId, foreignWorkspace] } },
    });
    await prisma.user.deleteMany({ where: { id: { in: Object.values(ids) } } });
    await prisma.$disconnect();
    if (app) await app.close();
    console.log('Temporary case fixtures removed.');
  }
}
run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
