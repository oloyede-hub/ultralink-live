import { IsEnum } from 'class-validator';
import { WorkspaceRole } from 'src/generated/prisma/enums';

export class UpdateWorkspaceMemberDto {
  @IsEnum(WorkspaceRole)
  role!: WorkspaceRole;
}
