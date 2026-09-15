import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { api } from '@/lib/axios';
import type { SavedAttachment } from '@/features/clinical-case/cases.api';
import { AnnotationOverlay } from './annotation-overlay';
export function CaseCapturePreview({
  file,
  workspaceId,
  caseId,
}: {
  file: SavedAttachment;
  workspaceId: string;
  caseId: string;
}) {
  const [open, setOpen] = useState(false),
    [url, setUrl] = useState(''),
    [error, setError] = useState('');
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  async function preview() {
    setOpen(true);
    setError('');
    if (url) return;
    try {
      const response = await api.get<Blob>(
        '/workspaces/' + workspaceId + '/cases/' + caseId + '/attachments/' + file.id,
        { responseType: 'blob' },
      );
      setUrl(URL.createObjectURL(response.data));
    } catch {
      setError('Unable to load this capture.');
    }
  }
  const meta = file.captureMetadata;
  if (!meta) return null;
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => void preview()}>
        Preview capture
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{meta.label || 'Clinical capture'}</DialogTitle>
          </DialogHeader>
          {url ? (
            <div className="relative overflow-hidden rounded-lg bg-black">
              <Image
                src={url}
                alt={meta.label || 'Saved browser video frame'}
                width={meta.width}
                height={meta.height}
                unoptimized
                className="h-auto w-full"
              />
              <AnnotationOverlay items={meta.annotations} width={meta.width} height={meta.height} />
            </div>
          ) : (
            <p role={error ? 'alert' : 'status'}>{error || 'Loading capture...'}</p>
          )}
          <p className="text-xs text-muted-foreground">
            {new Date(meta.capturedAt).toLocaleString()} - Captured browser video frame.
            Measurements are uncalibrated pixels.
          </p>
          <p className="whitespace-pre-wrap text-sm">{meta.note}</p>
        </DialogContent>
      </Dialog>
    </>
  );
}
