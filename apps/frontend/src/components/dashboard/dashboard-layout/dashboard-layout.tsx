import { SectionHeader } from '@/components/shared/SectionHeader/section-header';
import * as React from 'react';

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
    <div className="space-y-8 border border-amber-300">
      <SectionHeader title={title} description={description} />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics}</section>

      <section>
        <SectionHeader title="Quick Actions" description="Frequently used tasks." />

        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{actions}</div>
      </section>

      <section className="grid gap-6 xl:grid-cols-12">{children}</section>
    </div>
  );
}

DashboardLayout.displayName = 'DashboardLayout';

export { DashboardLayout };
