'use client';
import { AssignCaseAction } from '@/components/clinical-cases/assign-case-action';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Copy,
  FolderOpen,
  UserRoundPlus,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { AppLoading } from '@/components/common/loader';
import { Card } from '@/components/shared/Card/card';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { IconContainer } from '@/components/shared/IconContainer/icon-container';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useClinicalCase } from '@/features/clinical-case/use-clinical-case';
import { modalities } from '@/components/create-case/case-options';

const priorityVariants = {
  routine: 'success',
  urgent: 'warning',
  critical: 'destructive',
} as const;
const caseActions = [
  { title: 'Assign Expert', description: 'Invite a team member or expert', icon: UserRoundPlus },
  { title: 'Schedule Collaboration', description: 'Choose a future time', icon: CalendarDays },
  { title: 'Request Live Expert', description: 'Find an available expert now', icon: Zap },
];

export default function CaseCreatedPage() {
  const { caseId } = useParams<{ caseId: string }>();
  const query = useClinicalCase(caseId);
  const clinicalCase = query.data;

  if (query.isPending) return <AppLoading message="Loading your clinical case..." />;
  if (!clinicalCase) {
    return (
      <EmptyState
        title="Unable to load this case"
        description="The case may be unavailable in your current workspace. Try again or return to your dashboard."
        action={
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => void query.refetch()}>
              Try again
            </Button>
            <Button asChild>
              <Link href="/dashboard">Dashboard</Link>
            </Button>
          </div>
        }
      />
    );
  }

  async function copyId() {
    try {
      await navigator.clipboard.writeText(clinicalCase!.reference);
      toast.success('Case ID copied.');
    } catch {
      toast.error('Unable to copy. You can select and copy the case ID.');
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 py-4 sm:py-8">
      <header className="flex flex-col items-center text-center">
        <IconContainer
          variant="success"
          size="xl"
          className="mb-5 size-24 rounded-full [&>svg]:size-12"
          aria-hidden="true"
        >
          <Check strokeWidth={2.5} />
        </IconContainer>
        <h1 className="text-2xl font-semibold tracking-tight">Clinical case created</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your clinical case has been successfully created.
        </p>
      </header>

      <Card
        variant="outline"
        className="mx-auto w-full max-w-xl space-y-4 bg-muted/70 p-5 text-center sm:p-6"
      >
        <div>
          <p className="text-sm font-medium">Case ID</p>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-3">
            <p className="break-all text-2xl font-semibold tracking-tight">
              {clinicalCase.reference}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 text-primary"
              aria-label="Copy case ID"
              onClick={() => void copyId()}
            >
              <Copy />
            </Button>
          </div>
        </div>
        <p className="break-words text-base font-semibold">{clinicalCase.title}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Badge variant={priorityVariants[clinicalCase.priority]} className="uppercase">
            {clinicalCase.priority}
          </Badge>
          <Badge
            variant="outline"
            className="border-primary/30 bg-primary/10 text-primary uppercase"
          >
            {modalities.find((option) => option.value === clinicalCase.modality)?.label}
          </Badge>
        </div>
      </Card>

      <section aria-labelledby="case-next-actions" className="space-y-4">
        <h2 id="case-next-actions" className="text-center text-lg font-semibold">
          What would you like to do next?
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {caseActions.map(({ title, description, icon: Icon }) =>
            title !== 'Assign Expert' ? (
              <Button
                key={title}
                asChild
                variant="outline"
                className="h-auto min-h-24 justify-start gap-3 whitespace-normal p-4 text-left"
              >
                <Link
                  href={`/dashboard/cases/${clinicalCase.id}/${title === 'Schedule Collaboration' ? 'schedule-collaboration' : 'request-live-expert'}`}
                >
                  <IconContainer
                    variant={title === 'Request Live Expert' ? 'warning' : 'primary'}
                    size="md"
                    aria-hidden="true"
                  >
                    <Icon />
                  </IconContainer>
                  <span className="min-w-0 space-y-1">
                    <span className="block font-semibold">{title}</span>
                    <span className="block text-xs font-normal text-muted-foreground">
                      {description}
                    </span>
                  </span>
                </Link>
              </Button>
            ) : (
              <AssignCaseAction key={title} clinicalCase={clinicalCase} />
            ),
          )}
          <Button
            asChild
            variant="outline"
            className="h-auto min-h-24 justify-start gap-3 whitespace-normal p-4 text-left"
          >
            <Link href={`/dashboard/cases/${clinicalCase.id}`}>
              <IconContainer variant="ghost" size="md" className="text-primary" aria-hidden="true">
                <FolderOpen />
              </IconContainer>
              <span className="space-y-1">
                <span className="block font-semibold">View Case</span>
                <span className="block text-xs font-normal text-muted-foreground">
                  Go to case details
                </span>
              </span>
            </Link>
          </Button>
        </div>
      </section>

      <Button asChild variant="link" className="mx-auto mt-2">
        <Link href="/dashboard/create-case">
          Create another case <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
    </div>
  );
}
