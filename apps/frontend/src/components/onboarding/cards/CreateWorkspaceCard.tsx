'use client';

import { ArrowRight, Building2, Hospital, ShieldCheck, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface CreateWorkspaceCardProps {
  onClick: () => void;
}

export function CreateWorkspaceCard({ onClick }: CreateWorkspaceCardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'group cursor-pointer rounded-3xl border bg-card p-8 transition-all duration-300',
        'hover:-translate-y-1 hover:border-primary hover:shadow-xl',
      )}
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Building2 className="size-8" />
      </div>

      <h2 className="mt-6 text-2xl font-semibold">Create Workspace</h2>

      <p className="mt-3 text-muted-foreground leading-7">
        Create a secure workspace for your hospital, clinic, diagnostic centre or independent
        imaging practice.
      </p>

      <div className="mt-8 space-y-5">
        <Feature icon={<Hospital className="size-5" />} title="Hospitals & Clinics" />

        <Feature icon={<Users className="size-5" />} title="Invite your team" />

        <Feature icon={<ShieldCheck className="size-5" />} title="Enterprise-grade security" />
      </div>

      <Button className="mt-10 w-full justify-between rounded-xl" size="lg">
        Create Workspace
        <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
      </Button>
    </div>
  );
}

function Feature({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-4">
      <div className="rounded-lg bg-primary/10 p-2 text-primary">{icon}</div>

      <span className="font-medium">{title}</span>
    </div>
  );
}
