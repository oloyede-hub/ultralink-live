import { AdminWorkspaceDetail } from '@/components/dashboard/admin/admin-directories';
export default async function WorkspacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminWorkspaceDetail id={id} />;
}
