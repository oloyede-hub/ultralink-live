import { useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useClinicalCase } from '@/features/clinical-case/use-clinical-case';
import { liveExpertApi } from '../api/live-expert.api';
import { useLiveUpdates } from './use-live-updates';
import type { ExpertProfile, RequestLiveExpertStep, RequestType } from '../types/live-expert.types';
export function useLiveRequestFlow(caseId: string) {
  const clinicalCaseQuery = useClinicalCase(caseId);
  const { workspaceId } = clinicalCaseQuery;
  const router = useRouter();
  const params = useSearchParams();
  const requestId = params.get('request');
  const client = useQueryClient();
  const [step, setStep] = useState<RequestLiveExpertStep>('form');
  const [expertise, setExpertise] = useState('');
  const [requestType, setRequestType] = useState<RequestType>('guidance');
  const [message, setMessage] = useState('');
  const [selectedExpert, setSelectedExpert] = useState<ExpertProfile | null>(null);
  const [filter, setFilter] = useState('All');
  const submissionId = useRef<string | null>(null);
  useLiveUpdates(workspaceId);
  const expertsQuery = useQuery({
    queryKey: ['live-experts', workspaceId, caseId],
    queryFn: () => liveExpertApi.available(workspaceId!, caseId),
    enabled: Boolean(workspaceId && step === 'experts' && !requestId),
    refetchInterval: 10_000,
  });
  const requestQuery = useQuery({
    queryKey: ['live-request', workspaceId, requestId],
    queryFn: () => liveExpertApi.get(workspaceId!, requestId!),
    enabled: Boolean(workspaceId && requestId),
    refetchInterval: (query) => (query.state.data?.status === 'pending' ? 3000 : false),
  });
  const create = useMutation({
    mutationFn: () => {
      if (!workspaceId || !selectedExpert) throw new Error('Choose an expert.');
      submissionId.current ??= crypto.randomUUID();
      return liveExpertApi.create(workspaceId, caseId, {
        clientRequestId: submissionId.current,
        expertId: selectedExpert.id,
        expertise,
        requestType,
        message,
      });
    },
    onSuccess: (request) => {
      client.setQueryData(['live-request', workspaceId, request.id], request);
      router.replace(`/dashboard/cases/${caseId}/request-live-expert?request=${request.id}`);
    },
    onError: () => {
      void expertsQuery.refetch();
    },
  });
  const cancel = useMutation({
    mutationFn: () => liveExpertApi.cancel(workspaceId!, requestId!),
    onSuccess: (request) => client.setQueryData(['live-request', workspaceId, requestId], request),
    onSettled: () => {
      void requestQuery.refetch();
    },
  });

  function resetRequest() {
    submissionId.current = null;
    setSelectedExpert(null);
    setStep('experts');
    create.reset();
    router.replace(`/dashboard/cases/${caseId}/request-live-expert`);
  }

  const selectExpert = (expert: ExpertProfile) => {
    setSelectedExpert(expert);
    submissionId.current = null;
    create.reset();
    setStep('confirmation');
  };
  return {
    clinicalCaseQuery,
    workspaceId,
    router,
    requestId,
    preferredExpertId: params.get('expert'),
    step,
    setStep,
    expertise,
    setExpertise,
    requestType,
    setRequestType,
    message,
    setMessage,
    selectedExpert,
    selectExpert,
    filter,
    setFilter,
    resetRequest,
    expertsQuery,
    requestQuery,
    create,
    cancel,
  };
}
