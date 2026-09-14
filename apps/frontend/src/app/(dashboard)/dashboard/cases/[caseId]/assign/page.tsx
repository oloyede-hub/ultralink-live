import { AssignCaseFlow } from '@/components/assign-case/assign-case-flow';

export default async function AssignCasePage({
  params,
  searchParams,
}: {
  params: Promise<{ caseId: string }>;
  searchParams: Promise<{ workspace?: string; sent?: string }>;
}) {
  const { caseId } = await params;
  const { workspace, sent } = await searchParams;
  return (
    <AssignCaseFlow
      key={`${caseId}:${workspace || ''}`}
      caseId={caseId}
      workspaceOverride={workspace}
      sent={sent}
    />
  );
}
