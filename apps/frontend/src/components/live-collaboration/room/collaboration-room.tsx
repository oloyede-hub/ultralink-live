import type { ReactNode } from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { CollaborationDrawer, type DrawerTab } from './collaboration-drawer';

export function CollaborationRoom({
  operator,
  stage,
  toolbar,
  panel,
  tab,
  onTab,
}: {
  operator: boolean;
  stage: ReactNode;
  toolbar: ReactNode;
  panel: ReactNode;
  tab: DrawerTab | null;
  onTab: (tab: DrawerTab | null) => void;
}) {
  return (
    <TooltipProvider delayDuration={300}>
      <div
        data-workspace-role={operator ? 'operator' : 'expert'}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="flex min-h-0 flex-1 gap-3 p-2 sm:p-3">
          {stage}
          <CollaborationDrawer tab={tab} onTab={onTab}>
            {panel}
          </CollaborationDrawer>
        </div>
        {toolbar}
      </div>
    </TooltipProvider>
  );
}
