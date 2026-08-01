import { IsEmail, IsEnum } from 'class-validator';
import { WorkspaceRole } from 'src/generated/prisma/enums';

export class InviteMemberDto {
  @IsEmail()
  email!: string;

  @IsEnum(WorkspaceRole)
  role!: WorkspaceRole;
}
