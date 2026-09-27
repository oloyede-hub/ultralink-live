const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { rm } = require('node:fs/promises');
const path = require('node:path');
const { TokenVerifier } = require('livekit-server-sdk');
const { io } = require('../../frontend/node_modules/socket.io-client');
module.exports = async function mediaChecks({
  prisma,
  apiUrl,
  tokens,
  workspaceId,
  externalWorkspaceId,
  ownerId,
  expertId,
  strangerId,
  sessionId,
  caseId,
  call,
}) {
  const root = '/workspaces/' + workspaceId + '/live-sessions/' + sessionId;
  const sockets = [],
    saved = [];
  let checks = 0;
  const check = (actual, expected, message) => {
    assert.deepEqual(actual, expected, message);
    checks++;
  };
  const connect = (auth) =>
    new Promise((resolve, reject) => {
      const socket = io(apiUrl, {
        auth,
        transports: ['websocket'],
        reconnection: false,
      });
      sockets.push(socket);
      const timer = setTimeout(
        () => reject(Error('Socket connection timed out')),
        5000,
      );
      socket.once('connect', () => {
        clearTimeout(timer);
        resolve(socket);
      });
      socket.once('connect_error', (error) => {
        clearTimeout(timer);
        reject(error);
      });
    });
  const emit = (socket, event, body = {}) =>
    new Promise((resolve, reject) =>
      socket
        .timeout(15000)
        .emit(event, body, (err, result) =>
          err ? reject(err) : resolve(result),
        ),
    );
  const join = (socket) =>
    emit(socket, 'live-media:join', { workspaceId, sessionId });
  const upload = async (userId, options = {}) => {
    const form = new FormData();
    const metadata = {
      capturedAt: new Date().toISOString(),
      label: 'Test frame',
      note: 'Temporary integration fixture',
      annotations: [],
      ...options.metadata,
    };
    form.append('requestId', options.requestId || randomUUID());
    form.append('metadata', JSON.stringify(metadata));
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=',
      'base64',
    );
    form.append(
      'frames',
      new Blob([options.bytes || png], { type: 'image/png' }),
      'ultrasound.png',
    );
    const response = await fetch(apiUrl + root + '/captures', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + tokens[userId] },
      body: form,
    });
    const body = await response.json();
    check(response.status, options.status || 201, JSON.stringify(body));
    if (response.ok) {
      const attachment = await prisma.clinicalCaseAttachment.findUnique({
        where: { id: body.id },
      });
      if (attachment) saved.push(attachment.fileUrl);
    }
    return body;
  };
  try {
    await call('GET', root + '/media/config', strangerId, undefined, 403);
    await call(
      'GET',
      '/workspaces/' +
        externalWorkspaceId +
        '/live-sessions/' +
        sessionId +
        '/media/config',
      ownerId,
      undefined,
      403,
    );
    await call('POST', root + '/media/phone', expertId, undefined, 403);
    const host = await connect({ token: tokens[ownerId] }),
      expert = await connect({ token: tokens[expertId] }),
      unrelated = await connect({ token: tokens[strangerId] });
    const hostGrant = await call('GET', root + '/media/token', ownerId);
    const verifier = new TokenVerifier(
      process.env.LIVEKIT_API_KEY,
      process.env.LIVEKIT_API_SECRET,
    );
    const hostClaims = await verifier.verify(hostGrant.token);
    check(
      hostClaims.video.room,
      'ultralink-session-' + sessionId,
      'Token restricted to the session room',
    );
    check(hostClaims.video.canPublishSources.sort(), ['camera', 'microphone']);
    check(hostClaims.video.canPublishData, false);
    check(hostClaims.video.canUpdateOwnMetadata, false);
    check(Boolean(hostClaims.video.roomAdmin), false);
    check(
      hostClaims.exp - hostClaims.nbf <= 60,
      true,
      'Short-lived initial connection token',
    );
    check((await join(host)).ok, true, 'Authorized host media');
    check((await join(expert)).ok, true, 'Invited external expert media');
    check(
      (await join(unrelated)).ok,
      false,
      'Unrelated workspace member blocked',
    );
    await prisma.workspaceMember.update({
      where: { workspaceId_userId: { workspaceId, userId: strangerId } },
      data: { role: 'EXPERT' },
    });
    check((await join(unrelated)).ok, false, 'Unrelated expert cannot join');
    await call('GET', root, strangerId, undefined, 403);
    await prisma.workspaceMember.update({
      where: { workspaceId_userId: { workspaceId, userId: strangerId } },
      data: { role: 'OPERATOR' },
    });
    const annotation = {
      id: randomUUID(),
      type: 'arrow',
      points: [
        { x: 0.2, y: 0.3 },
        { x: 0.6, y: 0.5 },
      ],
    };
    check(
      (await emit(host, 'live-media:control', { kind: 'add', annotation })).ok,
      false,
      'Operator cannot impersonate expert annotations',
    );
    check(
      (await emit(expert, 'live-media:control', { kind: 'add', annotation }))
        .ok,
      true,
    );
    check(
      (
        await emit(expert, 'live-media:control', {
          kind: 'pointer',
          point: { x: 2, y: 0.5 },
        })
      ).ok,
      false,
    );
    let received;
    host.once('live-media:annotations', (data) => {
      received = data;
    });
    await emit(host, 'live-media:control', { kind: 'sync' });
    check(received.items[0].authorId, expertId, 'Server stamps expert author');
    const expired = await call(
      'POST',
      root + '/media/phone',
      ownerId,
      undefined,
      201,
    );
    await prisma.liveCameraPairing.update({
      where: { id: expired.id },
      data: { expiresAt: new Date(0) },
    });
    await call(
      'POST',
      '/live-camera/redeem',
      null,
      { token: expired.token },
      403,
    );
    const pair = await call(
      'POST',
      root + '/media/phone',
      ownerId,
      undefined,
      201,
    );
    const credential = await call(
      'POST',
      '/live-camera/redeem',
      null,
      { token: pair.token },
      201,
    );
    await call('POST', '/live-camera/redeem', null, { token: pair.token }, 403);
    const noAccount = await fetch(apiUrl + root, {
      headers: { Authorization: 'Bearer ' + credential.credential },
    });
    check(
      noAccount.status,
      401,
      'Camera credential grants no HTTP account access',
    );
    const phone = await connect({ cameraToken: credential.credential });
    let phoneAnnotations = 0;
    phone.on('live-media:annotations', () => phoneAnnotations++);
    const phoneGrant = await join(phone);
    check(phoneGrant.ok, true, 'Valid camera can join bound session');
    const phoneClaims = await verifier.verify(phoneGrant.token);
    check(
      phoneClaims.video.canSubscribe,
      false,
      'Phone cannot receive participant media',
    );
    check(
      phoneClaims.video.canPublishSources,
      ['camera'],
      'Phone can only publish video',
    );
    check(phoneClaims.video.canPublishData, false);
    check(phoneClaims.video.room, hostGrant.roomName);
    await call('GET', root + '/media/token', strangerId, undefined, 403);
    check(
      (
        await emit(phone, 'live-media:join', {
          workspaceId,
          sessionId: randomUUID(),
        })
      ).ok,
      false,
      'Camera cannot change session',
    );
    check(
      (await emit(phone, 'live-media:control', { kind: 'sync' })).ok,
      false,
      'Phone cannot read clinical annotations',
    );
    await emit(expert, 'live-media:control', {
      kind: 'add',
      annotation: { ...annotation, id: randomUUID() },
    });
    check(phoneAnnotations, 0, 'No clinical control broadcasts reach phone');
    await prisma.liveCameraPairing.update({
      where: { id: pair.id },
      data: { credentialExpiresAt: new Date(0) },
    });
    check(
      (await join(phone)).ok,
      false,
      'Expired camera credential cannot rejoin',
    );
    await prisma.liveCameraPairing.update({
      where: { id: pair.id },
      data: { credentialExpiresAt: new Date(Date.now() + 60000) },
    });
    await call('DELETE', root + '/media/phone', ownerId);
    check((await join(phone)).ok, false, 'Revoked phone cannot rejoin');
    const requestId = randomUUID(),
      capture = await upload(expertId, {
        requestId,
        metadata: { annotations: [annotation] },
      });
    check(
      (await upload(expertId, { requestId })).id,
      capture.id,
      'Capture retries are idempotent',
    );
    await upload(strangerId, { status: 403 });
    await upload(expertId, {
      status: 400,
      metadata: { annotations: [{ ...annotation, points: [{ x: -1, y: 0 }] }] },
    });
    await upload(expertId, {
      status: 400,
      metadata: { probeCapturedAt: new Date(0).toISOString() },
    });
    await upload(expertId, { status: 400, bytes: Buffer.from('not a PNG') });
    const list = await call('GET', root + '/captures', ownerId);
    check(list.length, 1, 'One case attachment despite retry');
    check(list[0].captureMetadata.calibration, 'uncalibrated');
    check(list[0].captureMetadata.source, 'browser-video-frame');
    await call(
      'GET',
      root + '/captures/' + capture.id,
      strangerId,
      undefined,
      403,
    );
    const image = await fetch(apiUrl + root + '/captures/' + capture.id, {
      headers: { Authorization: 'Bearer ' + tokens[expertId] },
    });
    check(image.status, 200, 'Invited expert can read own case capture');
    check(image.headers.get('content-type'), 'image/png');
    const caseImagePath =
      '/workspaces/' +
      workspaceId +
      '/cases/' +
      caseId +
      '/attachments/' +
      capture.id;
    const caseImage = await fetch(apiUrl + caseImagePath, {
      headers: { Authorization: 'Bearer ' + tokens[expertId] },
    });
    check(
      caseImage.status,
      200,
      'Explicitly invited expert can access saved capture from case details',
    );
    await call('GET', caseImagePath, strangerId, undefined, 403);
    await call('POST', root + '/leave', expertId, undefined, 201);
    check(
      (await prisma.liveSession.findUnique({ where: { id: sessionId } }))
        .status,
      'ACTIVE',
      'Leaving does not terminate session',
    );
    check(
      (await join(expert)).ok,
      false,
      'Left participant cannot reconnect without joining',
    );
    await upload(expertId, { status: 403 });
    await call('POST', root + '/join', expertId, undefined, 201);
    check((await join(expert)).ok, true, 'Rejoining restores authorized media');
    await prisma.clinicalCase.update({
      where: { id: caseId },
      data: { status: 'COMPLETED' },
    });
    check((await join(expert)).ok, false, 'Closed case blocks media');
    await prisma.clinicalCase.update({
      where: { id: caseId },
      data: { status: 'LIVE', createdById: strangerId },
    });
    const operator = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: strangerId } },
    });
    await prisma.liveParticipant.create({
      data: {
        liveSessionId: sessionId,
        memberId: operator.id,
        role: 'OPERATOR',
      },
    });
    await call('POST', root + '/join', strangerId, undefined, 201);
    check(
      (await join(unrelated)).ok,
      true,
      'Authorized workspace operator can join media',
    );
    await upload(strangerId);
    await call('POST', root + '/leave', strangerId, undefined, 201);
    await prisma.clinicalCase.update({
      where: { id: caseId },
      data: { createdById: ownerId },
    });
    await prisma.liveSession.update({
      where: { id: sessionId },
      data: { status: 'ENDED' },
    });
    await call('GET', root + '/captures', expertId);
    await upload(expertId, { status: 409 });
    await prisma.liveSession.update({
      where: { id: sessionId },
      data: { status: 'ACTIVE' },
    });
    check(
      (await prisma.auditLog.count({
        where: { userId: expertId, action: 'LIVE_SESSION_EVENT' },
      })) > 0,
      true,
      'Meaningful audit events persisted',
    );
    console.log(
      'Passed ' +
        checks +
        ' media assertions plus HTTP checks: isolation, phone limits, annotations, captures and rejoining.',
    );
  } finally {
    sockets.forEach((socket) => socket.disconnect());
    const storage = path.resolve(
      process.env.CASE_UPLOAD_DIRECTORY ||
        path.join(process.cwd(), 'storage', 'clinical-cases'),
    );
    for (const name of new Set(saved)) {
      assert.match(name, /^[a-f0-9-]+\.png$/);
      const target = path.resolve(storage, name);
      assert.equal(path.dirname(target), storage);
      await rm(target, { force: true });
    }
  }
};
