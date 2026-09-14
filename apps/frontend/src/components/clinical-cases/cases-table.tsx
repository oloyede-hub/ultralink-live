'use client';
import Link from 'next/link';
import { ArrowDown, ArrowUp, MoreHorizontal, Scan } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';

import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import { CaseThumbnail } from '@/components/request-live-expert/request-cards';
import {
  modalityOptions,
  priorityOptions,
  statusLabels,
  type CaseListItem,
} from '@/features/clinical-case/case-list.api';

import { CaseExperts } from './case-experts';

export function CasesTable({
  items,
  canManage,
  canSchedule = false,
  order,
  onSort,
  onAssign,
}: {
  items: CaseListItem[];
  canManage: boolean;
  canSchedule?: boolean;
  order: 'asc' | 'desc';
  onSort: () => void;
  onAssign: (item: CaseListItem) => void;
}) {
  return (
    <Table className="min-w-250">
      <TableHeader className="bg-muted/70">
        <TableRow>
          {['Case', 'Patient Reference', 'Modality', 'Priority', 'Status', 'Assigned Experts'].map(
            (label) => (
              <TableHead key={label} className="px-4 text-xs">
                {label}
              </TableHead>
            ),
          )}
          <TableHead aria-sort={order === 'desc' ? 'descending' : 'ascending'}>
            <Button
              variant="ghost"
              size="sm"
              onClick={onSort}
              rightIcon={order === 'desc' ? <ArrowDown /> : <ArrowUp />}
            >
              Created At
            </Button>
          </TableHead>
          <TableHead className="text-xs">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => {
          const url = `/dashboard/cases/${item.id}?workspace=${item.workspaceId}`;
          const priorityVariant =
            item.priority === 'EMERGENCY'
              ? 'danger'
              : item.priority === 'HIGH'
                ? 'warning'
                : 'success';
          const statusVariant =
            item.status === 'OPEN'
              ? 'success'
              : ['ASSIGNED', 'LIVE'].includes(item.status)
                ? 'primary'
                : item.status === 'REPORTING'
                  ? 'info'
                  : 'neutral';
          return (
            <TableRow key={item.id}>
              <TableCell className="px-4">
                <Link href={url} className="flex items-center gap-2">
                  <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted [&_img]:size-10 [&_div]:size-10">
                    {item.attachments[0] ? (
                      <CaseThumbnail
                        workspaceId={item.workspaceId}
                        caseId={item.id}
                        fileId={item.attachments[0].id}
                      />
                    ) : (
                      <Scan className="size-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="w-52 whitespace-normal">
                    <p className="text-xs font-semibold">{item.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{item.reference}</p>
                  </div>
                </Link>
              </TableCell>
              <TableCell className="px-4 text-xs text-muted-foreground">
                {item.patientReference || 'Not provided'}
              </TableCell>
              <TableCell className="px-4">
                <Badge variant="outline" className="rounded-md bg-primary/5 text-xs">
                  <Scan className="size-3" />
                  {modalityOptions.find(([key]) => key === item.modality)?.[1] || item.modality}
                </Badge>
              </TableCell>
              <TableCell className="px-4">
                <StatusBadge variant={priorityVariant} className="rounded-md" size="sm">
                  {priorityOptions.find(([key]) => key === item.priority)?.[1] || item.priority}
                </StatusBadge>
              </TableCell>
              <TableCell className="px-4">
                <StatusBadge variant={statusVariant} dot={false} className="rounded-md" size="sm">
                  {statusLabels[item.status] || item.status}
                </StatusBadge>
              </TableCell>
              <TableCell className="px-4">
                <CaseExperts item={item} canManage={canManage} onAssign={onAssign} />
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                <p>
                  {new Date(item.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    timeZone: 'Africa/Lagos',
                  })}
                </p>
                <p className="mt-1">
                  {new Date(item.createdAt).toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                    timeZone: 'Africa/Lagos',
                  })}
                </p>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Button asChild variant="outline" size="sm" className="text-primary">
                    <Link href={url}>View</Link>
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" aria-label={`Actions for ${item.title}`}>
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={url}>View case details</Link>
                      </DropdownMenuItem>
                      {canManage && (
                        <DropdownMenuItem
                          disabled={['COMPLETED', 'CANCELLED'].includes(item.status)}
                          onSelect={() => onAssign(item)}
                        >
                          Assign expert
                        </DropdownMenuItem>
                      )}
                      {canSchedule && (
                        <DropdownMenuItem asChild>
                          <Link
                            href={`/dashboard/cases/${item.id}/schedule-collaboration?workspace=${item.workspaceId}`}
                          >
                            Schedule collaboration
                          </Link>
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
