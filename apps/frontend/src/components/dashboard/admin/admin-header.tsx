import { useState } from 'react';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { AdminRange } from './admin.types';
export function AdminHeader({
  range,
  onRange,
}: {
  range: AdminRange;
  onRange: (range: AdminRange) => void;
}) {
  const { data: user } = useCurrentUser();
  const hour = new Date().getHours();
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ');
  const [custom, setCustom] = useState(false),
    [from, setFrom] = useState(''),
    [to, setTo] = useState('');
  const today = new Date().toISOString().slice(0, 10);
  return (
    <header className="space-y-4">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}
            {name ? `, ${name}` : ''} <span aria-hidden>&#128075;</span>
          </h1>
          <p className="mt-2 text-sm font-medium text-primary">
            Super Administrator <span aria-hidden>&bull;</span> UltraLink Live
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Platform overview, activity across all workspaces and key system insights.
          </p>
        </div>
        <label className="text-xs text-muted-foreground">
          Activity period
          <select
            aria-label="Activity period"
            className="mt-1 block rounded-lg border border-primary/15 bg-card px-3 py-2 text-sm text-foreground"
            value={custom ? 'custom' : range.range}
            onChange={(e) => {
              setCustom(e.target.value === 'custom');
              if (e.target.value !== 'custom') onRange({ range: e.target.value });
            }}
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="custom">Custom</option>
          </select>
        </label>
      </div>
      {custom && (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            onRange({ range: 'custom', from, to });
          }}
        >
          <label className="text-xs">
            From
            <Input
              type="date"
              aria-label="Range start"
              value={from}
              max={to || today}
              onChange={(e) => setFrom(e.target.value)}
              required
            />
          </label>
          <label className="text-xs">
            To
            <Input
              type="date"
              aria-label="Range end"
              value={to}
              min={from}
              max={today}
              onChange={(e) => setTo(e.target.value)}
              required
            />
          </label>
          <Button
            type="submit"
            disabled={
              !from ||
              !to ||
              from > to ||
              to > today ||
              (Date.parse(to) - Date.parse(from)) / 86400000 >= 366
            }
          >
            Apply range
          </Button>
          <span className="text-xs text-muted-foreground">Up to 366 days. Dates use UTC.</span>
        </form>
      )}
    </header>
  );
}
