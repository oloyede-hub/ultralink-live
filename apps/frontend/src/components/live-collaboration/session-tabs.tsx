import type { ReactNode } from 'react';
import { Tabs } from 'radix-ui';
export function SessionTabs({
  tabs,
  initial,
}: {
  tabs: { id: string; label: string; content: ReactNode }[];
  initial: string;
}) {
  return (
    <Tabs.Root defaultValue={initial} className="min-w-0">
      <Tabs.List aria-label="Session tools" className="flex border-b border-border bg-card">
        {tabs.map((tab) => (
          <Tabs.Trigger
            key={tab.id}
            value={tab.id}
            className="min-w-0 flex-1 border-b-2 border-transparent px-2 py-4 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:border-primary data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
          >
            {tab.label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {tabs.map((tab) => (
        <Tabs.Content
          forceMount
          key={tab.id}
          value={tab.id}
          className="space-y-3 p-3 data-[state=inactive]:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {tab.content}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
