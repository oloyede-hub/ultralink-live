// Isolated local fixtures. No LiveKit rooms or external notifications are created.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const path = require('node:path');
require('dotenv').config({
  path: path.resolve(__dirname, '../../../.env.development'),
  quiet: true,
});
if (process.env.RUN_HUB_SMOKE !== '1')
  throw Error('Set RUN_HUB_SMOKE=1 to run.');
if (
  !['localhost', '127.0.0.1', '[::1]'].includes(
    new URL(process.env.DATABASE_URL).hostname,
  )
)
  throw Error('Local database only.');
const { NestFactory } = require('@nestjs/core');
const { ValidationPipe } = require('@nestjs/common');
const { JwtService } = require('@nestjs/jwt');
const { AppModule } = require('../dist/src/app.module');
const { PrismaService } = require('../dist/src/prisma/prisma.service');
const {
  CollaborationHubService,
} = require('../dist/src/collaboration-hub/collaboration-hub.service');
const prisma = new PrismaService(),
  workspaceId = randomUUID(),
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
let app,
  base,
  checks = 0;
const check = (actual, expected, message) => {
  assert.deepEqual(actual, expected, message);
  checks++;
};
async function http(
  role,
  section,
  workspace = workspaceId,
  expected = 200,
  page = '1',
) {
  const response = await fetch(
    base +
      '/workspaces/' +
      workspace +
      '/live-collaboration?' +
      new URLSearchParams({ section, page }),
    {
      signal: AbortSignal.timeout(15000),
      headers: role ? { Authorization: 'Bearer ' + tokens[role] } : {},
    },
  );
  const data = await response.json();
  check(response.status, expected, 'Hub HTTP status');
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
        email: id + '@hub-test.invalid',
        firstName: 'Hub',
        lastName: 'Test',
      })),
    });
    await prisma.workspace.createMany({
      data: [
        {
          id: workspaceId,
          ownerId: ids.owner,
          name: 'Hub workspace',
          slug: randomUUID(),
        },
        {
          id: foreignWorkspace,
          ownerId: ids.outsider,
          name: 'Foreign workspace',
          slug: randomUUID(),
        },
      ],
    });
    const members = {};
    for (const [role, userId] of Object.entries(ids))
      members[role] = await prisma.workspaceMember.create({
        data: {
          userId,
          workspaceId: role === 'outsider' ? foreignWorkspace : workspaceId,
          role:
            role === 'outsider'
              ? 'EXPERT'
              : role === 'owner'
                ? 'OPERATOR'
                : role.toUpperCase(),
        },
      });
    const cases = [];
    for (const role of ['owner', 'operator', 'outsider'])
      cases.push(
        await prisma.clinicalCase.create({
          data: {
            workspaceId: role === 'outsider' ? foreignWorkspace : workspaceId,
            createdById: ids[role],
            title: 'Hub test case',
            patientReference: 'PRIVATE-REFERENCE',
            description: 'PRIVATE-HISTORY',
            modality: 'ULTRASOUND',
            priority: 'HIGH',
            status: 'OPEN',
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
    const now = Date.now();
    const session = async (clinicalCaseId, role, status, age = 0) =>
      prisma.liveSession.create({
        data: {
          clinicalCaseId,
          startedById: ids[role],
          provider: 'TEXT',
          roomId: randomUUID(),
          status,
          startedAt: new Date(now - 60000 - age),
          ...(status === 'ENDED' ? { endedAt: new Date(now - age) } : {}),
          participants: {
            create: [
              { memberId: members[role].id, role: 'HOST' },
              ...(role === 'owner'
                ? [{ memberId: members.expert.id, role: 'EXPERT' }]
                : []),
            ],
          },
        },
      });
    const active = await session(cases[0].id, 'owner', 'ACTIVE');
    await prisma.presence.create({
      data: {
        memberId: members.owner.id,
        currentLiveSessionId: active.id,
        status: 'BUSY',
      },
    });
    await session(cases[1].id, 'operator', 'ACTIVE');
    await session(cases[2].id, 'outsider', 'ACTIVE');
    for (let i = 0; i < 8; i++)
      await session(cases[0].id, 'owner', 'ENDED', i * 60000);
    const schedule = async (offset, status) =>
      prisma.scheduledCollaboration.create({
        data: {
          clientRequestId: randomUUID(),
          clinicalCaseId: cases[0].id,
          requesterMemberId: members.owner.id,
          expertMemberId: members.expert.id,
          startsAt: new Date(now + offset),
          endsAt: new Date(now + offset + 1800000),
          status,
        },
      });
    const soon = await schedule(5 * 60000, 'ACCEPTED'),
      later = await schedule(86400000, 'ACCEPTED');
    await schedule(2 * 86400000, 'PENDING');
    const liveRequest = await prisma.liveExpertRequest.create({
      data: {
        clientRequestId: randomUUID(),
        clinicalCaseId: cases[0].id,
        requesterMemberId: members.owner.id,
        expertMemberId: members.expert.id,
        expertise: 'Abdominal imaging',
        requestType: 'guidance',
        expiresAt: new Date(now + 600000),
      },
    });
    await http(null, 'active', workspaceId, 401);
    await http('outsider', 'active', workspaceId, 403);
    await http('owner', 'active', foreignWorkspace, 403);
    await http('owner', 'invalid', workspaceId, 400);
    await http('owner', 'active', workspaceId, 400, '0');
    const owner = await http('owner', 'active');
    check(owner.total, 2, 'Owner sees all workspace sessions');
    check(owner.items[0].id, active.id, 'Current session is pinned first');
    check(
      owner.items.some((item) => item.caseId === cases[2].id),
      false,
      'No foreign case disclosure',
    );
    check(
      JSON.stringify(owner).includes('PRIVATE'),
      false,
      'No patient reference or clinical history in hub',
    );
    const manager = await http('manager', 'active');
    check(manager.total, 2);
    check(
      manager.items.every((item) => !item.canJoin && !item.canViewSession),
      true,
      'Management visibility does not grant room access',
    );
    const expert = await http('expert', 'active');
    check(expert.total, 1);
    check(expert.items[0].canJoin, true);
    const operator = await http('operator', 'active');
    check(operator.total, 1);
    check(operator.items[0].caseId, cases[1].id);
    await http('owner', 'requests');
    await http('owner', 'recent');
    const service = app.get(CollaborationHubService);
    const list = (role, section, page = 1) =>
      service.list(workspaceId, ids[role], { section, page });
    const upcoming = await list('expert', 'upcoming');
    check(
      upcoming.items.map((item) => item.id),
      [soon.id, later.id],
    );
    check(
      upcoming.items.map((item) => item.canJoin),
      [true, false],
      'Backend schedule join window reused',
    );
    check(
      (await list('manager', 'upcoming')).items.every((item) => !item.canJoin),
      true,
    );
    const requests = await list('expert', 'requests');
    check(requests.total, 2);
    check(
      requests.items.every((item) => item.canRespond),
      true,
    );
    check(
      (await list('owner', 'requests')).items.some((item) => item.canRespond),
      false,
    );
    check((await list('operator', 'requests')).total, 0);
    await prisma.liveExpertRequest.update({
      where: { id: liveRequest.id },
      data: { expiresAt: new Date(now - 1) },
    });
    const expired = (await list('owner', 'requests')).items.find(
      (item) => item.id === liveRequest.id,
    );
    check(expired.status, 'EXPIRED');
    check(expired.canRespond, false);
    const first = await list('owner', 'recent'),
      second = await list('owner', 'recent', 2);
    check(first.total, 8);
    check(first.items.length, 6);
    check(second.items.length, 2);
    check(
      first.items.some((a) => second.items.some((b) => a.id === b.id)),
      false,
    );
    await prisma.scheduledCollaboration.update({
      where: { id: soon.id },
      data: { liveSessionId: active.id },
    });
    check(
      (await list('owner', 'upcoming')).items.some(
        (item) => item.id === soon.id,
      ),
      false,
      'An opened room is not duplicated in upcoming',
    );
    await prisma.clinicalCase.update({
      where: { id: cases[0].id },
      data: { status: 'COMPLETED' },
    });
    check(
      (await list('expert', 'active')).items[0].canJoin,
      false,
      'Closed cases cannot be joined',
    );
    await prisma.clinicalCaseAssignment.deleteMany({
      where: { clinicalCaseId: cases[0].id },
    });
    await prisma.liveParticipant.deleteMany({
      where: { memberId: members.expert.id },
    });
    await prisma.scheduledCollaboration.updateMany({
      where: { clinicalCaseId: cases[0].id },
      data: { status: 'CANCELLED' },
    });
    check(
      (await list('expert', 'recent')).total,
      0,
      'Revoked case access also hides session history',
    );
    check(
      await prisma.liveSession.count({
        where: { clinicalCase: { workspaceId }, provider: 'LIVEKIT' },
      }),
      0,
      'Hub reads never issue media tokens or create rooms',
    );
    console.log(
      'Passed ' +
        checks +
        ' collaboration hub checks: roles, isolation, join eligibility, request responses, pagination, deduplication and read-only behavior.',
    );
  } finally {
    await prisma.workspace.deleteMany({
      where: { id: { in: [workspaceId, foreignWorkspace] } },
    });
    await prisma.user.deleteMany({ where: { id: { in: Object.values(ids) } } });
    await prisma.$disconnect();
    if (app) await app.close();
    console.log('Temporary hub fixtures removed.');
  }
}
run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
