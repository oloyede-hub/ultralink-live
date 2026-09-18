import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { liveSessionApi } from '../api/live-session.api';
import { frameBlob } from '../lib/capture-frame';
import type { SaveCaptureInput, SavedCapture } from '../types/capture.types';
export function useSaveCapture(workspaceId: string, sessionId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ pair, items, label, note }: SaveCaptureInput) => {
      const data = new FormData();
      data.append('requestId', pair.requestId);
      data.append(
        'metadata',
        JSON.stringify({
          capturedAt: pair.ultrasound.capturedAt,
          probeCapturedAt: pair.probe?.capturedAt,
          label,
          note,
          annotations: items,
        }),
      );
      data.append('frames', await frameBlob(pair.ultrasound), 'ultrasound.png');
      if (pair.probe) data.append('frames', await frameBlob(pair.probe), 'probe.png');
      return liveSessionApi.saveCapture(workspaceId, sessionId, data);
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['clinical-captures', workspaceId, sessionId] });
      void client.invalidateQueries({ queryKey: ['clinical-case'] });
    },
  });
}
export function useSessionCaptures(workspaceId: string, sessionId: string) {
  const [error, setError] = useState('');
  const query = useQuery({
    queryKey: ['clinical-captures', workspaceId, sessionId],
    queryFn: () => liveSessionApi.captures(workspaceId, sessionId),
    refetchInterval: 30000,
  });
  async function download(item: SavedCapture) {
    try {
      const data = await liveSessionApi.downloadCapture(workspaceId, sessionId, item.id);
      const url = URL.createObjectURL(data),
        link = document.createElement('a');
      link.href = url;
      link.download = item.fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setError('');
    } catch {
      setError('Unable to download this capture.');
    }
  }
  return { query, download, error };
}
