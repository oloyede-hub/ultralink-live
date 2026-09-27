import type { ReactNode } from 'react';
import {
  MousePointer2,
  Pencil,
  Ruler,
  Snowflake,
  Play,
  Camera,
  Ellipsis,
  PhoneOff,
} from 'lucide-react';
import type { Tool } from '@/features/live-collaboration/types/annotation.types';
import { ClinicalToolsMenu } from './clinical-tools-menu';
import { RoomControl } from './room-control';
import { drawerTabs, type DrawerTab } from './collaboration-drawer';

export function CollaborationToolbar({
  controls,
  onMore,
  onLeave,
  expert,
  canCapture,
  tool,
  onTool,
  frozen,
  onFreeze,
  onCapture,
  disabled,
  reason,
  tab,
  onTab,
  onCommand,
}: {
  controls: ReactNode;
  onMore?: () => void;
  onLeave: () => void;
  expert: boolean;
  canCapture: boolean;
  tool: Tool;
  onTool: (tool: Tool) => void;
  frozen: boolean;
  onFreeze: () => void;
  onCapture: () => void;
  disabled: boolean;
  reason?: string;
  tab: DrawerTab | null;
  onTab: (tab: DrawerTab | null) => void;
  onCommand: (command: string) => void;
}) {
  return (
    <footer
      aria-label="Collaboration controls"
      className="room-toolbar shrink-0 border-t border-border bg-card"
    >
      <div className="room-toolbar-media">{controls}</div>
      <div className="room-toolbar-clinical">
        {expert && (
          <>
            {(
              [
                ['pointer', 'Pointer', MousePointer2],
                ['draw', 'Annotate', Pencil],
                ['measure', 'Measure', Ruler],
              ] as const
            ).map(([value, label, icon]) => (
              <RoomControl
                key={value}
                label={label}
                icon={icon}
                active={tool === value}
                disabled={disabled}
                reason={reason}
                onClick={() => onTool(value)}
              />
            ))}
            <div className="lg:hidden">
              <ClinicalToolsMenu
                tool={tool}
                onTool={onTool}
                disabled={disabled}
                reason={reason}
                onCommand={onCommand}
              />
            </div>
          </>
        )}
        {canCapture && (
          <>
            <RoomControl
              label={frozen ? 'Resume live' : 'Freeze'}
              displayLabel={frozen ? 'Resume' : undefined}
              icon={frozen ? Play : Snowflake}
              active={frozen}
              disabled={!frozen && disabled}
              reason={reason}
              onClick={onFreeze}
            />
            <RoomControl
              label="Capture"
              icon={Camera}
              disabled={!frozen && disabled}
              reason={reason}
              onClick={onCapture}
            />
          </>
        )}
      </div>
      <nav className="room-toolbar-panels" aria-label="Open collaboration panel">
        {drawerTabs.map(({ id, label, icon }) => (
          <RoomControl
            key={id}
            label={label}
            displayLabel={id === 'participants' ? 'People' : undefined}
            icon={icon}
            active={tab === id}
            onClick={() => onTab(tab === id ? null : id)}
          />
        ))}
        <RoomControl
          label="More"
          icon={Ellipsis}
          disabled={!onMore}
          reason="This session has ended."
          onClick={() => onMore?.()}
        />
        <RoomControl label="Leave" icon={PhoneOff} destructive onClick={onLeave} />
      </nav>
    </footer>
  );
}
