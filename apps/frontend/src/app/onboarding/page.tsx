'use client';

import { useState } from 'react';

import { CreateWorkspaceDialog } from '@/components/onboarding/dialog/CreateWorkspaceDialog';
import { JoinWorkspaceDialog } from '@/components/onboarding/cards/JoinWorkspaceCard';

import { OnboardingHeader } from '@/components/onboarding/layout/OnboardingHeader';
import { OnboardingHero } from '@/components/onboarding/layout/OnboardingHero';
import { OnboardingTrust } from '@/components/onboarding/layout/OnboardingTrust';

import { WorkspaceSelection } from '@/components/onboarding/sections/WorkspaceSelection';

export default function OnboardingPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  return (
    <>
      <OnboardingHeader />

      <main>
        <OnboardingHero
          onCreateWorkspace={() => setCreateOpen(true)}
          onJoinWorkspace={() => setJoinOpen(true)}
        />

        <WorkspaceSelection onCreate={() => setCreateOpen(true)} onJoin={() => setJoinOpen(true)} />

        <OnboardingTrust />
      </main>

      <CreateWorkspaceDialog open={createOpen} onOpenChange={setCreateOpen} />

      <JoinWorkspaceDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </>
  );
}
