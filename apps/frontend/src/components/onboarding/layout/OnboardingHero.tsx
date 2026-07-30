'use client';

import { ArrowRight, Plus } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { OnboardingHeroIllustration } from './OnboardingHeroIllustration';

interface OnboardingHeroProps {
  onCreateWorkspace: () => void;
  onJoinWorkspace: () => void;
}

export function OnboardingHero({ onCreateWorkspace, onJoinWorkspace }: OnboardingHeroProps) {
  return (
    <section className="relative overflow-hidden">
      {/* Background Glow */}

      <div className="absolute inset-x-0 top-0 h-[500px] bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.12),transparent_40%),radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.08),transparent_35%)]" />

      <div className="relative mx-auto flex max-w-7xl flex-col items-center gap-20 px-6 py-24 lg:flex-row">
        {/* Left */}

        <div className="max-w-2xl flex-1">
          <Badge variant="secondary" className="rounded-full px-4 py-1 text-xs">
            Medical Imaging Collaboration
          </Badge>

          <h1 className="mt-8 text-5xl font-bold leading-tight tracking-tight lg:text-6xl">
            The workspace for
            <span className="block text-primary">real-time medical imaging.</span>
          </h1>

          <p className="mt-8 max-w-xl text-lg leading-8 text-muted-foreground">
            Create or join a secure workspace to collaborate on clinical cases, conduct live
            ultrasound examinations, chat with specialists, and produce AI-assisted reports.
          </p>

          <div className="mt-12 flex flex-wrap gap-4">
            <Button size="lg" className="h-12 rounded-xl px-6" onClick={onCreateWorkspace}>
              <Plus className="mr-2 size-4" />
              Create Workspace
            </Button>

            <Button
              size="lg"
              variant="outline"
              className="h-12 rounded-xl px-6"
              onClick={onJoinWorkspace}
            >
              Join Workspace
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </div>

          <div className="mt-12 flex flex-wrap gap-8">
            <Metric value="Live" label="Ultrasound Collaboration" />

            <Metric value="AI" label="Clinical Reporting" />

            <Metric value="Secure" label="Workspace" />
          </div>
        </div>

        {/* Right */}

        <div className="flex flex-1 justify-center">
          <OnboardingHeroIllustration />
        </div>
      </div>
    </section>
  );
}

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <h3 className="text-xl font-semibold">{value}</h3>

      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
