'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/shared/Card/card';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner/loading-spiner';
import { collaborationError } from '@/components/schedule-collaboration/collaboration.api';
import { assignmentApi } from './assignment.api';

export function CaseDiscussion({ workspaceId, caseId }: { workspaceId: string; caseId: string }) {
  const [content, setContent] = useState('');
  const client = useQueryClient();
  const queryKey = ['case-discussion', workspaceId, caseId];
  const query = useQuery({
    queryKey,
    queryFn: () => assignmentApi.discussion(workspaceId, caseId),
    refetchInterval: 30_000,
  });
  const send = useMutation({
    mutationFn: () => assignmentApi.message(workspaceId, caseId, content.trim()),
    onSuccess: async () => {
      setContent('');
      await client.invalidateQueries({ queryKey });
    },
  });
  return (
    <Card id="discussion" variant="outline" className="scroll-mt-6 space-y-4 p-5">
      <h2 className="font-semibold">Case discussion</h2>
      {query.isPending ? (
        <LoadingSpinner />
      ) : query.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Unable to load discussion.{' '}
          <Button variant="link" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </p>
      ) : (
        <div className="max-h-96 space-y-3 overflow-y-auto">
          {query.data.length ? (
            query.data.map((message) => (
              <div key={message.id} className="space-y-1 rounded-lg bg-muted/60 p-3">
                <p className="text-xs font-semibold">
                  {message.sender.firstName} {message.sender.lastName}{' '}
                  <span className="font-normal text-muted-foreground">
                    · {new Date(message.createdAt).toLocaleString()}
                  </span>
                </p>
                <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">
              No messages yet. Add information for your collaborators.
            </p>
          )}
        </div>
      )}
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (content.trim() && !send.isPending) send.mutate();
        }}
      >
        <Label htmlFor="case-discussion-message">Message</Label>
        <Textarea
          id="case-discussion-message"
          value={content}
          maxLength={2000}
          disabled={send.isPending}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Share an update about this case..."
        />
        <div className="flex items-center justify-between">
          <span className="text-xs tabular-nums text-muted-foreground">{content.length}/2000</span>
          <Button type="submit" disabled={!content.trim() || send.isPending}>
            {send.isPending ? 'Sending...' : 'Send Message'}
          </Button>
        </div>
        {send.error && (
          <p role="alert" className="text-sm text-destructive">
            {collaborationError(send.error)}
          </p>
        )}
      </form>
    </Card>
  );
}
