'use client';

import { Building2, ArrowRightLeft } from 'lucide-react';

import { WorkspaceChoiceCard } from '../cards/WorkspaceChoiceCard';

interface WorkspaceSelectionProps {
  onCreate: () => void;
  onJoin: () => void;
}

export function WorkspaceSelection({ onCreate, onJoin }: WorkspaceSelectionProps) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24">
      <div className="mx-auto mb-16 max-w-3xl text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-primary">Workspace</p>

        <h2 className="mt-4 text-4xl font-bold tracking-tight">
          Choose how you want to get started
        </h2>

        <p className="mt-5 text-lg leading-8 text-muted-foreground">
          Every clinician collaborates inside a secure workspace. Create one for your organization
          or join an existing team using an invitation.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <WorkspaceChoiceCard
          title="Create Workspace"
          description="Start a secure collaboration workspace for your hospital, clinic, diagnostic centre or independent practice."
          icon={<Building2 className="size-7" />}
          buttonText="Create Workspace"
          onClick={onCreate}
          featured
          features={[
            'Become Workspace Admin',
            'Invite specialists',
            'Manage clinical cases',
            'Start live ultrasound sessions',
          ]}
        />

        <WorkspaceChoiceCard
          title="Join Workspace"
          description="Already invited by your organization? Join using an invitation link or secure invitation code."
          icon={<ArrowRightLeft className="size-7" />}
          buttonText="Join Workspace"
          onClick={onJoin}
          features={[
            'Accept invitation',
            'Access assigned cases',
            'Collaborate live',
            'Chat with specialists',
          ]}
        />
      </div>
    </section>
  );
}
