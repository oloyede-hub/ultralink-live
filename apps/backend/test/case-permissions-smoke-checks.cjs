const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const {
  ClinicalCaseAccessService,
} = require('../dist/src/auth/clinical-case-access.service');
const {
  clinicalCasePermissions,
} = require('../dist/src/auth/decorators/clinical-case-permission.decorator');

module.exports = async function permissionChecks({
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
}) {
  const access = app.get(ClinicalCaseAccessService);
  const forbidden = (error) => error.getStatus?.() === 403;
  const operator = await prisma.workspaceMember.findUniqueOrThrow({
    where: { workspaceId_userId: { workspaceId, userId: ids.operator } },
  });
  // The suggested role mapping is applied independently of per-case grants.
  for (const [role, id] of Object.entries({
    OWNER: ids.owner,
    MANAGER: ids.admin,
    OPERATOR: ids.operator,
    EXPERT: ids.expert,
  })) {
    for (const permission of clinicalCasePermissions.OWNER) {
      const check = () =>
        access.assert(
          workspaceId,
          id,
          permission,
          role === 'OPERATOR' ? operatorCase.id : ownerCase.id,
        );
      if (clinicalCasePermissions[role].includes(permission)) await check();
      else
        await assert.rejects(
          check,
          forbidden,
          `${role} must not have ${permission}`,
        );
    }
  }
  await assert.rejects(
    () =>
      access.assert(
        workspaceId,
        ids.operator,
        'clinicalCase:update',
        ownerCase.id,
      ),
    forbidden,
  );
  await assert.rejects(
    () =>
      access.assert(
        workspaceId,
        ids.expert,
        'clinicalCase:update',
        adminCase.id,
      ),
    forbidden,
  );
  await assert.rejects(
    () => access.assert(foreignWorkspace, ids.owner, 'clinicalCase:create'),
    forbidden,
  );
  await call('GET', root + '/' + ownerCase.id, 'owner');
  await call('GET', root + '/' + operatorCase.id, 'admin');
  await call('GET', root + '/' + operatorCase.id, 'operator');
  await call('GET', root + '/' + ownerCase.id, 'operator', undefined, 403);
  await call('GET', root + '/' + ownerCase.id, 'expert');
  await call('GET', root + '/' + adminCase.id, 'expert', undefined, 403);
  const expertList = await call('GET', root, 'expert');
  assert.equal(expertList.total, 1);
  assert.equal(expertList.counts.all, 1);
  assert.equal(expertList.items[0].id, ownerCase.id);
  await call(
    'GET',
    root + '/' + adminCase.id + '/attachments/' + randomUUID(),
    'expert',
    undefined,
    403,
  );
  await call(
    'POST',
    root + '/' + adminCase.id + '/discussion',
    'expert',
    { content: 'No access' },
    403,
  );
  await call(
    'GET',
    root + '/' + operatorCase.id + '/available-experts',
    'operator',
  );
  await call(
    'GET',
    root + '/' + ownerCase.id + '/available-experts',
    'operator',
    undefined,
    403,
  );
  await call(
    'GET',
    root + '/' + operatorCase.id + '/collaboration-experts',
    'operator',
  );
  await call(
    'GET',
    root + '/' + ownerCase.id + '/collaboration-experts',
    'operator',
    undefined,
    403,
  );
  await call(
    'GET',
    root + '/' + ownerCase.id + '/collaboration-experts',
    'expert',
    undefined,
    403,
  );
  const assignmentKey = {
    clinicalCaseId_memberId: {
      clinicalCaseId: ownerCase.id,
      memberId: expert.id,
    },
  };
  await prisma.clinicalCaseAssignment.update({
    where: assignmentKey,
    data: { status: 'DECLINED' },
  });
  await call('GET', root + '/' + ownerCase.id, 'expert', undefined, 403);
  await prisma.clinicalCaseAssignment.update({
    where: assignmentKey,
    data: { status: 'PENDING' },
  });
  // An explicit participant grant permits an operator to work on another creator's case.
  const participationCase = await prisma.clinicalCase.create({
    data: {
      workspaceId,
      createdById: ids.owner,
      title: 'Participant permission fixture',
      modality: 'CT',
      priority: 'NORMAL',
      status: 'OPEN',
    },
  });
  const session = await prisma.liveSession.create({
    data: {
      clinicalCaseId: participationCase.id,
      startedById: ids.owner,
      provider: 'TEXT',
      roomId: randomUUID(),
      status: 'WAITING',
      participants: { create: { memberId: operator.id, role: 'OPERATOR' } },
    },
  });
  await access.assert(
    workspaceId,
    ids.operator,
    'clinicalCase:update',
    participationCase.id,
  );
  await access.assert(
    workspaceId,
    ids.operator,
    'clinicalCase:upload-attachment',
    participationCase.id,
  );
  await prisma.liveParticipant.updateMany({
    where: { liveSessionId: session.id },
    data: { leftAt: new Date() },
  });
  await assert.rejects(
    () =>
      access.assert(
        workspaceId,
        ids.operator,
        'clinicalCase:update',
        participationCase.id,
      ),
    forbidden,
  );
  // Live invitations grant case access only while pending and unexpired (or accepted).
  const owner = await prisma.workspaceMember.findUniqueOrThrow({
    where: { workspaceId_userId: { workspaceId, userId: ids.owner } },
  });
  const invitation = await prisma.liveExpertRequest.create({
    data: {
      clinicalCaseId: participationCase.id,
      clientRequestId: randomUUID(),
      requesterMemberId: owner.id,
      expertMemberId: expert.id,
      expertise: 'test',
      requestType: 'second-opinion',
      expiresAt: new Date(Date.now() + 60000),
    },
  });
  await call('GET', root + '/' + participationCase.id, 'expert');
  await prisma.liveExpertRequest.update({
    where: { id: invitation.id },
    data: { status: 'DECLINED' },
  });
  await call(
    'GET',
    root + '/' + participationCase.id,
    'expert',
    undefined,
    403,
  );
  // Administrative workspace changes and role escalation stay owner-only.
  for (const role of ['operator', 'expert', 'admin']) {
    await call(
      'PATCH',
      `/workspaces/${workspaceId}`,
      role,
      { name: 'Unauthorized change' },
      403,
    );
    await call(
      'PATCH',
      `/workspaces/${workspaceId}/members/${ids.operator}`,
      role,
      { role: 'OWNER' },
      403,
    );
  }
  await call('PATCH', `/workspaces/${workspaceId}`, 'owner', {
    name: 'Permission-tested workspace',
  });
  await call(
    'DELETE',
    `/workspaces/${workspaceId}`,
    'operator',
    undefined,
    403,
  );
  await call(
    'DELETE',
    `/workspaces/${workspaceId}/members/${ids.owner}`,
    'operator',
    undefined,
    403,
  );
};
