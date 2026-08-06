'use client';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { AdminDashboard } from './components/admin-dashboard';
import { ExpertDashboard } from './components/expert-dashboard';
import { OperatorDashboard } from './components/operator-dashboard';
import { useGetWorkspace } from '@/features/workspace/hooks/use-getWorkspace';
import { ROLE } from '@/constants/app';
export default function DashboardPage() {
  const { data: user, isLoading, isFetching } = useCurrentUser();
  const { data: workspace, isPending: loading } = useGetWorkspace();

  const role: ROLE = (user?.role as ROLE) ?? ROLE.SUPER_ADMIN;
  console.log(workspace);
  console.log('User Info', user);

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
