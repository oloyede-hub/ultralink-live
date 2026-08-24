import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { workspaceApi } from '../api/workspace.api';
import { useBootstrap } from './use-bootstrap';

export function useCreateWorkspace() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { bootstrap } = useBootstrap();

  return useMutation({
    mutationFn: workspaceApi.create,

    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      await bootstrap();
      router.replace('/dashboard');
    },
  });
}
