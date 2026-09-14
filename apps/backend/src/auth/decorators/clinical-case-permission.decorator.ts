import { SetMetadata } from '@nestjs/common';
import { WorkspaceRole } from '../../generated/prisma/enums';

export const CASE_PERMISSION_KEY = 'clinical_case_permission';
export type ClinicalCasePermission =
  `clinicalCase:${'create' | 'read' | 'update' | 'assign' | 'close' | 'delete' | 'request-live-expert' | 'schedule-collaboration' | 'upload-attachment' | 'message'}`;
const clinical = [
  'clinicalCase:read',
  'clinicalCase:update',
  'clinicalCase:upload-attachment',
  'clinicalCase:message',
] satisfies ClinicalCasePermission[];
const operator = [
  ...clinical,
  'clinicalCase:create',
  'clinicalCase:request-live-expert',
  'clinicalCase:schedule-collaboration',
] satisfies ClinicalCasePermission[];
const management = [
  ...operator,
  'clinicalCase:assign',
  'clinicalCase:close',
  'clinicalCase:delete',
] satisfies ClinicalCasePermission[];
export const clinicalCasePermissions: Record<
  WorkspaceRole,
  readonly ClinicalCasePermission[]
> = {
  OWNER: management,
  MANAGER: management,
  OPERATOR: operator,
  EXPERT: clinical,
};
export const RequireCasePermission = (permission: ClinicalCasePermission) =>
  SetMetadata(CASE_PERMISSION_KEY, permission);
