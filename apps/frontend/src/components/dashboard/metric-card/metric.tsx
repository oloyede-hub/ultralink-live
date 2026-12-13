import * as React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '../../shared/Card';
import { LoadingSpinner } from '../../shared/LoadingSpinner/loading-spiner';
import { IconContainer } from '../../shared/IconContainer';
import { Sparkline } from './sparkline';

interface MetricCardProps extends React.HTMLAttributes<HTMLDivElement> {
  readonly title: string;
  readonly value: string | number;
  readonly icon: React.ReactNode;

  readonly subtitle?: string;

  readonly trend?: {
    readonly direction: 'up' | 'down' | 'neutral';
    readonly value: string;
  };
  readonly data?: number[];

  readonly loading?: boolean;
  readonly clickable?: boolean;
}

function MetricCard({
  title,
  value,
  data,
  subtitle,
  icon,
  trend,
  loading = false,
  clickable = false,
  className,
  ...props
}: MetricCardProps): React.JSX.Element {
  return (
    <Card
      variant={clickable ? 'interactive' : 'default'}
      className={cn('h-full', className)}
      {...props}
    >
      <CardHeader>
        <div className="space-y-1">
          <CardTitle className="text-sm text-muted-foreground">{title}</CardTitle>

          {loading ? (
            <LoadingSpinner size="sm" />
          ) : (
            <p className="text-3xl font-bold tracking-tight">{value}</p>
          )}
        </div>

        <IconContainer variant="medical">{icon}</IconContainer>
      </CardHeader>

      {(subtitle || trend || data?.length) && (
        <CardContent className="flex items-center flex-col justify-between pt-0">
          <div className="flex items-center justify-between pt-0 w-full">
            {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : <span />}

            {trend && (
              <div
                className={cn(
                  'flex items-center  gap-1 text-xs font-semibold',
                  trend.direction === 'up' && 'text-success',
                  trend.direction === 'down' && 'text-destructive',
                  trend.direction === 'neutral' && 'text-muted-foreground',
                )}
              >
                {trend.direction === 'up' && <ArrowUpRight className="size-4" />}
                {trend.direction === 'down' && <ArrowDownRight className="size-4" />}
                {trend.direction === 'neutral' && <Minus className="size-4" />}

                {trend.value}
              </div>
            )}
          </div>

          <div className="w-full h-10 mt-2">
            <Sparkline data={data ?? []} className="w-full h-full" />
          </div>
        </CardContent>
      )}
    </Card>
  );
}

MetricCard.displayName = 'MetricCard';

export { MetricCard };
