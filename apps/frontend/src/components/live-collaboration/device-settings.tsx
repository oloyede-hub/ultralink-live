import { useState } from 'react';
import { Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DevicePreflight } from './device-preflight';
import { PhoneCameraPairing } from './phone-camera-pairing';
import type { useMediaDevices } from '@/features/live-collaboration/hooks/use-media-devices';
export function DeviceSettings({
  devices,
  operator,
  connected,
  workspaceId,
  sessionId,
}: {
  devices: ReturnType<typeof useMediaDevices>;
  operator: boolean;
  connected: boolean;
  workspaceId: string;
  sessionId: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="outline"
        size="icon"
        className="size-9"
        aria-label="Device settings"
        onClick={() => setOpen(true)}
      >
        <Settings2 className="size-4" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Live session devices</DialogTitle>
          </DialogHeader>
          <DevicePreflight
            devices={devices}
            operator={operator}
            connected={connected}
            settings
            onJoin={() => setOpen(false)}
            pending={false}
            phone={
              operator ? (
                <PhoneCameraPairing workspaceId={workspaceId} sessionId={sessionId} />
              ) : undefined
            }
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
