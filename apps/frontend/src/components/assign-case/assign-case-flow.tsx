'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SectionHeader } from '@/components/shared/SectionHeader/section-header';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner/loading-spiner';
import { useClinicalCase } from '@/features/clinical-case/use-clinical-case';
import { useCasePermissions } from '@/features/clinical-case/use-case-permissions';
import { collaborationError } from '@/components/schedule-collaboration/collaboration.api';
import {
  assignmentApi,
  assignmentUrl,
  type AssignmentRecord,
  type ExpertSelection,
} from './assignment.api';
import { AssignmentStepper } from './assignment-stepper';
import { SelectExpertsStep } from './select-experts-step';
import { RoleMessageStep } from './role-message-step';
import { ReviewAssignmentStep } from './review-assignment-step';
import { AssignmentSuccess } from './assignment-success';

export function AssignCaseFlow({
  caseId,
  workspaceOverride,
  sent,
}: {
  caseId: string;
  workspaceOverride?: string;
  sent?: string;
}) {
  const router = useRouter(),
    client = useQueryClient();
  const { workspaceId, canManage } = useCasePermissions(workspaceOverride);
  const clinicalCase = useClinicalCase(caseId, workspaceId);
  const [step, setStep] = useState(0),
    [selected, setSelected] = useState<ExpertSelection[]>([]);
  const submission = useRef<string | null>(null);
  const experts = useQuery({
    queryKey: ['assignment-experts', workspaceId, caseId],
    queryFn: () => assignmentApi.experts(workspaceId!, caseId),
    enabled: Boolean(workspaceId && canManage && !sent && step === 0),
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
  const records = useQuery({
    queryKey: ['case-assignments', workspaceId, caseId],
    queryFn: () => assignmentApi.list(workspaceId!, caseId),
    enabled: Boolean(workspaceId && canManage && sent),
    refetchInterval: 30_000,
  });
  const send = useMutation({
    mutationFn: () => {
      submission.current ??= crypto.randomUUID();
      return assignmentApi.send(workspaceId!, caseId, submission.current, selected);
    },
    onSuccess: async (created) => {
      client.setQueryData<AssignmentRecord[]>(
        ['case-assignments', workspaceId, caseId],
        (previous = []) => [
          ...previous.filter((record) => !created.some((entry) => entry.id === record.id)),
          ...created,
        ],
      );
      await Promise.all([
        client.invalidateQueries({ queryKey: ['clinical-cases', workspaceId] }),
        client.invalidateQueries({ queryKey: ['clinical-case', workspaceId, caseId] }),
        client.invalidateQueries({ queryKey: ['case-assignments', workspaceId, caseId] }),
        client.invalidateQueries({ queryKey: ['assignment-experts', workspaceId, caseId] }),
        client.invalidateQueries({ queryKey: ['collaboration-experts', workspaceId, caseId] }),
      ]);
      router.replace(`${assignmentUrl(caseId, workspaceId!)}&sent=${submission.current}`);
    },
  });
  const change = (value: ExpertSelection[]) => {
    setSelected(value);
    submission.current = null;
    send.reset();
  };
  if (!canManage)
    return (
      <EmptyState
        title="Assignment restricted"
        description="Only workspace owners and admins can assign clinical cases."
      />
    );
  if (clinicalCase.isPending)
    return (
      <div className="flex min-h-96 items-center justify-center gap-3">
        <LoadingSpinner />
        Loading clinical case...
      </div>
    );
  if (!clinicalCase.data || !workspaceId)
    return (
      <EmptyState
        title="Case unavailable"
        description="This clinical case could not be loaded."
        action={<Button onClick={() => void clinicalCase.refetch()}>Try again</Button>}
      />
    );
  const caseUrl = `/dashboard/cases/${caseId}?workspace=${workspaceId}`;
  if (sent) {
    if (records.isPending)
      return (
        <div className="flex min-h-96 items-center justify-center gap-3">
          <LoadingSpinner />
          Loading assignments...
        </div>
      );
    const requested = records.data?.filter((record) => record.requestId === sent);
    if (!requested?.length)
      return (
        <EmptyState
          title="Assignments unavailable"
          description="These assignment requests could not be loaded."
          action={<Button onClick={() => void records.refetch()}>Try again</Button>}
        />
      );
    return (
      <AssignmentSuccess
        records={requested}
        caseId={caseId}
        workspaceId={workspaceId}
        onRestart={() => {
          change([]);
          setStep(0);
        }}
      />
    );
  }
  if (['COMPLETED', 'CANCELLED'].includes(clinicalCase.data.status))
    return (
      <EmptyState
        title="This case is closed"
        description="Experts cannot be assigned to a closed case."
        action={
          <Button asChild variant="outline">
            <Link href={caseUrl}>Back to case</Link>
          </Button>
        }
      />
    );
  return (
    <div className="mx-auto max-w-screen-2xl space-y-4 pb-8">
      <Button asChild variant="link" className="px-0">
        <Link href={caseUrl}>
          <ArrowLeft />
          Back to case
        </Link>
      </Button>
      <SectionHeader
        title="Assign Experts"
        description="Invite one or more experts to be responsible for this case. They will be notified and can accept or decline the assignment."
      />
      <AssignmentStepper step={step} />
      {step === 0 &&
        (experts.isPending ? (
          <div className="flex min-h-96 items-center justify-center gap-3">
            <LoadingSpinner />
            Loading experts...
          </div>
        ) : experts.isError ? (
          <EmptyState
            title="Unable to load experts"
            description="Please try again."
            action={<Button onClick={() => void experts.refetch()}>Try again</Button>}
          />
        ) : (
          <SelectExpertsStep
            experts={experts.data || []}
            selected={selected}
            onChange={change}
            onContinue={() => setStep(1)}
            onRefresh={() => void experts.refetch()}
          />
        ))}
      {step === 1 && (
        <RoleMessageStep
          selected={selected}
          clinicalCase={clinicalCase.data}
          onChange={change}
          onBack={() => setStep(0)}
          onContinue={() => setStep(2)}
        />
      )}
      {step === 2 && (
        <ReviewAssignmentStep
          selected={selected}
          clinicalCase={clinicalCase.data}
          pending={send.isPending || send.isSuccess}
          error={send.error ? collaborationError(send.error) : undefined}
          onBack={() => setStep(1)}
          onSend={() => send.mutate()}
        />
      )}
    </div>
  );
}
