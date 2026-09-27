// Run from apps/backend after building and applying migrations; starts an isolated local API.
// RUN_COLLABORATION_SMOKE=1 node test/collaboration-smoke.cjs
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const path = require('node:path');
require('dotenv').config({
  path: path.resolve(__dirname, '../../../.env.development'),
  quiet: true,
});
const { PrismaService } = require('../dist/src/prisma/prisma.service');
const { JwtService } = require('@nestjs/jwt');
if (process.env.RUN_COLLABORATION_SMOKE !== '1')
  throw new Error(
    'Set RUN_COLLABORATION_SMOKE=1 to create and remove temporary test records.',
  );
if (
  !['localhost', '127.0.0.1', '[::1]'].includes(
    new URL(process.env.DATABASE_URL).hostname,
  )
)
  throw new Error('This smoke test only runs against a local database.');
const prisma = new PrismaService();
const workspaceId = randomUUID(),
  ownerId = randomUUID(),
  expertId = randomUUID(),
  strangerId = randomUUID();
const externalWorkspaceId = randomUUID();
const jwt = new JwtService();
const tokens = Object.fromEntries(
  [ownerId, expertId, strangerId].map((id) => [
    id,
    jwt.sign(
      { sub: id, sid: randomUUID(), role: 'USER' },
      { secret: process.env.JWT_SECRET, expiresIn: '10m' },
    ),
  ]),
);
const root = '/workspaces/' + workspaceId;
let app, apiUrl;
let checks = 0;
async function call(method, route, userId, body, expected = 200) {
  const response = await fetch(apiUrl + route, {
    signal: AbortSignal.timeout(15000),
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(userId ? { Authorization: 'Bearer ' + tokens[userId] } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  assert.equal(response.status, expected, method + ' ' + route + ': ' + text);
  checks++;
  return response.headers.get('content-type')?.includes('json')
    ? JSON.parse(text)
    : text;
}
async function run() {
  try {
    const { NestFactory } = require('@nestjs/core');
    const { ValidationPipe } = require('@nestjs/common');
    const { AppModule } = require('../dist/src/app.module');
    app = await NestFactory.create(AppModule, { logger: false });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.listen(0, '127.0.0.1');
    apiUrl = await app.getUrl();
    await prisma.user.createMany({
      data: [ownerId, expertId, strangerId].map((id) => ({
        id,
        email: id + '@scheduling-test.invalid',
        firstName: 'Scheduling',
        lastName: 'Test',
        profession: 'radiologist',
        specialty: 'ultrasound',
      })),
    });
    await prisma.workspace.create({
      data: {
        id: workspaceId,
        ownerId,
        name: 'Scheduling smoke test',
        slug: 'scheduling-test-' + workspaceId,
      },
    });
    await prisma.workspace.create({
      data: {
        id: externalWorkspaceId,
        ownerId: strangerId,
        name: 'External expert test',
        slug: 'external-test-' + externalWorkspaceId,
      },
    });
    await prisma.workspaceMember.create({
      data: {
        workspaceId: externalWorkspaceId,
        userId: expertId,
        role: 'EXPERT',
      },
    });
    await prisma.workspaceMember.createMany({
      data: [
        { workspaceId, userId: ownerId, role: 'OWNER' },
        { workspaceId, userId: strangerId, role: 'OPERATOR' },
      ],
    });
    const expert = await prisma.workspaceMember.findUniqueOrThrow({
      where: {
        workspaceId_userId: {
          workspaceId: externalWorkspaceId,
          userId: expertId,
        },
      },
    });
    await prisma.presence.create({
      data: { memberId: expert.id, status: 'ONLINE' },
    });
    const clinicalCase = await prisma.clinicalCase.create({
      data: {
        workspaceId,
        createdById: ownerId,
        title: 'Scheduling smoke test',
        modality: 'ULTRASOUND',
        priority: 'HIGH',
        status: 'OPEN',
      },
    });
    const casePath = root + '/cases/' + clinicalCase.id;
    await call(
      'GET',
      casePath + '/collaboration-experts',
      null,
      undefined,
      401,
    );
    const experts = await call(
      'GET',
      casePath + '/collaboration-experts',
      ownerId,
    );
    assert.equal(
      experts.filter((entry) => entry.userId === expertId).length,
      1,
    );
    assert.equal(
      experts.find((entry) => entry.userId === expertId).assigned,
      false,
    );
    await call('GET', casePath, expertId, undefined, 403);
    await prisma.presence.update({
      where: { memberId: expert.id },
      data: { lastSeenAt: new Date(Date.now() - 120_000) },
    });
    assert.ok(
      !(await call('GET', casePath + '/collaboration-experts', ownerId)).some(
        (entry) => entry.userId === expertId,
      ),
    );
    await prisma.presence.update({
      where: { memberId: expert.id },
      data: { status: 'OFFLINE', lastSeenAt: new Date() },
    });
    assert.ok(
      !(await call('GET', casePath + '/collaboration-experts', ownerId)).some(
        (entry) => entry.userId === expertId,
      ),
    );
    await prisma.presence.update({
      where: { memberId: expert.id },
      data: { status: 'ONLINE', lastSeenAt: new Date() },
    });
    await prisma.clinicalCaseAssignment.create({
      data: {
        clinicalCaseId: clinicalCase.id,
        memberId: expert.id,
        assignedById: ownerId,
        status: 'ACCEPTED',
      },
    });
    assert.equal(
      (await call('GET', casePath + '/collaboration-experts', ownerId)).find(
        (entry) => entry.userId === expertId,
      ).assigned,
      true,
    );
    const date = new Date(Date.now() + 2 * 86400_000)
      .toISOString()
      .slice(0, 10);
    const slotsPath =
      casePath + '/collaboration-slots?expertId=' + expert.id + '&date=' + date;
    const slots = await call('GET', slotsPath, ownerId);
    assert.equal(slots.length, 6);
    assert.ok(slots.every((slot) => slot.available));
    const input = {
      clientRequestId: randomUUID(),
      expertId: expert.id,
      startsAt: slots[0].startsAt,
      message: 'Temporary scheduling test',
    };
    await call(
      'POST',
      casePath + '/collaborations',
      ownerId,
      { ...input, startsAt: date + 'T09:15:00+01:00' },
      400,
    );
    await call(
      'POST',
      casePath + '/collaborations',
      ownerId,
      { ...input, message: 'x'.repeat(501) },
      400,
    );
    const pending = await call(
      'POST',
      casePath + '/collaborations',
      ownerId,
      input,
      201,
    );
    assert.equal(pending.status, 'pending');
    assert.equal(pending.canCancel, true);
    const requestPath = root + '/collaborations/' + pending.id;
    await call('GET', casePath, expertId);
    await call(
      'GET',
      casePath + '/attachments/' + randomUUID(),
      expertId,
      undefined,
      404,
    );
    await call(
      'GET',
      casePath + '/collaboration-experts',
      expertId,
      undefined,
      403,
    );
    await call('GET', requestPath, expertId);
    await call('GET', root + '/collaborations', expertId, undefined, 403);
    assert.equal(
      (await call('POST', casePath + '/collaborations', ownerId, input, 201))
        .id,
      pending.id,
    );
    assert.equal(
      await prisma.notification.count({ where: { userId: expertId } }),
      1,
    );
    await call(
      'POST',
      casePath + '/collaborations',
      ownerId,
      { ...input, clientRequestId: randomUUID() },
      409,
    );
    assert.equal((await call('GET', slotsPath, ownerId))[0].available, false);
    await call('GET', requestPath, strangerId, undefined, 403);
    await call(
      'POST',
      requestPath + '/respond',
      ownerId,
      { status: 'accepted' },
      403,
    );
    assert.equal(
      (
        await call(
          'POST',
          requestPath + '/respond',
          expertId,
          { status: 'accepted' },
          201,
        )
      ).status,
      'accepted',
    );
    await call('POST', requestPath + '/join', ownerId, undefined, 409);
    const calendar = await call('GET', requestPath + '/calendar', ownerId);
    assert.ok(calendar.includes('BEGIN:VCALENDAR'));
    assert.ok(calendar.includes('TRIGGER:-PT15M'));
    assert.ok(
      calendar.includes(
        'DTSTART:' +
          input.startsAt.replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z'),
      ),
    );
    assert.equal(
      (await call('POST', requestPath + '/cancel', ownerId, undefined, 201))
        .status,
      'cancelled',
    );
    assert.equal((await call('GET', slotsPath, ownerId))[0].available, true);
    // Cancelling an appointment does not revoke an independently accepted case assignment.
    await call('GET', casePath, expertId);
    await prisma.clinicalCaseAssignment.update({
      where: {
        clinicalCaseId_memberId: {
          clinicalCaseId: clinicalCase.id,
          memberId: expert.id,
        },
      },
      data: { status: 'DECLINED' },
    });
    await call('GET', casePath, expertId, undefined, 403);
    await prisma.clinicalCaseAssignment.update({
      where: {
        clinicalCaseId_memberId: {
          clinicalCaseId: clinicalCase.id,
          memberId: expert.id,
        },
      },
      data: { status: 'ACCEPTED' },
    });
    const declined = await call(
      'POST',
      casePath + '/collaborations',
      ownerId,
      { ...input, clientRequestId: randomUUID() },
      201,
    );
    assert.equal(
      (
        await call(
          'POST',
          root + '/collaborations/' + declined.id + '/respond',
          expertId,
          { status: 'declined' },
          201,
        )
      ).status,
      'declined',
    );
    const accepted = await call(
      'POST',
      casePath + '/collaborations',
      ownerId,
      { ...input, clientRequestId: randomUUID() },
      201,
    );
    const acceptedPath = root + '/collaborations/' + accepted.id;
    await call(
      'POST',
      acceptedPath + '/respond',
      expertId,
      { status: 'accepted' },
      201,
    );
    // Advance only this fixture into its room-opening window.
    await prisma.scheduledCollaboration.update({
      where: { id: accepted.id },
      data: {
        startsAt: new Date(Date.now() + 5 * 60_000),
        endsAt: new Date(Date.now() + 35 * 60_000),
      },
    });
    const { sessionId } = await call(
      'POST',
      acceptedPath + '/join',
      ownerId,
      undefined,
      201,
    );
    assert.ok(sessionId);
    const roomPath = root + '/live-sessions/' + sessionId;
    await call('POST', roomPath + '/join', ownerId, undefined, 201);
    await call('POST', roomPath + '/join', expertId, undefined, 201);
    await call('GET', roomPath, strangerId, undefined, 403);
    await call(
      'POST',
      roomPath + '/messages',
      ownerId,
      { content: '   ' },
      400,
    );
    await call(
      'POST',
      roomPath + '/messages',
      ownerId,
      { content: 'Temporary test message' },
      201,
    );
    assert.equal(
      (await call('GET', roomPath + '/messages', expertId))[0].content,
      'Temporary test message',
    );
    if (process.env.RUN_LIVE_MEDIA_SMOKE === '1')
      await require('./live-media-smoke-checks.cjs')({
        prisma,
        apiUrl,
        tokens,
        workspaceId,
        externalWorkspaceId,
        ownerId,
        expertId,
        strangerId,
        sessionId,
        caseId: clinicalCase.id,
        call,
      });
    assert.equal(
      (await call('POST', roomPath + '/end', ownerId, undefined, 201)).status,
      'ENDED',
    );
    const history = await call('GET', casePath + '/collaborations', ownerId);
    assert.equal(history.length, 3);
    console.log(
      'Passed ' +
        checks +
        ' HTTP checks: scheduling, authorization, conflicts, responses, calendar, cancellation, text room and messages.',
    );
  } finally {
    if (app && process.env.RUN_LIVE_MEDIA_SMOKE === '1') {
      const {
        LiveKitService,
      } = require('../dist/src/live-media/livekit.service');
      const sessions = await prisma.liveSession.findMany({
        where: { clinicalCase: { workspaceId } },
        select: { id: true },
      });
      for (const session of sessions)
        await app.get(LiveKitService).end(workspaceId, session.id);
    }
    await prisma.workspace.deleteMany({
      where: { id: { in: [workspaceId, externalWorkspaceId] } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: [ownerId, expertId, strangerId] } },
    });
    await prisma.$disconnect();
    if (app) await app.close();
    console.log('Temporary scheduling fixtures removed.');
  }
}
run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
