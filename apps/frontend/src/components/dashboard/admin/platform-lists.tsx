import Link from 'next/link';
import { Building2, Activity } from 'lucide-react';
import { QuietState, focusClass } from '../dashboard-section';
import {
  utcDate,
  utcTime,
  auditLabel,
  type WorkspaceSummary,
  type ActivityEvent,
} from './admin.types';
export function WorkspaceList({ items }: { items: WorkspaceSummary[] }) {
  if (!items.length) return <QuietState>No workspaces have been created yet.</QuietState>;
  return (
    <>
      <div className="hidden lg:block">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              {['Workspace', 'Members', 'Cases', 'Live', 'Created'].map((h) => (
                <th key={h} className="p-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((w) => (
              <tr key={w.id} className="border-b border-border last:border-0">
                <td className="max-w-56 p-2">
                  <Link
                    href={`/admin/workspaces/${w.id}`}
                    className={`font-semibold hover:text-primary ${focusClass}`}
                  >
                    {w.name}
                  </Link>
                </td>
                <td className="p-2">{w.members}</td>
                <td className="p-2">{w.cases}</td>
                <td className="p-2">{w.activeSessions}</td>
                <td className="p-2 text-muted-foreground">{utcDate(w.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 lg:hidden">
        {items.map((w) => (
          <li key={w.id}>
            <Link
              href={`/admin/workspaces/${w.id}`}
              className={`block rounded-xl border border-primary/10 p-3 ${focusClass}`}
            >
              <p className="text-sm font-semibold">{w.name}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                {w.members} members / {w.cases} cases / {w.activeSessions} live
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Created {utcDate(w.createdAt)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
export function PlatformActivityFeed({ items }: { items: ActivityEvent[] }) {
  if (!items.length) return <QuietState>No recent platform activity.</QuietState>;
  return (
    <ul className="divide-y divide-border">
      {items.map((item) => (
        <li key={item.id} className="flex gap-3 py-3 first:pt-0">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/5 text-primary">
            <Activity aria-hidden className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold">{auditLabel(item.action)}</p>
            {item.actor && <p className="mt-1 text-xs text-muted-foreground">{item.actor}</p>}
            <time dateTime={item.createdAt} className="mt-1 block text-xs text-muted-foreground">
              {utcTime(item.createdAt)} UTC
            </time>
          </div>
        </li>
      ))}
    </ul>
  );
}
export function TopWorkspaces({ items }: { items: { id: string; name: string; count: number }[] }) {
  if (!items.length) return <QuietState>No workspace activity available.</QuietState>;
  const max = Math.max(...items.map((w) => w.count), 1);
  return (
    <>
      <p className="mb-3 text-xs text-muted-foreground">
        Case creation volume in the selected period.
      </p>
      <ol className="space-y-4">
        {items.map((w, i) => (
          <li key={w.id}>
            <Link
              href={`/admin/workspaces/${w.id}`}
              className={`flex items-center gap-2 rounded text-xs ${focusClass}`}
            >
              <Building2 className="size-4 shrink-0 text-primary" aria-hidden />
              <span className="min-w-0 flex-1">
                {i + 1}. {w.name}
              </span>
              <span className="shrink-0 font-semibold">{w.count} cases</span>
            </Link>
            <div aria-hidden className="mt-2 h-1.5 rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${(w.count / max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
