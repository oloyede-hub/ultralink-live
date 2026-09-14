'use client';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { AdminDashboard } from './components/admin-dashboard';
import { ExpertDashboard } from './components/expert-dashboard';
import { OperatorDashboard } from './components/operator-dashboard';
import { OwnerDashboard } from './components/owner-dashboard';
import { ManagerDashboard } from './components/manager-dashboard';
import { useGetWorkspace } from '@/features/workspace/hooks/use-getWorkspace';
import { ROLE, WORKSPACE_ROLE } from '@/constants/app';
import { AppLoading } from '@/components/common/loader';
import { useAuthStore } from '@/features/auth/store/auth.store';

export default function DashboardPage() {
  const { data: user, isLoading: isUserLoading } = useCurrentUser();
  const { data: workspace, isLoading: isWorkspaceLoading } = useGetWorkspace();
  const currentMember = useAuthStore((state) => state.currentMember);

  if (isUserLoading || isWorkspaceLoading) {
    return <AppLoading message="Loading dashboard..." status="Fetching your workspace details" />;
  }

  const workspaceRole = (currentMember?.role ?? workspace?.member?.role) as
    WORKSPACE_ROLE | undefined;
  const platformRole = user?.role as ROLE | undefined;

  if (workspaceRole) {
    switch (workspaceRole) {
      case WORKSPACE_ROLE.OWNER:
        return <OwnerDashboard />;
      case WORKSPACE_ROLE.MANAGER:
        return <ManagerDashboard />;
      case WORKSPACE_ROLE.EXPERT:
        return <ExpertDashboard />;
      case WORKSPACE_ROLE.OPERATOR:
        return <OperatorDashboard />;
      default:
        return <OwnerDashboard />;
    }
  }

  if (platformRole === ROLE.SUPER_ADMIN) {
    return <AdminDashboard />;
  }

  return <OwnerDashboard />;
}
