'use client';

import { SectionHeader } from '@/components/shared/SectionHeader/section-header';
import { useAuthStore } from '@/features/auth/store/auth.store';

import { CreateCaseForm } from '@/components/create-case/create-case-form';
import { useCasePermissions } from '@/features/clinical-case/use-case-permissions';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import Link from 'next/dist/client/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

function CreateCase() {
  const { canCreate } = useCasePermissions();
  const userId = useAuthStore((state) => state.user?.id);
  const workspaceId = useAuthStore((state) => state.currentWorkspace?.id);
  const draftKey =
    userId && workspaceId ? `clinical-case-draft:v1:${userId}:${workspaceId}` : undefined;

  if (!canCreate)
    return (
      <EmptyState
        title="Case creation restricted"
        description="Workspace owners, admins, and operators can create clinical cases."
      />
    );

  return (
    <div className="space-y-10 pb-10">
      <Button asChild variant="link" className="px-0">
        <Link href="/dashboard">
          <ArrowLeft /> Dashboard
        </Link>
      </Button>
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <SectionHeader
          title="Create Clinical Case"
          description="Provide Patient and Examination Details."
          className="md:gap-1.5"
        />
      </section>
      <CreateCaseForm key={draftKey ?? 'new-case'} draftKey={draftKey} />
    </div>
  );
}

export default CreateCase;
