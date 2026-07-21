import * as React from 'react';
import { cn } from '@/lib/utils';

interface FeatureCardProps extends React.HTMLAttributes<HTMLDivElement> {
  readonly icon: React.ReactNode;
  readonly title: string;
  readonly description: string;
}

export function FeatureCard({
  icon,
  title,
  description,
  className,
  ...props
}: FeatureCardProps): React.JSX.Element {
  return (
    <article
      className={cn(
        'group rounded-3xl border bg-card p-8 transition-all duration-300',
        'hover:-translate-y-2',
        'hover:border-primary/40',
        'hover:shadow-2xl',
        className,
      )}
      {...props}
    >
      <div
        className="
        mb-6
        flex
        h-14
        w-14
        items-center
        justify-center
        rounded-2xl
        bg-primary/10
        text-primary
        transition-transform
        duration-300
        group-hover:scale-110
        "
      >
        {icon}
      </div>

      <h3 className="mb-3 text-xl font-semibold">{title}</h3>

      <p className="leading-7 text-muted-foreground">{description}</p>
    </article>
  );
}
