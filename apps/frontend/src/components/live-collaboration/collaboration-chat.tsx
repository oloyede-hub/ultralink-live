import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useSessionMessages } from '@/features/live-collaboration/hooks/use-session-messages';
export function CollaborationChat({
  workspaceId,
  sessionId,
  joined,
}: {
  workspaceId: string;
  sessionId: string;
  joined: boolean;
}) {
  const [content, setContent] = useState('');
  const { messages, send } = useSessionMessages(workspaceId, sessionId, () => setContent(''));
  return (
    <div className="space-y-3">
      <div role="log" aria-label="Session messages" className="max-h-80 space-y-3 overflow-y-auto">
        {messages.isPending ? (
          <p>Loading messages...</p>
        ) : messages.isError ? (
          <Button variant="outline" onClick={() => void messages.refetch()}>
            Retry messages
          </Button>
        ) : messages.data.length ? (
          messages.data.map((item) => (
            <div key={item.id} className="rounded-lg bg-secondary p-3">
              <p className="text-xs font-semibold">
                {item.sender.firstName} {item.sender.lastName}
              </p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm">{item.content}</p>
            </div>
          ))
        ) : (
          <p className="text-xs text-muted-foreground">No session messages yet.</p>
        )}
      </div>
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (content.trim()) send.mutate(content);
        }}
      >
        <Textarea
          aria-label="Session message"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={2000}
          disabled={!joined || send.isPending}
          placeholder="Message the participants..."
        />
        <Button type="submit" disabled={!joined || !content.trim() || send.isPending}>
          Send
        </Button>
      </form>
      {send.isError && (
        <p role="alert" className="text-xs text-destructive">
          Message could not be sent. Try again.
        </p>
      )}
    </div>
  );
}
