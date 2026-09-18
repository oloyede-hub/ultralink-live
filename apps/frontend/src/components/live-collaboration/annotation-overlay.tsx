import { useId } from 'react';
import type { Annotation, Point } from '@/features/live-collaboration/types/annotation.types';
import { pixelDistance } from '@/features/live-collaboration/types/annotation.types';
export function AnnotationOverlay({
  items,
  pointer,
  width,
  height,
}: {
  items: Annotation[];
  pointer?: Point | null;
  width: number;
  height: number;
}) {
  const arrowId = useId().replaceAll(':', '');
  const scale = Math.max(width / 600, 1);
  return (
    <svg
      viewBox={'0 0 ' + width + ' ' + height}
      className="pointer-events-none absolute inset-0 size-full"
      aria-label="Clinical annotations"
    >
      <defs>
        <marker id={arrowId} markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0,0 L0,6 L7,3 z" fill="var(--destructive)" />
        </marker>
      </defs>
      {items.map((item) => {
        const a = item.points[0],
          b = item.points[item.points.length - 1];
        if (!a || !b) return null;
        const x = a.x * width,
          y = a.y * height,
          x2 = b.x * width,
          y2 = b.y * height;
        const shared = {
          stroke: item.type === 'arrow' ? 'var(--destructive)' : 'var(--success)',
          strokeWidth: 2 * scale,
          fill: 'none',
        };
        return (
          <g key={item.id}>
            {item.type === 'draw' && (
              <polyline
                points={item.points.map((p) => p.x * width + ',' + p.y * height).join(' ')}
                {...shared}
              />
            )}
            {item.type === 'rectangle' && (
              <rect
                x={Math.min(x, x2)}
                y={Math.min(y, y2)}
                width={Math.abs(x2 - x)}
                height={Math.abs(y2 - y)}
                {...shared}
              />
            )}
            {item.type === 'circle' && (
              <ellipse
                cx={(x + x2) / 2}
                cy={(y + y2) / 2}
                rx={Math.abs(x2 - x) / 2}
                ry={Math.abs(y2 - y) / 2}
                {...shared}
              />
            )}
            {(item.type === 'arrow' || item.type === 'measure') && (
              <line
                x1={x}
                y1={y}
                x2={x2}
                y2={y2}
                strokeDasharray={item.type === 'measure' ? String(4 * scale) : undefined}
                markerEnd={item.type === 'arrow' ? 'url(#' + arrowId + ')' : undefined}
                {...shared}
              />
            )}
            {(item.type === 'text' || item.type === 'measure') && (
              <text
                x={x}
                y={Math.max(20 * scale, y - 8 * scale)}
                fill="var(--success)"
                stroke="var(--live-background)"
                strokeWidth={3 * scale}
                paintOrder="stroke"
                fontSize={15 * scale}
              >
                {item.type === 'text'
                  ? item.text
                  : pixelDistance(item.points, width, height).toFixed(1) + ' px (uncalibrated)'}
              </text>
            )}
          </g>
        );
      })}
      {pointer && (
        <circle
          cx={pointer.x * width}
          cy={pointer.y * height}
          r={8 * scale}
          fill="var(--primary)"
          stroke="var(--primary-foreground)"
          strokeWidth={2 * scale}
        />
      )}
    </svg>
  );
}
