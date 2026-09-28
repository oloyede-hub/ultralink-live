import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { InviteMemberDto } from '../types';
import { workspaceApi } from '../api/workspace.api';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { useGetWorkspace } from './use-getWorkspace';

export function useInviteMember() {
  const currentWorkspace = useAuthStore((state) => state.currentWorkspace);
  const { data: myWorkspace } = useGetWorkspace();
  const workspaceId = currentWorkspace?.id || myWorkspace?.workspace?.id || '';

  return useMutation({
    mutationFn: (data: InviteMemberDto) => workspaceApi.inviteMemberToWorkspace(workspaceId, data),
    onSuccess: () => {
      toast.success('Invitation sent successfully!');
    },
    onError: (error: unknown) => {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to send invitation.';
      toast.error(message);
    },
  });
}
