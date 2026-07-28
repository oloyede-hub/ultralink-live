'use client';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { AdminDashboard } from './components/admin-dashboard';
import { ExpertDashboard } from './components/expert-dashboard';
import { OperatorDashboard } from './components/operator-dashboard';

export default function DashboardPage() {
  const { data: user, isLoading, isFetching } = useCurrentUser();

  const role = user?.role ?? 'operator';

  switch (role) {
    case 'expert' as string:
      return <ExpertDashboard />;

    case 'operator' as string:
      return <OperatorDashboard />;

    case 'admin' as string:
      return <AdminDashboard />;

    default:
      return <ExpertDashboard />;
  }
}
