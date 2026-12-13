import * as React from 'react';
import { Download, FileText } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { IconContainer } from '@/components/shared/IconContainer';

export interface FileItemProps extends React.HTMLAttributes<HTMLDivElement> {
  readonly name: string;
  readonly size: string;
  readonly uploadedBy: string;
  readonly uploadedAt: string;
  readonly onDownload?: () => void;
}

function FileItem({
  name,
  size,
  uploadedBy,
  uploadedAt,
  onDownload,
  className,
  ...props
}: FileItemProps): React.JSX.Element {
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-muted/50',
        className,
      )}
      {...props}
    >
      <IconContainer variant="secondary">
        <FileText className="size-4" />
      </IconContainer>

      <div className="min-w-0 flex-1">
        <h4 className="truncate font-medium">{name}</h4>

        <p className="text-xs text-muted-foreground">
          {uploadedBy} • {size}
        </p>

        <span className="text-xs text-muted-foreground">{uploadedAt}</span>
      </div>

      {onDownload && (
        <Button size="icon" variant="ghost" onClick={onDownload}>
          <Download className="size-4" />
        </Button>
      )}
    </div>
  );
}

FileItem.displayName = 'FileItem';

export { FileItem };
