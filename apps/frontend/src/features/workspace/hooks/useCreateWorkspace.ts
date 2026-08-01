import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { workspaceApi } from '../api/workspace.api';
import { useBootstrap } from './use-bootstrap';

export function useCreateWorkspace() {
  const router = useRouter();
  const { bootstrap } = useBootstrap();

  return useMutation({
    mutationFn: workspaceApi.create,

    onSuccess: async () => {
      await bootstrap();
      router.replace('/dashboard');
    },
  });
}
