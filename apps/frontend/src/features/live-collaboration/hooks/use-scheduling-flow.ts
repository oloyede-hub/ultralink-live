import { useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useClinicalCase } from '@/features/clinical-case/use-clinical-case';
import { collaborationApi } from '@/features/live-collaboration/api/scheduling.api';
import { watDay } from '@/features/live-collaboration/lib/collaboration.utils';
import { useCollaborationUpdates } from './use-collaboration-updates';
export function useSchedulingFlow(caseId: string) {
  const params = useSearchParams(),
    router = useRouter(),
    client = useQueryClient();
  const caseQuery = useClinicalCase(caseId, params.get('workspace') || undefined);
  const { workspaceId } = caseQuery,
    requestId = params.get('request');
  const [step, setStep] = useState<'choose' | 'experts' | 'date' | 'review'>('choose');
  const [mode, setMode] = useState<'assigned' | 'other' | null>(null);
  const [expertId, setExpertId] = useState(''),
    [search, setSearch] = useState('');
  const [day, setDay] = useState(() => watDay()),
    [startsAt, setStartsAt] = useState('');
  const [limits] = useState(() => ({
    min: watDay(),
    max: watDay(new Date(new Date().getTime() + 90 * 86400_000)),
  }));
  const [message, setMessage] = useState('');
  const submission = useRef<string | null>(null);
  useCollaborationUpdates(workspaceId);
  const experts = useQuery({
    queryKey: ['collaboration-experts', workspaceId, caseId],
    queryFn: () => collaborationApi.experts(workspaceId!, caseId),
    enabled: Boolean(workspaceId && !requestId && (step === 'choose' || step === 'experts')),
    refetchInterval: step === 'choose' || step === 'experts' ? 30_000 : false,
  });
  const assigned = (experts.data || []).filter((expert) => expert.assigned);
  const selectedMode = mode || (assigned.length ? 'assigned' : 'other');
  const selectedExpert =
    experts.data?.find((expert) => expert.id === expertId) ||
    (selectedMode === 'assigned' ? assigned[0] : undefined);
  const slots = useQuery({
    queryKey: ['collaboration-slots', workspaceId, caseId, selectedExpert?.id, day],
    queryFn: () => collaborationApi.slots(workspaceId!, caseId, selectedExpert!.id, day),
    enabled: Boolean(workspaceId && selectedExpert && step === 'date' && !requestId),
    refetchInterval: 30_000,
  });
  const request = useQuery({
    queryKey: ['collaborations', workspaceId, 'request', requestId],
    queryFn: () => collaborationApi.get(workspaceId!, requestId!),
    enabled: Boolean(workspaceId && requestId),
    refetchInterval: 30_000,
  });
  const create = useMutation({
    mutationFn: () => {
      if (!workspaceId || !selectedExpert || !startsAt)
        throw new Error('Choose an expert and a time.');
      submission.current ??= crypto.randomUUID();
      return collaborationApi.create(workspaceId, caseId, {
        clientRequestId: submission.current,
        expertId: selectedExpert.id,
        startsAt,
        message,
      });
    },
    onSuccess: (record) => {
      client.setQueryData(['collaborations', workspaceId, 'request', record.id], record);
      void client.invalidateQueries({ queryKey: ['collaborations', workspaceId, 'case', caseId] });
      router.replace(
        `/dashboard/cases/${caseId}/schedule-collaboration?workspace=${workspaceId}&request=${record.id}`,
      );
    },
    onError: () => {
      void slots.refetch();
    },
  });
  const resetSubmission = () => {
    submission.current = null;
    create.reset();
  };

  return {
    caseQuery,
    workspaceId,
    requestId,
    step,
    setStep,
    setMode,
    setExpertId,
    search,
    setSearch,
    day,
    setDay,
    startsAt,
    setStartsAt,
    limits,
    message,
    setMessage,
    resetSubmission,
    experts,
    assigned,
    selectedMode,
    selectedExpert,
    slots,
    request,
    create,
  };
}
