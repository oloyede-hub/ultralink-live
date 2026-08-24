import { useQuery } from '@tanstack/react-query';
// import { useRouter } from 'next/navigation';

import { workspaceApi } from '../api/workspace.api';
import toast from 'react-hot-toast';
import { authApi } from '@/features/auth/api/auth.api';
// import { useBootstrap } from './use-bootstrap';

export function useGetWorkspace() {
  return useQuery({
    // queryKey uniquely identifies this data cache
    queryKey: ['workspaces', 'me'],

    // queryFn handles the actual data fetching
    queryFn: async () => {
      const [userData, res] = await Promise.all([
        authApi.getCurrentUser().catch(() => null),
        workspaceApi.getMine(),
      ]);

      const data = res?.data;
      if (data?.workspace) {
        if (userData?.id && userData.id === data.workspace.ownerId) {
          toast.success('Welcome to your Workspace!');
        } else {
          toast(`You are welcome to ${data.workspace.name} workspace`);
        }
      }
      return data;
    },
    staleTime: 1000 * 60 * 5, // Consider data fresh for 5 minutes
    retry: 1, // Retry failed requests once before showing error
  });
}

export function useGetAllWorkspaces() {
  return useQuery({
    queryKey: ['workspaces', 'all'],
    queryFn: async () => {
      const data = await workspaceApi.getAllWorkspace();
      return data.data;
    },
    staleTime: 1000 * 60 * 5, // Consider data fresh for 5 minutes
    retry: 1, // Retry failed requests once before showing error
  });
}
