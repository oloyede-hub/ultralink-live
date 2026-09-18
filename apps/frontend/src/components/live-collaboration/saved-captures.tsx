import { Button } from '@/components/ui/button';
import { useSessionCaptures } from '@/features/live-collaboration/hooks/use-session-captures';
export function SavedCaptures({
  workspaceId,
  sessionId,
}: {
  workspaceId: string;
  sessionId: string;
}) {
  const { query, download, error } = useSessionCaptures(workspaceId, sessionId);
  return (
    <section className="space-y-2 rounded-lg border border-border bg-card p-3 text-foreground">
      <h2 className="text-sm font-semibold">Saved frames</h2>
      {query.isPending ? (
        <p className="text-xs">Loading captures...</p>
      ) : query.isError ? (
        <Button size="xs" onClick={() => void query.refetch()}>
          Retry loading captures
        </Button>
      ) : !query.data?.length ? (
        <p className="text-xs text-muted-foreground">Captured key frames will appear here.</p>
      ) : (
        <ul className="max-h-56 space-y-2 overflow-y-auto">
          {query.data.map((item) => (
            <li key={item.id} className="border-b border-border pb-2 text-xs">
              <p>{item.captureMetadata?.label || item.fileName}</p>
              <p className="text-muted-foreground">{item.captureMetadata?.note}</p>
              <Button size="xs" variant="ghost" onClick={() => void download(item)}>
                Download frame
              </Button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
