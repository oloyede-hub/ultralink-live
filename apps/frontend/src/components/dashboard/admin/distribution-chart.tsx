import { QuietState } from '../dashboard-section';
import type { Distribution } from './admin.types';
const colors = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
];
const labels: Record<string, string> = {
  ULTRASOUND: 'Ultrasound',
  XRAY: 'X-ray',
  MRI: 'MRI',
  CT: 'CT',
  OTHER: 'Other',
  EXPERT: 'Experts',
  OPERATOR: 'Operators',
  MANAGER: 'Managers',
  OWNER: 'Owners',
};
export function DistributionChart({
  items,
  unit,
  empty,
}: {
  items: Distribution[];
  unit: string;
  empty: string;
}) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  if (!total) return <QuietState>{empty}</QuietState>;
  const segments = items.map((item, i) => {
    const start = (items.slice(0, i).reduce((sum, entry) => sum + entry.count, 0) / total) * 100;
    const offset = start + (item.count / total) * 100;
    return `${colors[i % colors.length]} ${start}% ${offset}%`;
  });
  return (
    <div className="flex flex-wrap items-center justify-center gap-5">
      <div
        aria-hidden
        className="relative flex size-36 shrink-0 items-center justify-center rounded-full"
        style={{ background: `conic-gradient(${segments.join(',')})` }}
      >
        <div className="flex size-28 flex-col items-center justify-center rounded-full bg-card">
          <span className="text-2xl font-semibold">{total.toLocaleString()}</span>
          <span className="text-xs text-muted-foreground">{unit}</span>
        </div>
      </div>
      <ul className="min-w-40 flex-1 space-y-3">
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-2 text-xs">
            <span
              aria-hidden
              className="size-2 rounded-full"
              style={{ background: colors[i % colors.length] }}
            />
            <span className="flex-1">{labels[item.label] || item.label}</span>
            <span className="font-semibold tabular-nums">{item.count.toLocaleString()}</span>
            <span className="w-12 text-right text-muted-foreground">
              {((item.count / total) * 100).toFixed(1)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
