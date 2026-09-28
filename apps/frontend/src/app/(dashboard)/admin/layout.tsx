'use client';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { data: user, isPending } = useCurrentUser();
  if (isPending) return <p role="status">Loading platform access...</p>;
  if (user?.role !== 'SUPER_ADMIN')
    return (
      <EmptyState
        title="Platform access required"
        description="This area is reserved for Super Administrators."
      />
    );
  return children;
}
