import { useEffect, useState } from 'react';
import { liveSessionApi } from '../api/live-session.api';
export function useCapturePreview(workspaceId: string, caseId: string, fileId: string) {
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
      const data = await liveSessionApi.previewCapture(workspaceId, caseId, fileId);
      setUrl(URL.createObjectURL(data));
    } catch {
      setError('Unable to load this capture.');
    }
  }
  return { open, setOpen, url, error, preview };
}
