import { api } from '@/lib/axios';
import type { ExpertProfile } from '@/components/request-live-expert/request-live-expert.types';

export interface CaseListItem {
  id: string;
  workspaceId: string;
  reference: string;
  title: string;
  patientReference: string | null;
  modality: string;
  priority: string;
  status: string;
  createdAt: string;
  attachments: { id: string }[];
  experts: ExpertProfile[];
}
export interface CaseFilters {
  search: string;
  tab: string;
  modality: string;
  priority: string;
  status: string;
  expertId: string;
  from: string;
  to: string;
  page: number;
  pageSize: number;
  order: 'asc' | 'desc';
}
export interface CaseListResponse {
  items: CaseListItem[];
  total: number;
  counts: Record<string, number>;
  page: number;
  pageSize: number;
}
export const initialCaseFilters: CaseFilters = {
  search: '',
  tab: 'all',
  modality: '',
  priority: '',
  status: '',
  expertId: '',
  from: '',
  to: '',
  page: 1,
  pageSize: 10,
  order: 'desc',
};
export const caseListApi = {
  async list(workspaceId: string, filters: CaseFilters, signal?: AbortSignal) {
    const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ''));
    return (await api.get<CaseListResponse>(`/workspaces/${workspaceId}/cases`, { params, signal }))
      .data;
  },
  async experts(workspaceId: string) {
    return (await api.get<ExpertProfile[]>(`/workspaces/${workspaceId}/cases/experts`)).data;
  },
  async assign(workspaceId: string, caseId: string, expertId: string) {
    return api.post(`/workspaces/${workspaceId}/cases/${caseId}/assignments`, { expertId });
  },
};

export const caseTabs = [
  ['all', 'All Cases'],
  ['open', 'Open'],
  ['progress', 'In Progress'],
  ['review', 'Under Review'],
  ['closed', 'Closed'],
  ['mine', 'My Cases'],
] as const;
export const modalityOptions = [
  ['ULTRASOUND', 'Ultrasound'],
  ['CT', 'CT'],
  ['XRAY', 'X-Ray'],
  ['MRI', 'MRI'],
  ['OTHER', 'Other'],
] as const;
export const priorityOptions = [
  ['LOW', 'Low'],
  ['NORMAL', 'Routine'],
  ['HIGH', 'Urgent'],
  ['EMERGENCY', 'Critical'],
] as const;
export const statusLabels: Record<string, string> = {
  OPEN: 'Open',
  ASSIGNED: 'In Progress',
  LIVE: 'In Progress',
  REPORTING: 'Under Review',
  COMPLETED: 'Closed',
  CANCELLED: 'Cancelled',
};
