import { api } from '@/lib/axios';
import { liveExpertApi } from './live-expert.api';
import type { LiveKitGrant } from '../lib/livekit-media';
import type { PhonePairing, SavedCapture } from '../types/capture.types';
const root = (workspaceId: string, sessionId: string) =>
  '/workspaces/' + workspaceId + '/live-sessions/' + sessionId;
export const liveSessionApi = {
  room: liveExpertApi.room,
  join: liveExpertApi.join,
  end: liveExpertApi.end,
  messages: liveExpertApi.messages,
  send: liveExpertApi.send,
  leave: (w: string, s: string) => api.post(root(w, s) + '/leave').then((r) => r.data),
  token: (w: string, s: string) =>
    api.get<LiveKitGrant>(root(w, s) + '/media/token').then((r) => r.data),
  captures: (w: string, s: string) =>
    api.get<SavedCapture[]>(root(w, s) + '/captures').then((r) => r.data),
  saveCapture: (w: string, s: string, data: FormData) =>
    api.post(root(w, s) + '/captures', data).then((r) => r.data),
  downloadCapture: (w: string, s: string, id: string) =>
    api.get<Blob>(root(w, s) + '/captures/' + id, { responseType: 'blob' }).then((r) => r.data),
  previewCapture: (w: string, c: string, id: string, signal?: AbortSignal) =>
    api
      .get<Blob>('/workspaces/' + w + '/cases/' + c + '/attachments/' + id, {
        responseType: 'blob',
        signal,
      })
      .then((r) => r.data),
  phoneStatus: (w: string, s: string) =>
    api.get<{ paired: boolean }>(root(w, s) + '/media/phone').then((r) => r.data),
  createPhone: (w: string, s: string) =>
    api.post<{ token: string; expiresAt: string }>(root(w, s) + '/media/phone').then((r) => r.data),
  revokePhone: (w: string, s: string) =>
    api.delete(root(w, s) + '/media/phone').then((r) => r.data),
  redeemPhone: (token: string) =>
    api.post<PhonePairing>('/live-camera/redeem', { token }).then((r) => r.data),
};
