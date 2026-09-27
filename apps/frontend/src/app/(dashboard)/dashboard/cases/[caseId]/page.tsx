'use client';

import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Download, FileText, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { useState, Suspense } from 'react';

import { AppLoading } from '@/components/common/loader';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { Card } from '@/components/shared/Card/card';
import { SectionHeader } from '@/components/shared/SectionHeader/section-header';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { useClinicalCase } from '@/features/clinical-case/use-clinical-case';
import { casesApi, type SavedAttachment } from '@/features/clinical-case/cases.api';
import { CaseCollaborations } from '@/components/schedule-collaboration/case-collaborations';
import { ReviewStep } from '@/components/create-case/review-step';
import { CaseAssignments } from '@/components/assign-case/case-assignments';
import { CaseCapturePreview } from '@/components/live-collaboration/case-capture-preview';
import { CaseDiscussion } from '@/components/assign-case/case-discussion';
import { useCasePermissions } from '@/features/clinical-case/use-case-permissions';

export default function CaseDetailsPage() {
  return (
    <Suspense fallback={<AppLoading message="Loading clinical case..." />}>
      <CaseDetailsContent />
    </Suspense>
  );
}
function CaseDetailsContent() {
  const { caseId } = useParams<{ caseId: string }>();
  const workspaceOverride = useSearchParams().get('workspace') || undefined;
  const query = useClinicalCase(caseId, workspaceOverride);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const clinicalCase = query.data;
  const { canRequestLiveExpert, canSchedule } = useCasePermissions(query.workspaceId);
  const hasWorkspaceAccess = useAuthStore(
    (state) =>
      state.user?.role === 'SUPER_ADMIN' ||
      state.currentWorkspace?.id === query.workspaceId ||
      Boolean(state.workspaces?.some((entry) => entry.workspace.id === query.workspaceId)),
  );

  if (query.isPending) return <AppLoading message="Loading clinical case..." />;
  if (!clinicalCase)
    return (
      <EmptyState
        title="Case unavailable"
        description="This case could not be loaded in your current workspace."
        action={
          <Button variant="outline" onClick={() => void query.refetch()}>
            Try again
          </Button>
        }
      />
    );

  async function download(file: SavedAttachment) {
    if (!query.workspaceId) return;
    setDownloadingId(file.id);
    try {
      await casesApi.download(query.workspaceId, caseId, file);
    } catch {
      toast.error('Unable to download this attachment. Please try again.');
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    // <div className="mx-auto space-y-6 pb-10">
    <div className="mx-auto space-y-6 pb-10">
      <Button asChild variant="link" className="px-0">
        <Link href="/dashboard">
          <ArrowLeft /> Dashboard
        </Link>
      </Button>
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
        <SectionHeader title="Clinical case" description={clinicalCase.reference} />
        {canRequestLiveExpert && (
          <Button asChild className="w-full sm:w-fit">
            <Link href={`/dashboard/cases/${clinicalCase.id}/request-live-expert`}>
              <Zap /> Request Live Expert
            </Link>
          </Button>
        )}
        {query.workspaceId && (
          <CaseCollaborations
            workspaceId={query.workspaceId}
            caseId={caseId}
            canSchedule={canSchedule}
          />
        )}
        <ReviewStep
          values={clinicalCase}
          attachments={[]}
          showNextSteps={false}
          showAttachments={false}
        />
        {hasWorkspaceAccess && query.workspaceId && (
          <CaseAssignments workspaceId={query.workspaceId} caseId={caseId} />
        )}
        <Card variant="outline" className="space-y-4 p-5">
          <h3 className="font-semibold">Attachments ({clinicalCase.attachments.length})</h3>
          {clinicalCase.attachments.length ? (
            <ul className="divide-y divide-border">
              {clinicalCase.attachments.map((file) => (
                <li key={file.id} className="flex flex-wrap items-center gap-3 py-3">
                  <FileText className="size-5 shrink-0 text-primary" aria-hidden="true" />
                  <span className="min-w-0 flex-1 break-all text-sm">
                    {file.fileName}
                    {file.captureMetadata?.label && (
                      <span className="block text-xs text-muted-foreground">
                        {file.captureMetadata.label}
                      </span>
                    )}
                  </span>
                  {file.captureMetadata && query.workspaceId && (
                    <CaseCapturePreview
                      file={file}
                      workspaceId={query.workspaceId}
                      caseId={caseId}
                    />
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Download />}
                    disabled={downloadingId !== null}
                    onClick={() => void download(file)}
                  >
                    {downloadingId === file.id ? 'Downloading...' : 'Download'}
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No attachments added.</p>
          )}
          {clinicalCase.attachmentNote && (
            <div>
              <p className="text-sm font-medium">Attachment note</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                {clinicalCase.attachmentNote}
              </p>
            </div>
          )}
        </Card>
        {hasWorkspaceAccess && query.workspaceId && (
          <CaseDiscussion workspaceId={query.workspaceId} caseId={caseId} />
        )}
      </div>
    </div>
  );
}
