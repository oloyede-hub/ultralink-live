import {
  MousePointer2,
  Pencil,
  MoveUpRight,
  Square,
  Circle,
  Type,
  Ruler,
  Undo2,
  Trash2,
  Snowflake,
  Play,
  Camera,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Tool } from '@/features/live-collaboration/types/annotation.types';
const tools = [
  ['pointer', 'Pointer', MousePointer2],
  ['draw', 'Draw', Pencil],
  ['arrow', 'Arrow', MoveUpRight],
  ['rectangle', 'Rectangle', Square],
  ['circle', 'Circle', Circle],
  ['text', 'Text', Type],
  ['measure', 'Measure', Ruler],
] as const;
export function AnnotationToolbar({
  tool,
  onTool,
  text,
  onText,
  frozen,
  onFreeze,
  onUndo,
  onClear,
  disabled,
}: {
  tool: Tool;
  onTool: (tool: Tool) => void;
  text: string;
  onText: (text: string) => void;
  frozen: boolean;
  onFreeze: () => void;
  onUndo: () => void;
  onClear: () => void;
  disabled: boolean;
}) {
  return (
    <div className="space-y-2 rounded-b-lg border-t border-border bg-card p-2">
      <div className="grid grid-cols-6 gap-1 lg:grid-cols-11">
        {tools.map(([value, label, Icon]) => (
          <Button
            key={value}
            size="xs"
            className="h-14 min-w-0 flex-col gap-1 px-1 text-[10px]"
            variant={tool === value ? 'primary' : 'ghost'}
            aria-pressed={tool === value}
            disabled={disabled}
            onClick={() => onTool(value)}
            leftIcon={<Icon className="size-4" />}
          >
            {label}
          </Button>
        ))}
        <Button
          size="xs"
          className="h-14 min-w-0 flex-col gap-1 px-1 text-[10px]"
          variant="ghost"
          disabled={disabled}
          onClick={onUndo}
          leftIcon={<Undo2 />}
        >
          Undo
        </Button>
        <Button
          size="xs"
          className="h-14 min-w-0 flex-col gap-1 px-1 text-[10px]"
          variant="ghost"
          disabled={disabled}
          onClick={onClear}
          leftIcon={<Trash2 />}
        >
          Clear
        </Button>
        <Button
          size="xs"
          className="h-14 min-w-0 flex-col gap-1 px-1 text-[10px]"
          variant={frozen ? 'primary' : 'ghost'}
          disabled={disabled && !frozen}
          onClick={onFreeze}
          leftIcon={frozen ? <Play /> : <Snowflake />}
        >
          {frozen ? 'Resume live' : 'Freeze'}
        </Button>
        {!frozen && (
          <Button
            size="xs"
            className="h-14 min-w-0 flex-col gap-1 px-1 text-[10px]"
            variant="ghost"
            disabled={disabled}
            onClick={onFreeze}
            leftIcon={<Camera />}
          >
            Save Image
          </Button>
        )}
      </div>
      {tool === 'text' && (
        <Input
          aria-label="Annotation text"
          value={text}
          maxLength={120}
          placeholder="Label to place on the image"
          onChange={(e) => onText(e.target.value)}
          className="text-foreground"
        />
      )}
    </div>
  );
}
