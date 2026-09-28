import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { workspaceApi } from '../api/workspace.api';
import { useGetWorkspace } from './use-getWorkspace';

export function useInviteeEmailSuggestions(email: string) {
  const currentWorkspace = useAuthStore((state) => state.currentWorkspace);
  const { data: myWorkspace } = useGetWorkspace();
  const workspaceId = currentWorkspace?.id || myWorkspace?.workspace?.id || '';
  const search = email.trim();
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const ready =
    Boolean(workspaceId) &&
    search.length >= 2 &&
    search.length <= 254 &&
    search === debouncedSearch;
  const query = useQuery({
    queryKey: ['invitee-email-suggestions', workspaceId, debouncedSearch],
    queryFn: ({ signal }) =>
      workspaceApi.suggestInviteeEmails(workspaceId, debouncedSearch, signal),
    enabled: ready,
    retry: false,
  });

  return { ...query, data: ready ? query.data : undefined };
}
