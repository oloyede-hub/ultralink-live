const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

module.exports = async function assignmentChecks({
  prisma,
  call,
  root,
  workspaceId,
  ids,
  expert,
  foreignExpert,
}) {
  const second = await prisma.workspaceMember.update({
    where: { workspaceId_userId: { workspaceId, userId: ids.operator } },
    data: { role: 'EXPERT' },
  });
  const clinicalCase = await prisma.clinicalCase.create({
    data: {
      workspaceId,
      createdById: ids.owner,
      title: 'Bulk assignment test',
      status: 'OPEN',
      modality: 'ULTRASOUND',
      priority: 'NORMAL',
    },
  });
  const base = root + '/' + clinicalCase.id;
  const input = {
    requestId: randomUUID(),
    experts: [
      {
        expertId: expert.id,
        role: 'expert-reviewer',
        message: 'Please review these findings.',
      },
      {
        expertId: second.id,
        role: 'consulting-expert',
        message: 'Please provide procedure guidance.',
      },
    ],
  };
  const batch = base + '/assignments/batch';
  await call('POST', batch, 'expert', input, 403);
  await call('POST', batch, 'outsider', input, 403);
  await call(
    'POST',
    batch,
    'owner',
    { ...input, experts: [{ ...input.experts[0], role: 'owner' }] },
    400,
  );
  await call(
    'POST',
    batch,
    'owner',
    {
      ...input,
      experts: [
        input.experts[0],
        { ...input.experts[1], expertId: foreignExpert.id },
      ],
    },
    400,
  );
  assert.equal(
    await prisma.clinicalCaseAssignment.count({
      where: { clinicalCaseId: clinicalCase.id },
    }),
    0,
    'Failed batch must roll back all assignments',
  );
  assert.equal(
    (await prisma.clinicalCase.findUnique({ where: { id: clinicalCase.id } }))
      .status,
    'OPEN',
  );
  const records = await call('POST', batch, 'admin', input, 201);
  assert.equal(records.length, 2);
  assert.equal(
    records.find((record) => record.memberId === second.id).role,
    'consulting-expert',
  );
  assert.equal(
    records.find((record) => record.memberId === expert.id).message,
    input.experts[0].message,
  );
  const notificationCount = await prisma.notification.count({
    where: { userId: { in: [ids.expert, ids.operator] } },
  });
  const retry = await call('POST', batch, 'admin', input, 201);
  assert.deepEqual(
    retry.map((record) => record.id).sort(),
    records.map((record) => record.id).sort(),
  );
  assert.equal(
    await prisma.notification.count({
      where: { userId: { in: [ids.expert, ids.operator] } },
    }),
    notificationCount,
  );
  await call(
    'POST',
    batch,
    'admin',
    {
      ...input,
      experts: [
        { ...input.experts[0], message: 'Changed request' },
        input.experts[1],
      ],
    },
    409,
  );
  await call('GET', base + '/assignments', 'outsider', undefined, 403);
  assert.equal((await call('GET', base + '/assignments', 'expert')).length, 2);
  const available = await call('GET', base + '/assignment-experts', 'admin');
  assert.equal(
    available.find((entry) => entry.id === expert.id).assigned,
    true,
  );
  const firstResponse =
    base +
    '/assignments/' +
    records.find((record) => record.memberId === expert.id).id +
    '/respond';
  await call('POST', firstResponse, 'admin', { status: 'ACCEPTED' }, 403);
  const accepted = await call(
    'POST',
    firstResponse,
    'expert',
    { status: 'ACCEPTED' },
    201,
  );
  assert.equal(
    accepted.find((record) => record.memberId === expert.id).status,
    'ACCEPTED',
  );
  await call('POST', firstResponse, 'expert', { status: 'ACCEPTED' }, 201);
  await call('POST', firstResponse, 'expert', { status: 'DECLINED' }, 409);
  const secondResponse =
    base +
    '/assignments/' +
    records.find((record) => record.memberId === second.id).id +
    '/respond';
  const declined = await call(
    'POST',
    secondResponse,
    'operator',
    { status: 'DECLINED' },
    201,
  );
  assert.equal(
    declined.find((record) => record.memberId === second.id).status,
    'DECLINED',
  );
  await call('POST', base + '/discussion', 'owner', { content: '   ' }, 400);
  await call(
    'POST',
    base + '/discussion',
    'owner',
    { content: 'Additional case information.' },
    201,
  );
  assert.equal(
    (await call('GET', base + '/discussion', 'expert'))[0].content,
    'Additional case information.',
  );
  await call('GET', base + '/discussion', 'outsider', undefined, 403);
};
