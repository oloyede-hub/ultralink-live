import { useState } from 'react';
import { FileText, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useClinicalCase } from '@/features/clinical-case/use-clinical-case';
import { casesApi, type SavedAttachment } from '@/features/clinical-case/cases.api';
import type { LiveSessionRoom } from '@/features/live-collaboration/types/live-expert.types';

export function CaseContext({
  session,
  workspaceId,
}: {
  session: LiveSessionRoom;
  workspaceId: string;
}) {
  const query = useClinicalCase(session.caseId, workspaceId);
  const [error, setError] = useState('');
  const record = query.data;
  async function download(file: SavedAttachment) {
    try {
      setError('');
      await casesApi.download(workspaceId, session.caseId, file);
    } catch {
      setError('Unable to download attachment. Please try again.');
    }
  }
  return (
    <section className="space-y-6 text-sm">
      <div>
        <h2 className="font-semibold">{session.reference}</h2>
        <p className="mt-1 text-muted-foreground">{session.title}</p>
      </div>
      <dl className="grid grid-cols-2 gap-5">
        {[
          ['Patient reference', record?.patientReference || session.patientReference],
          ['Modality', record?.modality],
          ['Study', record?.study],
          ['Priority', record?.priority || session.priority],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="mb-1 text-xs text-muted-foreground">{label}</dt>
            <dd className="break-words">{value || 'Not provided'}</dd>
          </div>
        ))}
      </dl>
      {query.isPending && (
        <p role="status" className="text-muted-foreground">
          Loading case details…
        </p>
      )}
      {query.isError && (
        <div role="alert">
          <p>Case details could not be loaded.</p>
          <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      )}
      {[
        ['Clinical history', record?.clinicalHistory],
        ['Clinical question', record?.clinicalQuestion],
        ['Relevant findings', record?.relevantFindings],
      ].map(([label, value]) => (
        <div key={label}>
          <h3 className="mb-2 font-medium">{label}</h3>
          <p className="whitespace-pre-wrap rounded-xl bg-secondary/60 p-4 leading-relaxed">
            {value || 'Not provided'}
          </p>
        </div>
      ))}
      <div>
        <h3 className="mb-3 font-medium">Attachments</h3>
        {record?.attachments?.length ? (
          record.attachments.map((file) => (
            <button
              type="button"
              key={file.id}
              onClick={() => void download(file)}
              className="mb-2 flex w-full items-center gap-3 rounded-xl bg-secondary/60 p-3 text-left focus-visible:outline-2 focus-visible:outline-primary"
            >
              <FileText className="size-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 break-words">{file.fileName}</span>
              <Download className="size-4 shrink-0" />
            </button>
          ))
        ) : (
          <p className="text-xs text-muted-foreground">No attachments available.</p>
        )}
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
