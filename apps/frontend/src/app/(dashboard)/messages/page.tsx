'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  ChevronDown,
  Hash,
  Loader2,
  Mail,
  Paperclip,
  Plus,
  Search,
  Send,
  Settings2,
  Users,
  X,
} from 'lucide-react';

import { AppLoading } from '@/components/common/loader';
import { Card } from '@/components/shared/Card/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { useMessages } from '@/features/messages/hooks/use-messages';
import { workspaceApi } from '@/features/workspace/api/workspace.api';
import type { WorkspaceMessage } from '@/features/messages/types';

function getInitials(sender: WorkspaceMessage['sender']) {
  return `${sender.firstName[0] ?? ''}${sender.lastName[0] ?? ''}`.toUpperCase();
}

function formatTime(date: string) {
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(
    new Date(date),
  );
}

export default function MessagesPage() {
  const currentUser = useAuthStore((state) => state.user);
  const workspace = useAuthStore((state) => state.currentWorkspace);
  const [content, setContent] = useState('');
  const [selectedParticipantId, setSelectedParticipantId] = useState<string>();
  const [showConversation, setShowConversation] = useState(true);
  const [showShareables, setShowShareables] = useState(true);
  const messageListRef = useRef<HTMLDivElement>(null);
  const { messages, isLoading, sendMessage, isSending, workspaceId } =
    useMessages(selectedParticipantId);
  const membersQuery = useQuery({
    queryKey: ['workspace-members', workspace?.id],
    queryFn: () => workspaceApi.listMembers(workspace!.id),
    enabled: Boolean(workspace?.id),
  });

  const messageParticipants = useMemo(() => {
    const senders = new Map<string, WorkspaceMessage['sender']>();
    messages.forEach((message) => senders.set(message.sender.id, message.sender));
    return [...senders.values()];
  }, [messages]);
  const participants = membersQuery.data?.map((member) => member.user) ?? messageParticipants;
  const latestMessage = messages.at(-1);

  useEffect(() => {
    const list = messageListRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedContent = content.trim();
    if (!trimmedContent || !workspaceId || isSending) return;
    await sendMessage(trimmedContent);
    setContent('');
  };

  if (!workspace) return <AppLoading message="Loading workspace..." />;
  const initials = currentUser
    ? `${currentUser.firstName[0] ?? ''}${currentUser.lastName[0] ?? ''}`
    : '?';

  return (
    <div className="-mx-6 -my-8 flex h-[calc(100%+4rem)] min-h-0 flex-col overflow-hidden bg-background text-foreground lg:-mx-10">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-border px-3 lg:px-4">
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span>Collaboration</span>
          <span>/</span>
          <span className="text-primary">Messages</span>
          <Badge variant="ghost" size="sm" className="font-mono">
            {workspace.slug}
          </Badge>
        </div>
        <div className="flex items-center gap-3">
          <Button size="xs" variant="outline" className="h-7 text-[10px]">
            <Users className="size-3" /> Invite Member
          </Button>
          <Settings2 className="size-3.5 text-muted-foreground" />
          <Mail className="size-3.5 text-muted-foreground" />
          <Bell className="size-3.5 text-primary" />
          <div className="flex size-6 items-center justify-center rounded bg-primary text-[9px] font-bold text-primary-foreground">
            {initials}
          </div>
          <ChevronDown className="size-3 text-muted-foreground" />
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[14.5rem_minmax(0,1fr)] xl:grid-cols-[14.5rem_minmax(0,1fr)_15rem]">
        <aside className="hidden min-h-0 flex-col border-r border-border bg-sidebar lg:flex">
          <div className="border-b border-border px-3 py-3">
            <div className="flex items-center justify-between">
              <h1 className="text-sm font-semibold">
                {workspace.name}
                <Badge variant="success" size="sm" className="ml-1">
                  Live
                </Badge>
              </h1>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 text-primary"
                aria-label="New conversation"
              >
                <Plus className="size-4" />
              </Button>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded border border-input bg-background px-2 py-1.5 text-[10px] text-muted-foreground">
              <Search className="size-3" /> Search conversations
            </div>
          </div>
          <div className="flex items-center justify-between border-b border-border px-3 py-3 text-[9px] uppercase tracking-wider text-muted-foreground">
            <span>Conversations</span>
            <span>{messages.length}</span>
          </div>
          <div className="p-2">
            {showConversation ? (
              <button
                type="button"
                className="w-full rounded border border-primary/30 bg-primary/10 p-2 text-left"
                onClick={() => {
                  setSelectedParticipantId(undefined);
                  setShowConversation(true);
                }}
              >
                <div className="flex items-center gap-2 text-[10px] font-semibold">
                  <Hash className="size-3 text-primary" />
                  {workspace.slug}
                  <span className="ml-auto text-primary">
                    {latestMessage ? formatTime(latestMessage.createdAt) : ''}
                  </span>
                </div>
                <p className="mt-1 truncate text-[9px] text-muted-foreground">
                  {latestMessage?.content ?? 'No messages yet'}
                </p>
              </button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full text-[10px]"
                onClick={() => setShowConversation(true)}
              >
                <Hash className="size-3" /> Open conversation
              </Button>
            )}
          </div>
          <div className="mt-2 border-t border-border px-3 pt-3 text-[9px] uppercase tracking-wider text-muted-foreground">
            Participants
          </div>
          <div className="space-y-1 px-2 pt-2">
            {participants
              .filter((sender) => sender.id !== currentUser?.id)
              .map((sender) => (
                <button
                  type="button"
                  key={sender.id}
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[10px] hover:bg-muted"
                  onClick={() => {
                    setSelectedParticipantId(sender.id);
                    setShowConversation(true);
                  }}
                >
                  <div className="flex size-6 items-center justify-center rounded bg-secondary text-[9px] text-secondary-foreground">
                    {getInitials(sender)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate">
                      {sender.firstName} {sender.lastName}
                    </p>
                    <p className="truncate text-[9px] text-muted-foreground">
                      {sender.professionalTitle ?? 'Workspace member'}
                    </p>
                  </div>
                </button>
              ))}
          </div>
        </aside>

        {showConversation ? (
          <section className="flex min-h-0 min-w-0 flex-col bg-background">
            <header className="flex min-h-14 shrink-0 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-3">
                <div className="flex size-7 items-center justify-center rounded bg-primary/10 text-primary">
                  <Hash className="size-4" />
                </div>
                <div>
                  <h2 className="text-xs font-semibold">
                    {selectedParticipantId
                      ? participants.find((participant) => participant.id === selectedParticipantId)
                        ? `${participants.find((participant) => participant.id === selectedParticipantId)?.firstName} ${participants.find((participant) => participant.id === selectedParticipantId)?.lastName}`
                        : 'Direct conversation'
                      : workspace.slug}
                  </h2>
                  <p className="text-[9px] text-muted-foreground">
                    {participants.length} participants · {messages.length} messages
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-muted-foreground">
                <Button size="xs" variant="outline" className="h-7 text-[9px]">
                  <Users className="size-3" /> Invite
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-7"
                  aria-label="Close conversation"
                  onClick={() => setShowConversation(false)}
                >
                  <X className="size-3.5" />
                </Button>
              </div>
            </header>
            <div ref={messageListRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
              {isLoading ? (
                <Loader2
                  className="mx-auto mt-5 size-4 animate-spin text-muted-foreground"
                  aria-label="Loading messages"
                />
              ) : messages.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  No messages in this conversation.
                </div>
              ) : (
                messages.map((message) => {
                  const isMine = message.senderId === currentUser?.id;
                  return (
                    <article
                      key={message.id}
                      className="mt-4 flex w-full items-end justify-start gap-2"
                    >
                      <div className="flex max-w-[80%] items-end gap-2">
                        <div className="flex size-6 shrink-0 items-center justify-center rounded bg-secondary text-[8px] font-semibold text-secondary-foreground">
                          {getInitials(message.sender)}
                        </div>
                        <div className="text-left">
                          <div className="flex items-center gap-2 text-[10px]">
                            <strong>
                              {isMine
                                ? 'You'
                                : `${message.sender.firstName} ${message.sender.lastName}`}
                            </strong>
                            <time className="text-[9px] text-muted-foreground">
                              {formatTime(message.createdAt)}
                            </time>
                          </div>
                          <p className="mt-1 rounded-lg border border-border bg-card px-3 py-2 text-[10px] leading-4 text-foreground">
                            {message.content}
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
            <form onSubmit={handleSubmit} className="shrink-0 border-t border-border p-3">
              <div className="rounded border border-input bg-card p-2 focus-within:border-ring">
                <Textarea
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder={`Message ${workspace.slug}`}
                  rows={2}
                  maxLength={2000}
                  className="min-h-12 resize-none border-0 bg-transparent p-1 text-[10px] shadow-none focus-visible:ring-0"
                  aria-label="Message content"
                />
                <div className="flex items-center justify-between pt-1">
                  <Paperclip className="size-3 text-muted-foreground" />
                  <Button
                    type="submit"
                    size="xs"
                    disabled={!content.trim() || isSending}
                    rightIcon={
                      isSending ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <Send className="size-3" />
                      )
                    }
                  >
                    {isSending ? 'Sending' : 'Send'}
                  </Button>
                </div>
              </div>
            </form>
          </section>
        ) : (
          <div className="flex min-h-0 min-w-0 flex-col items-center justify-center gap-3 bg-background text-sm text-muted-foreground">
            <Hash className="size-6" />
            <span>Conversation closed</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowConversation(true)}
            >
              Open conversation
            </Button>
          </div>
        )}

        {showShareables ? (
          <aside className="hidden min-h-0 flex-col border-l border-border bg-sidebar xl:flex">
            <div className="flex h-14 items-center justify-between border-b border-border px-3">
              <h2 className="text-[10px] font-semibold uppercase tracking-wider">
                Conversation details
              </h2>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7"
                aria-label="Close conversation details"
                onClick={() => setShowShareables(false)}
              >
                <X className="size-3.5" />
              </Button>
            </div>
            <div className="space-y-4 overflow-y-auto p-3 text-[9px]">
              <Card size="sm" className="p-3">
                <p className="text-[8px] uppercase text-primary">Workspace</p>
                <h3 className="mt-1 text-xs font-semibold">{workspace.name}</h3>
                <p className="mt-2 text-muted-foreground">
                  {messages.length} messages shared by {participants.length} participants.
                </p>
              </Card>
              <div>
                <div className="mb-2 text-[8px] uppercase tracking-wider text-muted-foreground">
                  Participants
                </div>
                <div className="space-y-1.5">
                  {participants.map((sender) => (
                    <div
                      key={sender.id}
                      className="flex items-center gap-2 rounded border border-border bg-card p-2"
                    >
                      <div className="flex size-6 items-center justify-center rounded bg-secondary text-[8px]">
                        {getInitials(sender)}
                      </div>
                      <span className="flex-1">
                        {sender.firstName} {sender.lastName}
                        <br />
                        <span className="text-[8px] text-muted-foreground">
                          {sender.professionalTitle ?? 'Workspace member'}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        ) : (
          <div className="hidden items-start justify-center border-l border-border pt-4 xl:flex">
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Open conversation details"
              onClick={() => setShowShareables(true)}
            >
              <Users className="size-3.5" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
