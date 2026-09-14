'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { casesApi } from './cases.api';

export function useClinicalCase(caseId: string, workspaceOverride?: string) {
  const currentWorkspaceId = useAuthStore((state) => state.currentWorkspace?.id);
  const workspaceId = workspaceOverride || currentWorkspaceId;
  const query = useQuery({
    queryKey: ['clinical-case', workspaceId, caseId],
    queryFn: () => casesApi.get(workspaceId!, caseId),
    enabled: Boolean(workspaceId && caseId),
  });
  return { ...query, workspaceId };
}
