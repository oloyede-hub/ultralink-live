'use client';
import Link from 'next/link';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { IconContainer } from '@/components/shared/IconContainer/icon-container';
import { useCasePermissions } from '@/features/clinical-case/use-case-permissions';
import { assignmentUrl } from '@/components/assign-case/assignment.api';

export function AssignCaseAction({
  clinicalCase,
}: {
  clinicalCase: { id: string; workspaceId: string };
}) {
  const { canManage } = useCasePermissions(clinicalCase.workspaceId);
  if (!canManage) return null;
  return (
    <Button
      asChild
      variant="outline"
      className="h-auto min-h-24 justify-start gap-3 whitespace-normal p-4 text-left"
    >
      <Link href={assignmentUrl(clinicalCase.id, clinicalCase.workspaceId)}>
        <IconContainer variant="primary" size="md" aria-hidden="true">
          <UserPlus />
        </IconContainer>
        <span className="space-y-1">
          <span className="block font-semibold">Assign Experts</span>
          <span className="block text-xs font-normal text-muted-foreground">
            Choose experts and send assignment requests
          </span>
        </span>
      </Link>
    </Button>
  );
}
