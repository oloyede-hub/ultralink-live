import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import { Button } from '@/components/ui/button';
interface SavedCapture {
  id: string;
  fileName: string;
  captureMetadata?: { label?: string; note?: string; capturedAt?: string };
}
export function SavedCaptures({
  workspaceId,
  sessionId,
}: {
  workspaceId: string;
  sessionId: string;
}) {
  const path = '/workspaces/' + workspaceId + '/live-sessions/' + sessionId + '/captures';
  const [error, setError] = useState('');
  const query = useQuery({
    queryKey: ['clinical-captures', workspaceId, sessionId],
    queryFn: async () => (await api.get<SavedCapture[]>(path)).data,
    refetchInterval: 30000,
  });
  async function download(item: SavedCapture) {
    try {
      const { data } = await api.get<Blob>(path + '/' + item.id, { responseType: 'blob' });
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
  return (
    <section className="space-y-2 rounded-lg border border-slate-700 bg-slate-900 p-3 text-slate-100">
      <h2 className="text-sm font-semibold">Saved frames</h2>
      {query.isPending ? (
        <p className="text-xs">Loading captures...</p>
      ) : query.isError ? (
        <Button size="xs" onClick={() => void query.refetch()}>
          Retry loading captures
        </Button>
      ) : !query.data?.length ? (
        <p className="text-xs text-slate-400">Captured key frames will appear here.</p>
      ) : (
        <ul className="max-h-56 space-y-2 overflow-y-auto">
          {query.data.map((item) => (
            <li key={item.id} className="border-b border-slate-700 pb-2 text-xs">
              <p>{item.captureMetadata?.label || item.fileName}</p>
              <p className="text-slate-400">{item.captureMetadata?.note}</p>
              <Button size="xs" variant="ghost" onClick={() => void download(item)}>
                Download frame
              </Button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      )}
    </section>
  );
}
