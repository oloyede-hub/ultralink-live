import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { liveExpertApi } from '../api/live-expert.api';
import { useLiveUpdates } from './use-live-updates';
export function useLiveRequestInbox() {
  const currentWorkspace = useAuthStore((state) => state.currentWorkspace?.id);
  const params = useSearchParams();
  const workspaceId = params.get('workspace') || currentWorkspace;
  const client = useQueryClient();
  const router = useRouter();
  useLiveUpdates(workspaceId);
  const requests = useQuery({
    queryKey: ['live-request', workspaceId, 'incoming'],
    queryFn: () => liveExpertApi.incoming(workspaceId!),
    enabled: Boolean(workspaceId),
    refetchInterval: 5000,
  });
  const respond = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'accepted' | 'declined' }) =>
      liveExpertApi.respond(workspaceId!, id, status),
    onSuccess: (request) => {
      client.setQueryData(['live-request', workspaceId, request.id], request);
      if (request.status === 'accepted' && request.sessionId)
        router.push(`/dashboard/live-sessions/${request.sessionId}?workspace=${workspaceId}`);
    },
    onSettled: () => {
      void requests.refetch();
    },
  });
  return { workspaceId, requests, respond };
}
