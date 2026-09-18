import { useEffect, useState } from 'react';
import { liveSessionApi } from '../api/live-session.api';
export function useCaseThumbnail(workspaceId: string, caseId: string, fileId: string) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | undefined;
    void liveSessionApi
      .previewCapture(workspaceId, caseId, fileId, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(response);
        setUrl(objectUrl);
      })
      .catch(() => undefined);
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [workspaceId, caseId, fileId]);
  return url;
}
