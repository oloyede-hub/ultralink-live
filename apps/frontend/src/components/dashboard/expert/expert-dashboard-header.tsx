import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import { Weather } from '@/components/shared/weather/weather';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { useProfile } from '@/features/profile/hooks/useProfile';
import { useSocket } from '@/providers/SocketProvider';
import type { ExpertDashboardDto } from './expert-dashboard.types';

export function ExpertDashboardHeader({
  workspaceName,
  role,
  data,
  stale,
}: {
  workspaceName: string;
  role: string;
  data?: ExpertDashboardDto;
  stale: boolean;
}) {
  const { data: user } = useCurrentUser();
  const { data: profile } = useProfile();
  const { isConnected } = useSocket();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const presence = data?.presence;
  const current =
    data &&
    presence &&
    new Date(data.generatedAt).getTime() - new Date(presence.lastSeenAt).getTime() < 90_000;
  const state =
    stale || !data
      ? 'unknown'
      : !isConnected
        ? 'disconnected'
        : !presence
          ? 'unknown'
          : !current
            ? 'OFFLINE'
            : presence.status;
  const available = state === 'ONLINE' && !presence?.currentLiveSessionId;
  const label =
    state === 'unknown'
      ? 'Availability unavailable'
      : state === 'disconnected'
        ? 'Connection offline'
        : available
          ? 'Available'
          : state === 'BUSY' || (state === 'ONLINE' && Boolean(presence?.currentLiveSessionId))
            ? 'Busy'
            : state === 'AWAY'
              ? 'Away'
              : 'Offline';
  return (
    <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {greeting}
          {user?.firstName ? `, ${user.firstName}` : ''} <span aria-hidden>&#128075;</span>
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <p className="text-sm font-medium">{workspaceName}</p>
          <span aria-hidden className="text-muted-foreground">
            &bull;
          </span>
          <StatusBadge variant="primary" dot={false} size="sm">
            {role}
          </StatusBadge>
          {profile?.professionalTitle && (
            <span className="text-xs text-muted-foreground">{profile.professionalTitle}</span>
          )}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {data?.metrics
            ? data.metrics.awaitingReview
              ? `You have ${data.metrics.awaitingReview} assigned ${data.metrics.awaitingReview === 1 ? 'case requiring' : 'cases requiring'} your attention.`
              : 'Your assigned work is up to date. Keep an eye on incoming requests.'
            : 'Your clinical worklist, consultations and incoming requests.'}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-5 lg:justify-end">
        <Weather />
        <div
          title="Availability follows your live connection and current session automatically."
          className="space-y-1"
        >
          <StatusBadge
            variant={
              available ? 'success' : label === 'Busy' || label === 'Away' ? 'warning' : 'neutral'
            }
          >
            {label}
          </StatusBadge>
          <p className="text-[10px] text-muted-foreground">Updated automatically</p>
        </div>
      </div>
    </header>
  );
}
