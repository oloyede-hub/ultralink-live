import { PlusCircle, Ruler } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  pixelDistance,
  type Annotation,
} from '@/features/live-collaboration/types/annotation.types';
export function MeasurementPanel({
  items,
  width,
  height,
  onMeasure,
  enabled,
}: {
  items: Annotation[];
  width: number;
  height: number;
  onMeasure: () => void;
  enabled: boolean;
}) {
  const measurements = items.filter((item) => item.type === 'measure');
  return (
    <section className="space-y-3" aria-label="Measurements">
      {measurements.length ? (
        <ol className="space-y-2">
          {measurements.map((item, index) => (
            <li
              key={item.id}
              className="flex items-start gap-3 rounded-lg border border-border bg-secondary p-3"
            >
              <Ruler className="size-4 text-primary" />
              <div>
                <p className="text-xs font-semibold">
                  {index + 1}. {pixelDistance(item.points, width, height).toFixed(1)} px
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.text || 'Image measurement'}
                </p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="py-3 text-xs text-muted-foreground">
          No measurements yet. Select two points on the ultrasound image.
        </p>
      )}
      <Button
        size="sm"
        variant="secondary"
        className="w-full"
        leftIcon={<PlusCircle />}
        disabled={!enabled}
        onClick={onMeasure}
      >
        Add Measurement
      </Button>
      <p className="text-[10px] text-muted-foreground">
        Uncalibrated pixels. Physical units require image calibration.
      </p>
    </section>
  );
}
