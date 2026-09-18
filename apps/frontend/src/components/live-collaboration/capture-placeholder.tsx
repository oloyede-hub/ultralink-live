import { ImageOff } from 'lucide-react';
import { Card } from '@/components/shared/Card/card';
import { Button } from '@/components/ui/button';
import { CaptureFields } from './capture-fields';
export function CapturePlaceholder() {
  return (
    <Card variant="outline" size="sm" className="clinical-paper space-y-4 p-3">
      <h2 className="text-xs font-semibold">Frame Capture</h2>
      <div className="flex items-center gap-3">
        <div className="grid aspect-video w-20 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
          <ImageOff className="size-6" />
        </div>
        <p className="flex-1 text-xs text-muted-foreground">No frame captured</p>
        <Button disabled size="xs" variant="outline">
          Save to Case
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Select Save Image below the ultrasound to capture a frame.
      </p>
      <CaptureFields label="" note="" onLabel={() => undefined} onNote={() => undefined} disabled />
    </Card>
  );
}
