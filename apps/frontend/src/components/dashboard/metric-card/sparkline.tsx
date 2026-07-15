// @/components/ui/sparkline.tsx
import * as React from 'react';

interface SparklineProps extends React.SVGAttributes<SVGSVGElement> {
  readonly data: number[];
  readonly strokeColor?: string;
  readonly fillColor?: string;
  readonly strokeWidth?: number;
}

export function Sparkline({
  data,
  strokeColor = 'rgb(59, 130, 246)', // Tailwind blue-500
  fillColor = 'rgba(59, 130, 246, 0.1)',
  strokeWidth = 2,
  ...props
}: SparklineProps): React.JSX.Element | null {
  console.log('DATA: ', { data });
  if (!data || data.length < 2) return null;

  const width = 100;
  const height = 20;

  // Find min and max to normalize data coordinates to fit the container height
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;

  // Map numbers to X, Y SVG coordinates
  const points = data.map((val, index) => {
    const x = (index / (data.length - 1)) * width;
    // Invert Y because SVG coordinates start from top-left (0,0)
    const y = height - ((val - min) / range) * (height - strokeWidth * 2) - strokeWidth;
    return { x, y };
  });

  // Create a smooth line using cubic bezier curves (or simple straight lines)
  const linePath = points.reduce((path, pt, i) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;

    // Smooth curves calculations
    const prev = points[i - 1];
    const cpX1 = prev.x + (pt.x - prev.x) / 2;
    const cpY1 = prev.y;
    const cpX2 = prev.x + (pt.x - prev.x) / 2;
    const cpY2 = pt.y;

    return `${path} C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${pt.x} ${pt.y}`;
  }, '');

  // Close the path to the bottom-left/right to apply the gradient background fill
  const fillPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  // Unique ID for the linear gradient tag
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const gradientId = React.useId();

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="overflow-visible" {...props}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity={0.25} />
          <stop offset="100%" stopColor={strokeColor} stopOpacity={0.0} />
        </linearGradient>
      </defs>

      {/* Dynamic Area Fill Under Curve */}
      <path d={fillPath} fill={`url(#${gradientId})`} />

      {/* Main Smooth Line */}
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
