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

  // I have two role. User role and superadmin role. Then i have dashboard for each workspace roles: expert, admin, operator
  // When logged-in and the bootstrap page is loaded before continue to the dashboard. i feel like when creating a workspace a profile creation message should popup. the issue now is that which dashboard will i show the user

  // THis is the available workspace that you are currently a member. Based on the chosen workspace will determine the dashboard shown to you.
  // As soon as the bootstap page loads there should be like modal(this should be shown when you are a member of a workspace or when you had already created your own workspace) pops shown the list of workspace available  to you.The dashboard shown to you will be based on your workspace choice.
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
