import { ClinicalDashboardHeader } from '../clinical-dashboard-header';
export function OperatorDashboardHeader({ workspaceName }: { workspaceName: string }) {
  return (
    <ClinicalDashboardHeader
      workspaceName={workspaceName}
      role="OPERATOR"
      description="Here's your clinical workload for today. Connect with an expert when you need support."
    />
  );
}
