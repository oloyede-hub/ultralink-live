import type { ReactNode } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CircleXIcon } from 'lucide-react';

export function PreflightModal({
  open,
  required,
  onClose,
  onLeave,
  children,
}: {
  open: boolean;
  required: boolean;
  onClose: () => void;
  onLeave: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !required) onClose();
      }}
    >
      <DialogContent
        showCloseButton={!required}
        className="dark collaboration-surface max-h-[calc(100dvh-2rem)] overflow-y-auto no-scrollbar border border-border bg-card text-foreground sm:max-w-lg"
        onEscapeKeyDown={(event) => {
          if (required) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          if (required) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold flex space-x-2  justify-between">
            <p>{required ? 'Ready to collaborate?' : 'Devices & session setup'}</p>
            <p>
              <CircleXIcon className="h-5 w-5 cursor-pointer hover:opacity-75" onClick={onClose} />
            </p>
          </DialogTitle>
          <DialogDescription>
            {required
              ? 'Complete the device and connection checks before joining.'
              : 'Review your devices without leaving the collaboration.'}
          </DialogDescription>
        </DialogHeader>
        {children}
        {required && (
          <Button variant="ghost" onClick={onLeave}>
            Leave collaboration
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
