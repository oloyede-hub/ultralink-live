import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class AcceptWorkspaceInvitationDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  token?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  code?: string;
}
