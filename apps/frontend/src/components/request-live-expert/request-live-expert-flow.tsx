'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Info,
  Send,
  Users,
  UserRound,
  MessageSquare,
  XCircle,
} from 'lucide-react';
import { AppLoading } from '@/components/common/loader';
import { SectionHeader } from '@/components/shared/SectionHeader/section-header';
import { Card } from '@/components/shared/Card/card';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { IconContainer } from '@/components/shared/IconContainer/icon-container';
import { StatusDot } from '@/components/shared/StatusDot/status-dot';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useClinicalCase } from '@/features/clinical-case/use-clinical-case';
import { ExpertCard, CaseSummary } from './request-cards';
import { liveExpertApi } from './request-live-expert.adapter';
import { useLiveUpdates } from './use-live-updates';
import type {
  ExpertProfile,
  RequestLiveExpertStep,
  RequestType,
} from './request-live-expert.types';

const expertiseOptions = [
  'Abdominal Imaging',
  'General Ultrasound',
  'Obstetric Imaging',
  'Emergency Radiology',
];
const helpOptions = [
  { value: 'guidance', label: 'Expert guidance (during procedure)' },
  { value: 'second-opinion', label: 'Second opinion (review findings)' },
  { value: 'reporting', label: 'Reporting assistance' },
] as const;
function errorMessage(error: unknown) {
  const message = isAxiosError<{ message?: string | string[] }>(error)
    ? error.response?.data.message
    : undefined;
  return Array.isArray(message)
    ? message.join(' ')
    : message || 'Unable to complete this request. Please try again.';
}

export function RequestLiveExpertFlow({ caseId }: { caseId: string }) {
  const clinicalCaseQuery = useClinicalCase(caseId);
  const { workspaceId } = clinicalCaseQuery;
  const router = useRouter();
  const params = useSearchParams();
  const requestId = params.get('request');
  const client = useQueryClient();
  const [step, setStep] = useState<RequestLiveExpertStep>('form');
  const [expertise, setExpertise] = useState('');
  const [requestType, setRequestType] = useState<RequestType>('guidance');
  const [message, setMessage] = useState('');
  const [selectedExpert, setSelectedExpert] = useState<ExpertProfile | null>(null);
  const [filter, setFilter] = useState('All');
  const submissionId = useRef<string | null>(null);
  useLiveUpdates(workspaceId);
  const expertsQuery = useQuery({
    queryKey: ['live-experts', workspaceId, caseId],
    queryFn: () => liveExpertApi.available(workspaceId!, caseId),
    enabled: Boolean(workspaceId && step === 'experts' && !requestId),
    refetchInterval: 10_000,
  });
  const requestQuery = useQuery({
    queryKey: ['live-request', workspaceId, requestId],
    queryFn: () => liveExpertApi.get(workspaceId!, requestId!),
    enabled: Boolean(workspaceId && requestId),
    refetchInterval: (query) => (query.state.data?.status === 'pending' ? 3000 : false),
  });
  const create = useMutation({
    mutationFn: () => {
      if (!workspaceId || !selectedExpert) throw new Error('Choose an expert.');
      submissionId.current ??= crypto.randomUUID();
      return liveExpertApi.create(workspaceId, caseId, {
        clientRequestId: submissionId.current,
        expertId: selectedExpert.id,
        expertise,
        requestType,
        message,
      });
    },
    onSuccess: (request) => {
      client.setQueryData(['live-request', workspaceId, request.id], request);
      router.replace(`/dashboard/cases/${caseId}/request-live-expert?request=${request.id}`);
    },
    onError: () => {
      void expertsQuery.refetch();
    },
  });
  const cancel = useMutation({
    mutationFn: () => liveExpertApi.cancel(workspaceId!, requestId!),
    onSuccess: (request) => client.setQueryData(['live-request', workspaceId, requestId], request),
    onSettled: () => {
      void requestQuery.refetch();
    },
  });

  if (clinicalCaseQuery.isPending) return <AppLoading message="Loading clinical case..." />;
  if (!clinicalCaseQuery.data)
    return (
      <EmptyState
        title="Case unavailable"
        description="This case could not be loaded in your current workspace."
      />
    );
  const clinicalCase = clinicalCaseQuery.data;
  const request = requestQuery.data;
  const experts = (expertsQuery.data || []).filter(
    (expert) =>
      filter === 'All' ||
      (filter === 'Radiologists'
        ? /radiolog/i.test(expert.profession + ' ' + expert.title)
        : filter === 'Sonographers'
          ? /sonograph|ultrasound/i.test(expert.profession + ' ' + expert.title)
          : expert.specialty.toLowerCase() === expertise.toLowerCase()),
  );

  function resetRequest() {
    submissionId.current = null;
    setSelectedExpert(null);
    setStep('experts');
    create.reset();
    router.replace(`/dashboard/cases/${caseId}/request-live-expert`);
  }

  if (requestId) {
    if (requestQuery.isPending) return <AppLoading message="Loading live request..." />;
    if (!request || request.caseId !== caseId)
      return (
        <EmptyState
          title="Request unavailable"
          description="This request could not be loaded for this case."
          action={<Button onClick={() => void requestQuery.refetch()}>Try again</Button>}
        />
      );
    const accepted = request.status === 'accepted';
    const pending = request.status === 'pending';
    const ended = request.sessionStatus === 'ENDED';
    return (
      <section className="mx-auto w-full max-w-lg space-y-6 py-4 sm:py-8">
        <header className="space-y-3 text-center">
          <IconContainer
            variant={accepted ? 'success' : pending ? 'primary' : 'secondary'}
            size="xl"
            className="mx-auto size-20 rounded-full [&>svg]:size-10"
          >
            {accepted ? <Check /> : pending ? <Send /> : <XCircle />}
          </IconContainer>
          <h1 className="text-2xl font-semibold">
            {accepted
              ? ended
                ? 'Session ended'
                : 'Expert Accepted!'
              : pending
                ? 'Request sent'
                : `Request ${request.status}`}
          </h1>
          <p className="text-sm text-muted-foreground">
            {accepted
              ? `${request.expert.name} has accepted your request.`
              : pending
                ? `Waiting for ${request.expert.name} to respond.`
                : 'You can choose another available expert.'}
          </p>
        </header>
        <CaseSummary clinicalCase={clinicalCase} />
        {accepted ? (
          <>
            <Card
              variant="outline"
              className="flex items-center gap-3 border-success/20 bg-success/5 p-4"
            >
              <IconContainer variant="success" size="lg">
                <MessageSquare />
              </IconContainer>
              <div>
                <p className="text-sm font-semibold">
                  {ended ? 'This session has ended.' : 'Your live session is ready.'}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {ended
                    ? 'You can still view the conversation.'
                    : 'Join the session to start collaborating.'}
                </p>
              </div>
            </Card>
            {request.sessionId && (
              <Button asChild className="w-full" size="lg">
                <Link
                  href={`/dashboard/live-sessions/${request.sessionId}?workspace=${workspaceId}`}
                >
                  {ended ? 'View session' : 'Join Live Session'} <ArrowRight />
                </Link>
              </Button>
            )}
            <div className="space-y-3">
              <h2 className="text-sm font-semibold">Session details</h2>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <UserRound className="size-4" />
                  Expert
                </dt>
                <dd>{request.expert.name}</dd>
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <Clock3 className="size-4" />
                  {request.sessionStatus === 'WAITING' ? 'Ready since' : 'Started'}
                </dt>
                <dd>
                  {request.sessionStartedAt
                    ? new Date(request.sessionStartedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'Not started'}
                </dd>
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <Users className="size-4" />
                  Participants
                </dt>
                <dd>
                  <Badge variant={ended ? 'ghost' : 'success'}>{ended ? 'Ended' : 'Ready'}</Badge>
                </dd>
              </dl>
            </div>
          </>
        ) : pending ? (
          <Card variant="medical" className="space-y-3 p-4">
            <p className="text-sm">
              The expert can accept or decline. This request expires at{' '}
              {new Date(request.expiresAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
              .
            </p>
            <Button variant="outline" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
              {cancel.isPending ? 'Cancelling...' : 'Cancel Request'}
            </Button>
            {cancel.error && (
              <p role="alert" className="text-sm text-destructive">
                {errorMessage(cancel.error)}
              </p>
            )}
          </Card>
        ) : (
          <Button className="w-full" onClick={resetRequest}>
            Choose Another Expert
          </Button>
        )}
        <Button asChild variant="outline" className="w-full">
          <Link href={`/dashboard/cases/${caseId}`}>View Case Details</Link>
        </Button>
      </section>
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-lg flex-col gap-6 py-4 sm:py-8">
      <SectionHeader
        title={
          step === 'form'
            ? 'Request Live Expert'
            : step === 'experts'
              ? 'Available Experts'
              : 'Confirm Request'
        }
        description={
          step === 'form'
            ? 'Tell us what kind of help you need for this case.'
            : step === 'experts'
              ? 'Experts currently online and available now.'
              : 'Send a live collaboration request to this expert.'
        }
      />
      {step === 'form' && (
        <form
          className="space-y-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (expertise) setStep('experts');
          }}
        >
          <CaseSummary clinicalCase={clinicalCase} />
          <div className="space-y-2">
            <Label htmlFor="live-expertise">
              Expertise needed{' '}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Select value={expertise} onValueChange={setExpertise} required>
              <SelectTrigger id="live-expertise" aria-required="true">
                <SelectValue placeholder="Select expertise" />
              </SelectTrigger>
              <SelectContent>
                {expertiseOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="live-help">
              Type of help{' '}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Select
              value={requestType}
              onValueChange={(value) => setRequestType(value as RequestType)}
              required
            >
              <SelectTrigger id="live-help">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {helpOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="live-message">
              Brief message <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="live-message"
              value={message}
              maxLength={500}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Add context to help the expert prepare..."
              aria-describedby="live-message-count"
            />
            <p
              id="live-message-count"
              className="text-right text-xs tabular-nums text-muted-foreground"
            >
              {message.length}/500
            </p>
          </div>
          <div className="flex flex-wrap justify-between gap-3 pt-6">
            <Button asChild variant="outline">
              <Link href={`/dashboard/cases/${caseId}`}>Cancel</Link>
            </Button>
            <Button type="submit" disabled={!expertise} rightIcon={<ArrowRight />}>
              Find Available Experts
            </Button>
          </div>
        </form>
      )}
      {step === 'experts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2" aria-label="Filter experts">
            {['All', 'Radiologists', 'Sonographers', expertise].filter(Boolean).map((option) => (
              <Button
                key={option}
                type="button"
                variant={filter === option ? 'primary' : 'secondary'}
                size="xs"
                aria-pressed={filter === option}
                onClick={() => setFilter(option)}
              >
                {option}
              </Button>
            ))}
          </div>
          {expertsQuery.isPending ? (
            <AppLoading message="Finding available experts..." />
          ) : expertsQuery.isError ? (
            <EmptyState
              title="Unable to load experts"
              description="Please try again."
              action={<Button onClick={() => void expertsQuery.refetch()}>Try again</Button>}
            />
          ) : (
            <>
              <p role="status" className="flex items-center gap-2 text-sm font-medium text-success">
                <StatusDot variant="success" />
                {experts.length} {experts.length === 1 ? 'expert' : 'experts'} available now
              </p>
              {experts.length ? (
                <div className="space-y-3">
                  {experts.map((expert) => (
                    <ExpertCard
                      key={expert.id}
                      expert={expert}
                      onRequest={() => {
                        setSelectedExpert(expert);
                        submissionId.current = null;
                        create.reset();
                        setStep('confirmation');
                      }}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No experts available"
                  description="No workspace experts match this filter right now. Try another filter or check again shortly."
                />
              )}
            </>
          )}
          <Button variant="outline" leftIcon={<ArrowLeft />} onClick={() => setStep('form')}>
            Back
          </Button>
        </div>
      )}
      {step === 'confirmation' && selectedExpert && (
        <div className="flex min-h-120 flex-col gap-6">
          <ExpertCard expert={selectedExpert} />
          <div className="space-y-2">
            <Label htmlFor="expert-message">
              Message to expert{' '}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="expert-message"
              value={message}
              maxLength={500}
              disabled={create.isPending}
              onChange={(event) => setMessage(event.target.value)}
              aria-describedby="expert-message-count"
            />
            <p
              id="expert-message-count"
              className="text-right text-xs tabular-nums text-muted-foreground"
            >
              {message.length}/500
            </p>
          </div>
          <Card variant="medical" className="flex items-start gap-3 p-4">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" />
            <p className="text-sm leading-relaxed">
              <span className="font-semibold text-primary">
                This will be sent as a real-time request.
              </span>
              <br />
              The expert will be notified immediately and can accept or decline.
            </p>
          </Card>
          {create.error && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(create.error)}
            </p>
          )}
          <div className="mt-auto flex justify-between gap-3 pt-6">
            <Button
              variant="outline"
              disabled={create.isPending}
              onClick={() => setStep('experts')}
            >
              Back
            </Button>
            <Button
              disabled={create.isPending}
              onClick={() => create.mutate()}
              rightIcon={<Send />}
            >
              {create.isPending ? 'Sending...' : 'Send Request'}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
