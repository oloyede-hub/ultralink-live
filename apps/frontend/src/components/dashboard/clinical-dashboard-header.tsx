import Link from 'next/link';
import { Plus } from 'lucide-react';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import { Weather } from '@/components/shared/weather/weather';
export function ClinicalDashboardHeader({
  workspaceName,
  role,
  description,
}: {
  workspaceName: string;
  role: 'OPERATOR' | 'MANAGER';
  description: string;
}) {
  const { data: user } = useCurrentUser();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ');
  return (
    <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {greeting}
          {name ? `, ${name}` : ''} <span aria-hidden>&#128075;</span>
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <p className="text-sm font-medium">{workspaceName}</p>
          <span aria-hidden className="text-muted-foreground">
            &bull;
          </span>
          <StatusBadge variant="primary" dot={false} size="sm">
            {role}
          </StatusBadge>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-5 lg:justify-end">
        <Weather />
        <Button asChild>
          <Link href="/dashboard/create-case">
            <Plus aria-hidden className="size-4" />
            Create Case
          </Link>
        </Button>
      </div>
    </header>
  );
}
