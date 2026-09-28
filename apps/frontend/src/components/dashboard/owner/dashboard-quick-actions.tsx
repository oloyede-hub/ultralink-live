import Link from 'next/link';
import { CalendarDays, ChevronRight, FolderOpen, Users, Video } from 'lucide-react';
import { focusClass } from './dashboard-section';

export function DashboardQuickActions({
  onRequest,
  onAssign,
  onSchedule,
  onInvite,
}: {
  onRequest?: () => void;
  onAssign?: () => void;
  onSchedule: () => void;
  onInvite: () => void;
}) {
  const actions = [
    {
      title: 'Create Case',
      description: 'Start a new clinical case',
      Icon: FolderOpen,
      href: '/dashboard/create-case',
    },
    {
      title: onAssign ? 'Assign Expert' : 'Request Expert',
      description: onAssign ? 'Assign an expert to a case' : 'Connect with an expert',
      Icon: Video,
      onClick: onAssign || onRequest,
    },
    {
      title: 'Schedule Collaboration',
      description: 'Plan a collaboration',
      Icon: CalendarDays,
      onClick: onSchedule,
    },
    {
      title: 'Invite Team Member',
      description: 'Add an operator or expert',
      Icon: Users,
      onClick: onInvite,
    },
  ];
  return (
    <section aria-labelledby="owner-quick-actions">
      <h2 id="owner-quick-actions" className="text-lg font-semibold tracking-tight">
        Quick Actions
      </h2>
      <p className="mt-0.5 text-xs text-muted-foreground">Common tasks for your workspace.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {actions.map(({ title, description, Icon, href, onClick }) => {
          const content = (
            <>
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/10 bg-primary/5 text-primary">
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{title}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{description}</span>
              </span>
              <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            </>
          );
          const className = `flex items-center gap-3 rounded-xl border border-primary/10 bg-card p-4 text-left shadow-xs transition-colors hover:border-primary/30 hover:bg-primary/5 ${focusClass}`;
          return href ? (
            <Link key={title} href={href} className={className}>
              {content}
            </Link>
          ) : (
            <button key={title} type="button" onClick={onClick} className={className}>
              {content}
            </button>
          );
        })}
      </div>
    </section>
  );
}
