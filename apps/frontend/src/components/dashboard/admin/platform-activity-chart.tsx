import { useState } from 'react';
import { QuietState, focusClass } from '../dashboard-section';
import type { ActivityDay } from './admin.types';
export function PlatformActivityChart({ items }: { items: ActivityDay[] }) {
  const [series, setSeries] = useState<'cases' | 'collaborations' | 'workspaces' | 'users'>(
    'cases',
  );
  const max = Math.max(1, ...items.map((d) => d[series]));
  const point = (d: ActivityDay, i: number) =>
    `${45 + (i * 600) / Math.max(1, items.length - 1)},${195 - (d[series] / max) * 155}`;
  const points = items.map(point).join(' ');
  return (
    <>
      <div aria-label="Activity series" className="mb-3 flex flex-wrap gap-2">
        {(['cases', 'collaborations', 'workspaces', 'users'] as const).map((key) => (
          <button
            key={key}
            aria-pressed={key === series}
            onClick={() => setSeries(key)}
            className={`rounded-lg px-3 py-2 text-xs capitalize ${focusClass} ${key === series ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}
          >
            {key}
          </button>
        ))}
      </div>
      {!items.length ? (
        <QuietState>No platform activity available.</QuietState>
      ) : (
        <>
          <svg
            viewBox="0 0 680 230"
            role="img"
            aria-label={`${series} created each day, UTC`}
            className="h-auto w-full overflow-visible"
          >
            <defs>
              <linearGradient id="platform-activity-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.2" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {[0, 0.5, 1].map((f) => (
              <g key={f}>
                <line
                  x1="45"
                  x2="645"
                  y1={195 - f * 155}
                  y2={195 - f * 155}
                  className="stroke-border"
                />
                <text
                  x="34"
                  y={199 - f * 155}
                  textAnchor="end"
                  className="fill-muted-foreground text-[11px]"
                >
                  {Math.round(max * f)}
                </text>
              </g>
            ))}
            <polygon
              points={`45,195 ${points} 645,195`}
              fill="url(#platform-activity-fill)"
              className="text-primary"
            />
            <polyline
              points={points}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="text-primary"
            />
            {items.map((d, i) => (
              <circle
                key={d.date}
                cx={45 + (i * 600) / Math.max(1, items.length - 1)}
                cy={195 - (d[series] / max) * 155}
                r="3"
                className="fill-primary"
                tabIndex={0}
              >
                <title>
                  {d.date}: {d[series]} {series}
                </title>
              </circle>
            ))}
            <text x="45" y="219" className="fill-muted-foreground text-[11px]">
              {items[0].date}
            </text>
            <text x="645" y="219" textAnchor="end" className="fill-muted-foreground text-[11px]">
              {items[items.length - 1].date}
            </text>
          </svg>
          <p className="mt-2 text-xs text-muted-foreground">
            Daily creation counts in UTC. Collaborations count live-session records, not scheduled
            requests.
          </p>
          <details className="mt-3 text-xs">
            <summary className={`cursor-pointer rounded text-primary ${focusClass}`}>
              View daily values
            </summary>
            <div className="mt-2 max-h-48 overflow-auto">
              <table className="w-full text-left">
                <thead>
                  <tr>
                    <th className="py-2">Date (UTC)</th>
                    <th className="capitalize">{series}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((d) => (
                    <tr key={d.date}>
                      <td className="py-1">{d.date}</td>
                      <td>{d[series]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </>
  );
}
