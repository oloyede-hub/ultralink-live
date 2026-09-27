import { Shapes, MoveUpRight, Square, Circle, Type, Undo2, Trash2 } from 'lucide-react';
import type { Tool } from '@/features/live-collaboration/types/annotation.types';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';

export function ClinicalToolsMenu({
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
  const active = ['arrow', 'rectangle', 'circle', 'text'].includes(tool);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className={
            'room-action h-auto min-w-0 flex-col rounded-xl ' + (active ? 'text-primary' : '')
          }
          aria-label="Additional annotation tools"
          title={disabled ? reason : 'Additional annotation tools'}
        >
          <span
            className={
              'room-action-icon grid place-items-center rounded-full border ' +
              (active ? 'border-primary bg-primary/10' : 'border-border bg-secondary/40')
            }
          >
            <Shapes />
          </span>
          <span className="room-action-label">Tools</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        className="dark collaboration-surface w-48 bg-card text-foreground"
      >
        {(
          [
            ['arrow', 'Arrow', MoveUpRight],
            ['rectangle', 'Rectangle', Square],
            ['circle', 'Circle', Circle],
            ['text', 'Text', Type],
          ] as const
        ).map(([value, label, Icon]) => (
          <DropdownMenuItem
            key={value}
            disabled={disabled}
            onSelect={() => onTool(value)}
            className={tool === value ? 'bg-primary/15 text-primary' : ''}
          >
            <Icon />
            {label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem disabled={disabled} onSelect={() => onCommand('undo')}>
          <Undo2 />
          Undo
        </DropdownMenuItem>
        <DropdownMenuItem disabled={disabled} onSelect={() => onCommand('clear')}>
          <Trash2 />
          Clear
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
