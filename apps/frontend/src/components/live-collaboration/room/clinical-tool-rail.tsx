import {
  MousePointer2,
  Pencil,
  Ruler,
  MoveUpRight,
  Type,
  Square,
  Circle,
  Undo2,
  Trash2,
} from 'lucide-react';
import type { Tool } from '@/features/live-collaboration/types/annotation.types';
import { RoomControl } from './room-control';

export function ClinicalToolRail({
  tool,
  onTool,
  disabled,
  reason,
  onCommand,
}: {
  tool: Tool;
  onTool: (tool: Tool) => void;
  disabled: boolean;
  reason?: string;
  onCommand: (command: string) => void;
}) {
  return (
    <nav
      aria-label="Clinical annotation tools"
      className="room-tool-rail hidden shrink-0 rounded-2xl border border-border bg-card lg:grid"
    >
      {(
        [
          ['pointer', 'Pointer', MousePointer2],
          ['draw', 'Annotate', Pencil],
          ['measure', 'Measure', Ruler],
          ['arrow', 'Arrow', MoveUpRight],
          ['text', 'Text', Type],
          ['rectangle', 'Rectangle', Square],
          ['circle', 'Circle', Circle],
        ] as const
      ).map(([value, label, icon]) => (
        <RoomControl
          compact
          key={value}
          label={label}
          icon={icon}
          active={tool === value}
          disabled={disabled}
          reason={reason}
          onClick={() => onTool(value)}
        />
      ))}
      <RoomControl
        compact
        label="Undo"
        icon={Undo2}
        disabled={disabled}
        reason={reason}
        onClick={() => onCommand('undo')}
      />
      <RoomControl
        compact
        label="Clear"
        icon={Trash2}
        disabled={disabled}
        reason={reason}
        onClick={() => onCommand('clear')}
      />
    </nav>
  );
}
