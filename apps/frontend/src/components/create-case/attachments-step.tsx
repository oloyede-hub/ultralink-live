'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import {
  CloudUpload,
  Download,
  Eye,
  File,
  FileText,
  FlaskConical,
  ImageIcon,
  Trash2,
} from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';

import { Card } from '@/components/shared/Card/card';
import { IconContainer } from '@/components/shared/IconContainer/icon-container';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

import type { CaseValues } from './create-case-form';
import { attachmentAccept, type useCaseAttachments } from './use-case-attachments';

const suggestedFiles = [
  { label: 'Imaging', description: '(Ultrasound, X-ray, etc.)', icon: ImageIcon },
  { label: 'Previous reports', icon: FileText },
  { label: 'Lab results', icon: FlaskConical },
  { label: 'Referral documents', icon: FileText },
  { label: 'Other files', icon: File },
];

function formatFileSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

type AttachmentsStepProps = ReturnType<typeof useCaseAttachments> & {
  form: UseFormReturn<CaseValues>;
};

export function AttachmentsStep({
  form,
  attachments,
  fileErrors,
  addFiles,
  removeFile,
}: AttachmentsStepProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const preview = attachments.find((attachment) => attachment.id === previewId);

  return (
    <>
      <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div
          className={cn(
            'flex min-h-72 flex-col items-center justify-center rounded-xl border-2 border-dashed border-primary/40 bg-primary/5 px-5 py-8 text-center transition-colors',
            isDragging && 'border-primary bg-primary/10',
          )}
          onDragEnter={(event) => {
            event.preventDefault();
            if (!event.dataTransfer.types.includes('Files')) return;
            dragDepth.current += 1;
            setIsDragging(true);
          }}
          onDragOver={(event) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = 'copy';
          }}
          onDragLeave={(event) => {
            event.preventDefault();
            dragDepth.current = Math.max(0, dragDepth.current - 1);
            if (dragDepth.current === 0) setIsDragging(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            dragDepth.current = 0;
            setIsDragging(false);
            addFiles(Array.from(event.dataTransfer.files));
          }}
        >
          <CloudUpload aria-hidden="true" className="mb-4 size-12 text-primary" />
          <p className="text-base font-semibold">
            {isDragging ? 'Release to add files' : 'Drop files here'}
          </p>
          <p className="mb-3 mt-1 text-sm text-muted-foreground">or</p>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={attachmentAccept}
            className="hidden"
            aria-label="Select case attachments"
            onChange={(event) => {
              addFiles(Array.from(event.target.files ?? []));
              event.target.value = '';
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="min-w-40 border-primary/30 bg-primary/10 text-primary hover:bg-primary/15"
            aria-describedby="attachment-file-limits"
            onClick={() => inputRef.current?.click()}
          >
            Browse files
          </Button>
          <p
            id="attachment-file-limits"
            className="mt-3 text-xs leading-relaxed text-muted-foreground"
          >
            JPG, PNG, PDF, DICOM, DOCX (Max 50 MB per file, up to 10 files)
          </p>
        </div>

        <aside aria-labelledby="suggested-files-title" className="rounded-xl bg-muted/60 p-5">
          <h4 id="suggested-files-title" className="mb-4 text-sm font-semibold">
            Suggested files
          </h4>
          <ul className="space-y-4">
            {suggestedFiles.map(({ label, description, icon: Icon }) => (
              <li key={label} className="flex items-start gap-3">
                <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
                <div className="min-w-0 text-sm">
                  <p className="font-medium">{label}</p>
                  {description && (
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {description}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {fileErrors.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive"
        >
          <p className="font-medium">Some files could not be added</p>
          <ul className="mt-2 list-inside list-disc space-y-1 break-words">
            {fileErrors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <section aria-labelledby="attached-files-title" className="space-y-3">
        {' '}
        <h4 id="attached-files-title" className="text-base font-semibold">
          Attached files
        </h4>
        <p role="status" className="sr-only">
          {attachments.length} {attachments.length === 1 ? 'file' : 'files'} attached.
        </p>
        {attachments.length === 0 ? (
          <Card variant="outline" className="p-6 text-center text-sm text-muted-foreground">
            No files added yet. Browse or drop files above.
          </Card>
        ) : (
          <Card variant="outline">
            <ul className="divide-y divide-border">
              {attachments.map((attachment) => (
                <li key={attachment.id} className="flex flex-wrap items-center gap-3 p-4 sm:gap-4">
                  {attachment.kind === 'image' ? (
                    <Image
                      src={attachment.url}
                      alt=""
                      width={72}
                      height={56}
                      unoptimized
                      className="h-14 w-18 shrink-0 rounded-lg bg-muted object-cover"
                    />
                  ) : (
                    <IconContainer
                      variant={attachment.kind === 'pdf' ? 'danger' : 'secondary'}
                      size="lg"
                      className="h-14 w-18"
                      aria-hidden="true"
                    >
                      <FileText />
                    </IconContainer>
                  )}
                  <div className="min-w-0 flex-1 basis-32">
                    <p className="break-all text-sm font-semibold">{attachment.file.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatFileSize(attachment.file.size)} &middot; Ready to upload
                    </p>
                  </div>
                  <div className="ml-auto flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      leftIcon={<Eye />}
                      className="text-primary"
                      aria-label={`Preview ${attachment.file.name}`}
                      onClick={() => setPreviewId(attachment.id)}
                    >
                      Preview
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-9 text-muted-foreground hover:text-destructive"
                      aria-label={`Remove ${attachment.file.name}`}
                      onClick={() => removeFile(attachment.id)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
        <p className="text-xs leading-relaxed text-muted-foreground">
          Files stay available while this case is open. Reselect them after reloading a saved draft.
        </p>
      </section>

      <div className="space-y-2.5">
        <Label htmlFor="attachment-note">Optional note</Label>
        <Textarea
          id="attachment-note"
          placeholder="Previous scan from two weeks ago."
          rows={2}
          maxLength={2000}
          className="min-h-20"
          {...form.register('attachmentNote')}
        />
      </div>

      <Dialog
        open={Boolean(preview)}
        onOpenChange={(open) => {
          if (!open) setPreviewId(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader className="pr-10">
            <DialogTitle className="break-all leading-normal">{preview?.file.name}</DialogTitle>
            <DialogDescription>
              {preview && formatFileSize(preview.file.size)} &middot; Attachment preview
            </DialogDescription>
          </DialogHeader>
          {preview?.kind === 'image' ? (
            <Image
              src={preview.url}
              alt={preview.file.name}
              width={1200}
              height={900}
              unoptimized
              className="max-h-[65dvh] w-full rounded-lg bg-muted object-contain"
            />
          ) : preview?.kind === 'pdf' ? (
            <object
              data={preview.url}
              type="application/pdf"
              aria-label={preview.file.name}
              className="h-[60dvh] w-full rounded-lg"
            >
              <p className="p-4 text-sm text-muted-foreground">
                Your browser cannot preview this PDF. Download it to view.
              </p>
            </object>
          ) : (
            <div className="rounded-xl bg-muted p-8 text-center text-sm text-muted-foreground">
              Preview is unavailable for this file type. Download it to open in a compatible viewer.
            </div>
          )}
          {preview && (
            <Button asChild variant="outline" className="justify-self-start">
              <a href={preview.url} download={preview.file.name}>
                <Download aria-hidden="true" /> Download file
              </a>
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
