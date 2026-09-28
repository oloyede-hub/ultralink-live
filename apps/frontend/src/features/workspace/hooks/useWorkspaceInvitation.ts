import { useQuery } from '@tanstack/react-query';

import { workspaceApi } from '../api/workspace.api';

export function useWorkspaceInvitation(token: string) {
  return useQuery({
    queryKey: ['workspace-invitation', token],
    queryFn: () => workspaceApi.getInvitation(token),
    enabled: Boolean(token),
    retry: false,
  });
}
