'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { InviteMemberForm } from '../forms/InviteMemberForm';

interface InviteMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InviteMemberDialog({
  open,
  onOpenChange,
}: InviteMemberDialogProps): React.JSX.Element {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Invite Member to your workspace</DialogTitle>

          {/* <DialogDescription>
            Create a workspace for your hospital, clinic, imaging center, or independent practice.
          </DialogDescription> */}
        </DialogHeader>

        <InviteMemberForm onSuccess={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
