import { api } from '@/lib/axios';
import type { HubPage, HubSectionName } from '../types/hub.types';
export type { HubPage, HubSectionName } from '../types/hub.types';
export const getHubSection = (
  workspaceId: string,
  section: HubSectionName,
  page: number,
  signal?: AbortSignal,
) =>
  api
    .get<HubPage>('/workspaces/' + workspaceId + '/live-collaboration', {
      params: { section, page },
      signal,
    })
    .then((r) => r.data);
