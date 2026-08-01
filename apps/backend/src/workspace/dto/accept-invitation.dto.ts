import { IsOptional, IsString } from 'class-validator';

export class AcceptWorkspaceInvitationDto {
  @IsOptional()
  @IsString()
  token?: string;

  @IsOptional()
  @IsString()
  code?: string;
}
