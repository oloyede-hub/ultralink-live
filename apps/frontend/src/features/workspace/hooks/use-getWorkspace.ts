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
      const userData = await authApi.getCurrentUser();
      const data = await workspaceApi.getMine();

      if (userData?.id === data?.data.workspace.ownerId) {
        toast.success('Welcome to your Workspace!');
      } else {
        toast(`You are welcome to ${data.data.workspace.name} workspace`);
      }
      return data.data;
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
