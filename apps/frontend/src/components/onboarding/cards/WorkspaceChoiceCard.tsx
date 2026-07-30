'use client';

import * as React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface WorkspaceChoiceCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  features: string[];
  buttonText: string;
  featured?: boolean;
  onClick: () => void;
}

export function WorkspaceChoiceCard({
  title,
  description,
  icon,
  features,
  buttonText,
  featured = false,
  onClick,
}: WorkspaceChoiceCardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative flex cursor-pointer flex-col overflow-hidden rounded-3xl border bg-card p-8 transition-all duration-300',
        'hover:-translate-y-1 hover:shadow-2xl',
        featured ? 'border-primary/30 shadow-lg' : 'border-border hover:border-primary/20',
      )}
    >
      {/* Background Glow */}

      <div
        className={cn(
          'absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100',
          featured &&
            'bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,.08),transparent_45%)]',
        )}
      />

      <div className="relative z-10 flex h-full flex-col">
        {/* Badge */}

        {featured && <Badge className="mb-6 w-fit rounded-full px-3 py-1">Recommended</Badge>}

        {/* Icon */}

        <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
          {icon}
        </div>

        {/* Title */}

        <h3 className="text-2xl font-semibold tracking-tight">{title}</h3>

        <p className="mt-4 text-base leading-7 text-muted-foreground">{description}</p>

        {/* Features */}

        <div className="mt-8 flex-1 space-y-4">
          {features.map((feature) => (
            <div key={feature} className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 size-5 text-primary" />

              <span className="text-sm leading-6 text-muted-foreground">{feature}</span>
            </div>
          ))}
        </div>

        {/* Footer */}

        <div className="mt-10 border-t pt-6">
          <Button size="lg" className="w-full rounded-xl">
            {buttonText}

            <ArrowRight className="ml-2 size-4 transition-transform group-hover:translate-x-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
