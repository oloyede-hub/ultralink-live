import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
const labels = [
  'Gallbladder',
  'Liver',
  'Right kidney',
  'Pancreas',
  'Aorta',
  'IVC',
  'Spleen',
  'Other',
];
export function CaptureFields({
  label,
  note,
  onLabel,
  onNote,
  disabled,
}: {
  label: string;
  note: string;
  onLabel: (label: string) => void;
  onNote: (note: string) => void;
  disabled: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-xs font-semibold">Quick Labels</legend>
      <div className="flex flex-wrap gap-1.5">
        {labels.map((value) => (
          <Button
            key={value}
            size="xs"
            className="rounded-full text-[10px]"
            variant={label === value ? 'primary' : 'secondary'}
            aria-pressed={label === value}
            onClick={() => onLabel(value)}
          >
            {value}
          </Button>
        ))}
      </div>
      <Label htmlFor="capture-note" className="text-xs font-semibold">
        Notes
      </Label>
      <Textarea
        id="capture-note"
        value={note}
        maxLength={500}
        onChange={(e) => onNote(e.target.value)}
        placeholder="Add a note about this finding..."
        aria-describedby="capture-note-count"
      />
      <p id="capture-note-count" className="text-right text-xs text-muted-foreground">
        {note.length}/500
      </p>
    </fieldset>
  );
}
