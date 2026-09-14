import { IsIn, IsISO8601, IsOptional } from 'class-validator';

export class CalendarQueryDto {
  @IsISO8601({ strict: true })
  start: string;

  @IsISO8601({ strict: true })
  end: string;

  @IsOptional()
  @IsIn(['mine', 'all', 'assigned', 'created'])
  scope?: 'mine' | 'all' | 'assigned' | 'created';

  @IsOptional()
  @IsIn(['SCHEDULED_COLLABORATION', 'LIVE_COLLABORATION'])
  type?: string;

  @IsOptional()
  @IsIn([
    'pending',
    'confirmed',
    'active',
    'completed',
    'declined',
    'cancelled',
    'expired',
    'all',
  ])
  status?: string;
}

export interface CalendarPerson {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface CalendarEvent {
  id: string;
  type: 'SCHEDULED_COLLABORATION' | 'LIVE_COLLABORATION';
  title: string;
  startAt: Date;
  endAt: Date | null;
  status: string;
  workspaceId: string;
  caseId: string;
  caseTitle: string;
  caseReference: string;
  createdBy: CalendarPerson;
  participants: CalendarPerson[];
  assignedUserIds: string[];
  message: string;
  collaborationId: string | null;
  sessionId: string | null;
  canJoin: boolean;
  canCancel: boolean;
  canManageRequest: boolean;
}
