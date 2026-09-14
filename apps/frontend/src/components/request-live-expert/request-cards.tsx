'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Scan } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/shared/Card/card';
import { IconContainer } from '@/components/shared/IconContainer/icon-container';
import { StatusDot } from '@/components/shared/StatusDot/status-dot';
import { modalities } from '@/components/create-case/case-options';
import { SPECIALTIES } from '@/constants/specialties';
import { api } from '@/lib/axios';
import type { ClinicalCaseRecord } from '@/features/clinical-case/cases.api';
import type { ExpertProfile } from './request-live-expert.types';

export function ExpertCard({
  expert,
  onRequest,
  disabled = false,
}: {
  expert: ExpertProfile;
  onRequest?: () => void;
  disabled?: boolean;
}) {
  const specialty =
    SPECIALTIES.find((option) => option.value === expert.specialty)?.label || expert.specialty;
  const profession = (expert.profession || expert.title).replaceAll('-', ' ');
  return (
    <Card variant="outline" className="flex items-center gap-3 p-3 sm:p-4">
      <Avatar size="lg" className="rounded-xl">
        {expert.avatarUrl && <AvatarImage src={expert.avatarUrl} alt={expert.name} />}
        <AvatarFallback>
          {expert.name
            .split(' ')
            .map((word) => word[0])
            .slice(0, 2)
            .join('')}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold">{expert.name}</p>
          <Badge
            variant="outline"
            size="sm"
            className={
              expert.online
                ? 'border-success/20 bg-success/10 text-success'
                : 'text-muted-foreground'
            }
          >
            <StatusDot variant={expert.online ? 'success' : 'neutral'} size="xs" />
            {expert.online ? 'Online now' : 'Offline'}
          </Badge>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          <span className="capitalize">{profession}</span> &middot; {specialty}
        </p>
      </div>
      {onRequest && (
        <Button type="button" size="sm" disabled={disabled || !expert.online} onClick={onRequest}>
          Request
        </Button>
      )}
    </Card>
  );
}

export function CaseThumbnail({
  workspaceId,
  caseId,
  fileId,
}: {
  workspaceId: string;
  caseId: string;
  fileId: string;
}) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | undefined;
    void api
      .get<Blob>(`/workspaces/${workspaceId}/cases/${caseId}/attachments/${fileId}`, {
        responseType: 'blob',
        signal: controller.signal,
      })
      .then((response) => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(response.data);
        setUrl(objectUrl);
      })
      .catch(() => undefined);
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [workspaceId, caseId, fileId]);
  return url ? (
    <Image
      src={url}
      alt=""
      width={72}
      height={72}
      unoptimized
      className="size-18 shrink-0 rounded-lg bg-muted object-cover"
    />
  ) : (
    <IconContainer variant="medical" size="xl">
      <Scan aria-hidden="true" />
    </IconContainer>
  );
}

export function CaseSummary({ clinicalCase }: { clinicalCase: ClinicalCaseRecord }) {
  const image = clinicalCase.attachments.find((file) =>
    ['image/jpeg', 'image/png'].includes(file.mimeType),
  );
  const priority = { routine: 'success', urgent: 'warning', critical: 'destructive' } as const;
  return (
    <Card variant="outline" className="flex items-center gap-3 p-3 sm:p-4">
      {image ? (
        <CaseThumbnail
          key={image.id}
          workspaceId={clinicalCase.workspaceId}
          caseId={clinicalCase.id}
          fileId={image.id}
        />
      ) : (
        <IconContainer variant="medical" size="xl">
          <Scan aria-hidden="true" />
        </IconContainer>
      )}
      <div className="min-w-0 flex-1 space-y-2">
        <p className="break-words text-sm font-semibold leading-relaxed">{clinicalCase.title}</p>
        <p className="text-xs text-muted-foreground">{clinicalCase.reference}</p>
        <div className="flex flex-wrap gap-2">
          <Badge variant={priority[clinicalCase.priority]} size="sm" className="uppercase">
            {clinicalCase.priority}
          </Badge>
          <Badge
            variant="outline"
            size="sm"
            className="border-primary/20 bg-primary/10 text-primary uppercase"
          >
            {modalities.find((option) => option.value === clinicalCase.modality)?.label}
          </Badge>
        </div>
      </div>
    </Card>
  );
}
