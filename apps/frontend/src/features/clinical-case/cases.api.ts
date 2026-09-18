import { api } from '@/lib/axios';
import type { Annotation } from '@/features/live-collaboration/types/annotation.types';
import type { CaseValues } from './schema';

export interface SavedAttachment {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  liveSessionId?: string | null;
  captureMetadata?: {
    source: string;
    width: number;
    height: number;
    capturedAt: string;
    label: string;
    note: string;
    annotations: Annotation[];
    calibration: string;
    pairedAttachmentId?: string | null;
  } | null;
}

export interface ClinicalCaseRecord extends CaseValues {
  id: string;
  reference: string;
  workspaceId: string;
  status: string;
  createdAt: string;
  createdByName?: string;
  attachments: SavedAttachment[];
}

export const casesApi = {
  async create(workspaceId: string, values: CaseValues, files: File[], requestId: string) {
    const body = new FormData();
    Object.entries(values).forEach(([key, value]) => body.append(key, value));
    body.append('requestId', requestId);
    files.forEach((file) => body.append('attachments', file));
    const response = await api.post<ClinicalCaseRecord>(`/workspaces/${workspaceId}/cases`, body);
    return response.data;
  },
  async get(workspaceId: string, caseId: string) {
    const response = await api.get<ClinicalCaseRecord>(
      `/workspaces/${workspaceId}/cases/${caseId}`,
    );
    return response.data;
  },
  async download(workspaceId: string, caseId: string, file: SavedAttachment) {
    const response = await api.get<Blob>(
      `/workspaces/${workspaceId}/cases/${caseId}/attachments/${file.id}`,
      { responseType: 'blob' },
    );
    const url = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
