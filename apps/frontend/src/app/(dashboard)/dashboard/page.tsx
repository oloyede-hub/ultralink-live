import { AdminDashboard } from './components/admin-dashboard';
import { ExpertDashboard } from './components/expert-dashboard';
import { OperatorDashboard } from './components/operator-dashboard';

export default function DashboardPage() {
  // const role = "expert";
  // const role = "operator";
  const role = 'admin';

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
