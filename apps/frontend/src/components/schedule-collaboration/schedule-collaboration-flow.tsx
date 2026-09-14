'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AppLoading } from '@/components/common/loader';
import { SectionHeader } from '@/components/shared/SectionHeader/section-header';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { Card } from '@/components/shared/Card/card';
import { DateCalendar } from '@/components/shared/DateCalendar/date-calendar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { CaseSummary } from '@/components/request-live-expert/request-cards';
import { useClinicalCase } from '@/features/clinical-case/use-clinical-case';
import { SchedulingExpertCard, expertDescription } from './scheduling-expert-card';
import { CollaborationSummary } from './collaboration-summary';
import { CollaborationStatus } from './collaboration-status';
import { collaborationApi, collaborationError, watDay, watTime } from './collaboration.api';
import { useCollaborationUpdates } from './use-collaboration-updates';

export function ScheduleCollaborationFlow({ caseId }: { caseId: string }) {
  const params = useSearchParams(),
    router = useRouter(),
    client = useQueryClient();
  const caseQuery = useClinicalCase(caseId, params.get('workspace') || undefined);
  const { workspaceId } = caseQuery,
    requestId = params.get('request');
  const [step, setStep] = useState<'choose' | 'experts' | 'date' | 'review'>('choose');
  const [mode, setMode] = useState<'assigned' | 'other' | null>(null);
  const [expertId, setExpertId] = useState(''),
    [search, setSearch] = useState('');
  const [day, setDay] = useState(() => watDay()),
    [startsAt, setStartsAt] = useState('');
  const [limits] = useState(() => ({
    min: watDay(),
    max: watDay(new Date(new Date().getTime() + 90 * 86400_000)),
  }));
  const [message, setMessage] = useState('');
  const submission = useRef<string | null>(null);
  useCollaborationUpdates(workspaceId);
  const experts = useQuery({
    queryKey: ['collaboration-experts', workspaceId, caseId],
    queryFn: () => collaborationApi.experts(workspaceId!, caseId),
    enabled: Boolean(workspaceId && !requestId && (step === 'choose' || step === 'experts')),
    refetchInterval: step === 'choose' || step === 'experts' ? 30_000 : false,
  });
  const assigned = (experts.data || []).filter((expert) => expert.assigned);
  const selectedMode = mode || (assigned.length ? 'assigned' : 'other');
  const selectedExpert =
    experts.data?.find((expert) => expert.id === expertId) ||
    (selectedMode === 'assigned' ? assigned[0] : undefined);
  const slots = useQuery({
    queryKey: ['collaboration-slots', workspaceId, caseId, selectedExpert?.id, day],
    queryFn: () => collaborationApi.slots(workspaceId!, caseId, selectedExpert!.id, day),
    enabled: Boolean(workspaceId && selectedExpert && step === 'date' && !requestId),
    refetchInterval: 30_000,
  });
  const request = useQuery({
    queryKey: ['collaborations', workspaceId, 'request', requestId],
    queryFn: () => collaborationApi.get(workspaceId!, requestId!),
    enabled: Boolean(workspaceId && requestId),
    refetchInterval: 30_000,
  });
  const create = useMutation({
    mutationFn: () => {
      if (!workspaceId || !selectedExpert || !startsAt)
        throw new Error('Choose an expert and a time.');
      submission.current ??= crypto.randomUUID();
      return collaborationApi.create(workspaceId, caseId, {
        clientRequestId: submission.current,
        expertId: selectedExpert.id,
        startsAt,
        message,
      });
    },
    onSuccess: (record) => {
      client.setQueryData(['collaborations', workspaceId, 'request', record.id], record);
      void client.invalidateQueries({ queryKey: ['collaborations', workspaceId, 'case', caseId] });
      router.replace(
        `/dashboard/cases/${caseId}/schedule-collaboration?workspace=${workspaceId}&request=${record.id}`,
      );
    },
    onError: () => {
      void slots.refetch();
    },
  });
  if (caseQuery.isPending) return <AppLoading message="Loading clinical case..." />;
  if (!caseQuery.data)
    return (
      <EmptyState
        title="Case unavailable"
        description="This case could not be loaded."
        action={<Button onClick={() => void caseQuery.refetch()}>Try again</Button>}
      />
    );
  const clinicalCase = caseQuery.data,
    caseUrl = `/dashboard/cases/${caseId}?workspace=${workspaceId}`;
  if (requestId)
    return (
      <section className="mx-auto w-full max-w-lg py-4 sm:py-8">
        {request.isPending ? (
          <AppLoading message="Loading collaboration..." />
        ) : request.data?.caseId === caseId ? (
          <CollaborationStatus
            key={request.data.id}
            request={request.data}
            clinicalCase={clinicalCase}
          />
        ) : (
          <EmptyState
            title="Request unavailable"
            description="This collaboration could not be loaded."
            action={<Button onClick={() => void request.refetch()}>Try again</Button>}
          />
        )}
      </section>
    );
  const titles = {
    choose: ['Schedule Collaboration', "Choose who you'd like to collaborate with."],
    experts: ['Find another expert', 'Choose an online expert from across the platform.'],
    date: ['Select Date & Time', 'Choose a date and time for the collaboration.'],
    review: ['Review Collaboration', 'Check the details before sending the request.'],
  };
  const resetSubmission = () => {
    submission.current = null;
    create.reset();
  };
  const filtered = (experts.data || []).filter(
    (expert) =>
      expert.online &&
      `${expert.name} ${expertDescription(expert)} ${expert.specialty}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  return (
    <section className="mx-auto flex w-full max-w-lg flex-col gap-6 py-4 sm:py-8">
      <SectionHeader title={titles[step][0]} description={titles[step][1]} />
      {experts.isPending ? (
        <AppLoading message="Loading experts..." />
      ) : experts.isError ? (
        <EmptyState
          title="Unable to load experts"
          description="Please try again."
          action={<Button onClick={() => void experts.refetch()}>Try again</Button>}
        />
      ) : (
        <>
          {step === 'choose' && (
            <div className="flex min-h-130 flex-col gap-6">
              <CaseSummary clinicalCase={clinicalCase} />
              <fieldset className="mt-2 space-y-3">
                <legend className="sr-only">Choose a collaborator</legend>
                <label className={`block ${assigned.length ? 'cursor-pointer' : 'opacity-60'}`}>
                  <Card variant="outline" className="flex items-center gap-4 p-5">
                    <input
                      type="radio"
                      name="collaborator"
                      value="assigned"
                      className="size-5 accent-primary"
                      checked={selectedMode === 'assigned'}
                      disabled={!assigned.length}
                      onChange={() => {
                        setMode('assigned');
                        setExpertId('');
                        setStartsAt('');
                        resetSubmission();
                      }}
                    />
                    <span>
                      <span className="block text-sm font-semibold">Use an assigned expert</span>
                      <span className="mt-1 block text-sm text-muted-foreground">
                        {assigned.length
                          ? `${assigned[0].name} (Assigned)`
                          : 'No expert is assigned to this case yet.'}
                      </span>
                    </span>
                  </Card>
                </label>
                <label className="block cursor-pointer">
                  <Card variant="outline" className="flex items-center gap-4 p-5">
                    <input
                      type="radio"
                      name="collaborator"
                      value="other"
                      className="size-5 accent-primary"
                      checked={selectedMode === 'other'}
                      onChange={() => {
                        setMode('other');
                        setExpertId('');
                        setStartsAt('');
                        resetSubmission();
                      }}
                    />
                    <span>
                      <span className="block text-sm font-semibold">Find another expert</span>
                      <span className="mt-1 block text-sm text-muted-foreground">
                        Find online experts across the platform
                      </span>
                    </span>
                  </Card>
                </label>
                {selectedMode === 'assigned' && assigned.length > 1 && (
                  <div className="space-y-2">
                    <Label htmlFor="assigned-expert">Assigned expert</Label>
                    <Select
                      value={selectedExpert?.id}
                      onValueChange={(value) => {
                        setExpertId(value);
                        setStartsAt('');
                        resetSubmission();
                      }}
                    >
                      <SelectTrigger id="assigned-expert">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {assigned.map((expert) => (
                          <SelectItem key={expert.id} value={expert.id}>
                            {expert.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </fieldset>
              <div className="mt-auto flex justify-between gap-3 pt-10">
                <Button asChild variant="outline">
                  <Link href={caseUrl}>Cancel</Link>
                </Button>
                <Button
                  rightIcon={<ArrowRight />}
                  disabled={selectedMode === 'assigned' && !selectedExpert}
                  onClick={() => setStep(selectedMode === 'assigned' ? 'date' : 'experts')}
                >
                  Continue
                </Button>
              </div>
              {!experts.data?.length && (
                <p className="text-sm text-muted-foreground">
                  No online experts were found. Open the expert search to check again.
                </p>
              )}
            </div>
          )}
          {step === 'experts' && (
            <div className="space-y-4">
              <Label htmlFor="expert-search" className="sr-only">
                Search experts
              </Label>
              <Input
                id="expert-search"
                placeholder="Search by name or specialty"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <p role="status" className="text-sm text-muted-foreground">
                {filtered.length} online {filtered.length === 1 ? 'expert' : 'experts'} found
              </p>
              {filtered.map((expert) => (
                <SchedulingExpertCard
                  key={expert.id}
                  expert={expert}
                  onSelect={() => {
                    setExpertId(expert.id);
                    setStartsAt('');
                    resetSubmission();
                    setStep('date');
                  }}
                />
              ))}
              {!filtered.length && (
                <EmptyState
                  title={
                    search.trim() ? 'No matching online experts' : 'No experts online right now'
                  }
                  description="Try another search or check again shortly."
                  action={
                    <Button
                      variant="outline"
                      disabled={experts.isFetching}
                      onClick={() => void experts.refetch()}
                    >
                      Refresh experts
                    </Button>
                  }
                />
              )}
              <Button variant="outline" leftIcon={<ArrowLeft />} onClick={() => setStep('choose')}>
                Back
              </Button>
            </div>
          )}
          {step === 'date' && selectedExpert && (
            <div className="space-y-6">
              <SchedulingExpertCard expert={selectedExpert} />
              <div className="px-2">
                <DateCalendar
                  value={day}
                  min={limits.min}
                  max={limits.max}
                  onChange={(value) => {
                    setDay(value);
                    setStartsAt('');
                    resetSubmission();
                  }}
                />
              </div>
              <fieldset className="space-y-3">
                <legend className="text-sm font-semibold">Available times (WAT)</legend>
                {slots.isPending ? (
                  <AppLoading message="Checking times..." />
                ) : slots.isError ? (
                  <p role="alert" className="text-sm text-destructive">
                    Unable to load times.{' '}
                    <Button variant="link" onClick={() => void slots.refetch()}>
                      Try again
                    </Button>
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {slots.data?.map((slot) => (
                      <Button
                        key={slot.startsAt}
                        type="button"
                        variant={startsAt === slot.startsAt ? 'primary' : 'outline'}
                        disabled={!slot.available}
                        aria-pressed={startsAt === slot.startsAt}
                        onClick={() => {
                          setStartsAt(slot.startsAt);
                          resetSubmission();
                        }}
                      >
                        {watTime(slot.startsAt)}
                      </Button>
                    ))}
                  </div>
                )}
                {slots.data && !slots.data.some((slot) => slot.available) && (
                  <p className="text-sm text-muted-foreground">
                    No times available on this date. Choose another day.
                  </p>
                )}
              </fieldset>
              <p className="text-xs text-muted-foreground">
                Timezone: West Africa Time (WAT) · 30-minute sessions
              </p>
              <div className="flex justify-between gap-3 pt-3">
                <Button
                  variant="outline"
                  leftIcon={<ArrowLeft />}
                  onClick={() => setStep(selectedMode === 'assigned' ? 'choose' : 'experts')}
                >
                  Back
                </Button>
                <Button
                  rightIcon={<ArrowRight />}
                  disabled={
                    !startsAt ||
                    !slots.data?.some((slot) => slot.startsAt === startsAt && slot.available)
                  }
                  onClick={() => setStep('review')}
                >
                  Continue
                </Button>
              </div>
            </div>
          )}
          {step === 'review' && selectedExpert && (
            <div className="space-y-6">
              <CollaborationSummary
                startsAt={startsAt}
                expert={selectedExpert}
                clinicalCase={clinicalCase}
              />
              <div className="space-y-2">
                <Label htmlFor="schedule-message">
                  Message to expert{' '}
                  <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Textarea
                  id="schedule-message"
                  value={message}
                  disabled={create.isPending}
                  maxLength={500}
                  placeholder="Add any details to help the expert prepare..."
                  onChange={(event) => setMessage(event.target.value)}
                  aria-describedby="schedule-message-count"
                />
                <p
                  id="schedule-message-count"
                  className="text-right text-xs tabular-nums text-muted-foreground"
                >
                  {message.length}/500
                </p>
              </div>
              {create.error && (
                <p role="alert" className="text-sm text-destructive">
                  {collaborationError(create.error)}
                </p>
              )}
              <div className="flex justify-between gap-3 pt-3">
                <Button
                  variant="outline"
                  disabled={create.isPending}
                  onClick={() => setStep('date')}
                >
                  Back
                </Button>
                <Button
                  rightIcon={<ArrowRight />}
                  disabled={create.isPending}
                  onClick={() => create.mutate()}
                >
                  {create.isPending ? 'Sending...' : 'Request Session'}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
