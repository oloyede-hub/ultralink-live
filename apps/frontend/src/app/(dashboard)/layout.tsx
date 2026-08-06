import { AppShell } from '@/components/layouts/app-shell';
import { AppInitializer } from '@/providers/AppInitializer';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppInitializer>
      <AppShell>{children}</AppShell>
    </AppInitializer>
  );
}
