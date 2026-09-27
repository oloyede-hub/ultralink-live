import { createPortal } from 'react-dom';
import { useEffect, useState, type ReactNode } from 'react';
import { ClipboardList, MessageSquare, Users, Camera, X } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';

export type DrawerTab = 'case' | 'chat' | 'participants' | 'captures';
export const drawerTabs = [
  { id: 'case', label: 'Case', icon: ClipboardList },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'participants', label: 'Participants', icon: Users },
  { id: 'captures', label: 'Captures', icon: Camera },
] as const;

export function CollaborationDrawer({
  tab,
  onTab,
  children,
}: {
  tab: DrawerTab | null;
  onTab: (tab: DrawerTab | null) => void;
  children: ReactNode;
}) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [desktop, setDesktop] = useState(true);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1280px)');
    const update = () => setDesktop(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const content = (
    <>
      <div className="flex shrink-0 items-center border-b border-border">
        <nav aria-label="Collaboration panels" className="flex min-w-0 flex-1">
          {drawerTabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => onTab(tab === id ? null : id)}
              className={
                'flex min-w-0 flex-1 flex-col items-center gap-2 border-b-2 px-1 py-4 text-[11px] focus-visible:outline-2 focus-visible:outline-primary ' +
                (tab === id
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground')
              }
            >
              <Icon className="size-5" />
              {label}
            </button>
          ))}
        </nav>
        <Button size="icon" variant="ghost" aria-label="Close panel" onClick={() => onTab(null)}>
          <X />
        </Button>
      </div>
      <div
        className="min-h-0 flex-1 overflow-y-auto no-scrollbar p-4"
        ref={(node) => {
          if (node && host) node.appendChild(host);
        }}
      />
    </>
  );
  const drawer = desktop ? (
    <aside
      aria-label="Collaboration details"
      hidden={!tab}
      className={
        tab
          ? 'flex w-[360px] shrink-0 flex-col overflow-hidden rounded-2xl border border-border bg-card 2xl:w-[390px]'
          : 'hidden'
      }
    >
      {content}
    </aside>
  ) : (
    <Sheet
      open={!!tab}
      onOpenChange={(open) => {
        if (!open) onTab(null);
      }}
    >
      <SheetContent
        showCloseButton={false}
        className="dark collaboration-surface gap-0 data-[side=right]:w-full sm:data-[side=right]:max-w-[390px] data-[state=closed]:hidden"
        aria-describedby="collaboration-panel-description"
      >
        <SheetTitle className="sr-only">Collaboration details</SheetTitle>
        <SheetDescription id="collaboration-panel-description" className="sr-only">
          Case, chat, participants and captures.
        </SheetDescription>
        {content}
      </SheetContent>
    </Sheet>
  );
  return (
    <>
      {/* One persistent portal preserves drafts when the drawer closes or changes breakpoint. */}
      <div hidden>
        <div ref={setHost} />
      </div>
      {host && createPortal(children, host)}
      {drawer}
    </>
  );
}
