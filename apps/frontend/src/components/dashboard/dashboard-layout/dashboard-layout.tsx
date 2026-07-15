// @/components/shared/DashboardLayout.tsx
import * as React from 'react';
import { SectionHeader } from '@/components/shared/SectionHeader/section-header';
import { Weather } from '@/components/shared/weather/weather';

interface DashboardLayoutProps {
  readonly title: string;
  readonly description?: string;
  readonly metrics: React.ReactNode;
  readonly actions: React.ReactNode;
  readonly children: React.ReactNode;
}

function DashboardLayout({
  title,
  description,
  metrics,
  actions,
  children,
}: DashboardLayoutProps): React.JSX.Element {
  return (
    // Clean, natural top-to-bottom vertical flow
    <div className="space-y-10 pb-10">
      {/* Top Welcome Header - No Separator Line */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <SectionHeader title={title} description={description} className="md:gap-1.5" />
        <div className="shrink-0">
          <Weather />
        </div>
      </section>

      {/* Metrics Row */}
      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{metrics}</section>

      {/* Quick Actions Row - Clean and Unboxed */}
      <section>
        <SectionHeader title="Quick Actions" description="Frequently used tasks." />
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{actions}</div>
      </section>

      {/* Main Grid Content Area */}
      <section className="grid gap-6 xl:grid-cols-12 items-start">{children}</section>
    </div>
  );
}

DashboardLayout.displayName = 'DashboardLayout';

export { DashboardLayout };
