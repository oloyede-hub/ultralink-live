'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { AppLoading } from '@/components/common/loader';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { Card } from '@/components/shared/Card/card';
import { SectionHeader } from '@/components/shared/SectionHeader/section-header';
import { StatusDot } from '@/components/shared/StatusDot/status-dot';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { cn } from '@/lib/utils';
import { liveExpertApi } from './request-live-expert.adapter';
import type { LiveSessionMessage } from './request-live-expert.types';
import { useLiveUpdates } from './use-live-updates';

export function LiveSessionRoom({ sessionId }: { sessionId: string }) {
  const currentWorkspace = useAuthStore((state) => state.currentWorkspace?.id);
  const userId = useAuthStore((state) => state.user?.id);
  const workspaceId = useSearchParams().get('workspace') || currentWorkspace;
  const client = useQueryClient();
  const [content, setContent] = useState('');
  const [joinError, setJoinError] = useState('');
  const messagesRef = useRef<HTMLDivElement>(null);
  useLiveUpdates(workspaceId);
  const room = useQuery({
    queryKey: ['live-session', workspaceId, sessionId],
    queryFn: () => liveExpertApi.room(workspaceId!, sessionId),
    enabled: Boolean(workspaceId),
    refetchInterval: 30_000,
  });
  const messages = useQuery({
    queryKey: ['live-session', workspaceId, sessionId, 'messages'],
    queryFn: () => liveExpertApi.messages(workspaceId!, sessionId),
    enabled: Boolean(workspaceId && room.data),
    refetchInterval: room.data?.status === 'ACTIVE' ? 30_000 : false,
  });
  useEffect(() => {
    if (!workspaceId) return;
    let active = true;
    void liveExpertApi
      .room(workspaceId, sessionId)
      .then(async (session) => {
        if (session.status === 'ENDED' || !active) return;
        const joined = await liveExpertApi.join(workspaceId, sessionId);
        if (active) client.setQueryData(['live-session', workspaceId, sessionId], joined);
      })
      .catch(() => {
        if (active)
          setJoinError('Unable to join this session. You may already be in another session.');
      });
    return () => {
      active = false;
    };
  }, [workspaceId, sessionId, client]);
  useEffect(() => {
    const element = messagesRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages.data?.length]);
  const send = useMutation({
    mutationFn: () => liveExpertApi.send(workspaceId!, sessionId, content.trim()),
    onSuccess: (message) => {
      setContent('');
      client.setQueryData<LiveSessionMessage[]>(
        ['live-session', workspaceId, sessionId, 'messages'],
        (previous) =>
          previous?.some((entry) => entry.id === message.id)
            ? previous
            : [...(previous || []), message].slice(-100),
      );
    },
  });
  const end = useMutation({
    mutationFn: () => liveExpertApi.end(workspaceId!, sessionId),
    onSuccess: (session) => client.setQueryData(['live-session', workspaceId, sessionId], session),
  });
  if (room.isPending) return <AppLoading message="Opening live session..." />;
  if (!room.data)
    return (
      <EmptyState
        title="Session unavailable"
        description="You may not be a participant in this session."
        action={<Button onClick={() => void room.refetch()}>Try again</Button>}
      />
    );
  const session = room.data;
  const canSend =
    session.status === 'ACTIVE' &&
    Boolean(session.participants.find((participant) => participant.userId === userId)?.joinedAt);
  return (
    <section className="mx-auto w-full max-w-3xl space-y-6 py-4 sm:py-8">
      <SectionHeader title="Live session" description={session.title} />
      <Card variant="outline" className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {session.reference} &middot;{' '}
            {session.status === 'ENDED' ? 'Session ended' : 'Live conversation'}
          </p>
          {session.status !== 'ENDED' && (
            <Button
              variant="outline"
              size="sm"
              disabled={end.isPending}
              onClick={() => end.mutate()}
            >
              End session
            </Button>
          )}
        </div>
        <div className="flex flex-wrap gap-4">
          {session.participants.map((participant) => (
            <p key={participant.id} className="flex items-center gap-2 text-sm">
              <StatusDot variant={participant.online ? 'success' : 'neutral'} />
              {participant.name}
              <span className="text-xs text-muted-foreground">
                {participant.role.toLowerCase()}
              </span>
            </p>
          ))}
        </div>
      </Card>
      {joinError && (
        <p role="alert" className="text-sm text-destructive">
          {joinError}
        </p>
      )}
      <Card variant="outline" className="p-4 sm:p-5">
        <div
          ref={messagesRef}
          className="h-80 space-y-4 overflow-y-auto pr-2"
          role="log"
          aria-label="Session messages"
          aria-live="polite"
        >
          {messages.isError ? (
            <p className="text-sm text-destructive">Unable to load messages.</p>
          ) : messages.data?.length ? (
            messages.data.map((message) => (
              <div
                key={message.id}
                className={cn(
                  'w-fit max-w-[90%] rounded-xl bg-muted p-3',
                  message.sender.id === userId && 'ml-auto bg-primary/10',
                )}
              >
                <p className="text-xs font-semibold">
                  {message.sender.firstName} {message.sender.lastName}
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm">{message.content}</p>
                <p className="mt-2 text-right text-[10px] text-muted-foreground">
                  {new Date(message.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            ))
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No messages yet. Start the conversation below.
            </p>
          )}
        </div>
        <form
          className="mt-4 space-y-3 border-t border-border pt-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (content.trim() && canSend) send.mutate();
          }}
        >
          <Label htmlFor="session-message">Message</Label>
          <Textarea
            id="session-message"
            value={content}
            maxLength={2000}
            rows={2}
            className="min-h-20"
            onChange={(event) => setContent(event.target.value)}
            disabled={!canSend || send.isPending}
            placeholder={
              session.status === 'ENDED'
                ? 'This session has ended.'
                : 'Write a message to the participants...'
            }
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={!canSend || !content.trim() || send.isPending}
              rightIcon={<Send />}
            >
              {send.isPending ? 'Sending...' : 'Send'}
            </Button>
          </div>
        </form>
        {(send.error || end.error) && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            Unable to complete the action. Please try again.
          </p>
        )}
      </Card>
      <Button asChild variant="outline">
        <Link href={`/dashboard/cases/${session.caseId}?workspace=${workspaceId}`}>
          View Case Details
        </Link>
      </Button>
    </section>
  );
}
