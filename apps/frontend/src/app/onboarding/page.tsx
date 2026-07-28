'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { CreateWorkspaceDialog } from '@/components/onboarding/dialog/CreateWorkspaceDialog';

export default function OnboardingPage() {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background px-6 py-16 text-foreground">
      <div className="mx-auto flex max-w-5xl flex-col gap-8 rounded-3xl border border-border/70 bg-card p-10 shadow-sm">
        <div className="space-y-3">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">
            Workspace setup
          </p>
          <h1 className="text-3xl font-semibold">Welcome! Let&apos;s get your workspace ready.</h1>
          <p className="text-muted-foreground">
            Create your first workspace or continue once you&apos;ve been invited to one.
          </p>
        </div>

        <div className="flex flex-wrap gap-4">
          <Button onClick={() => setCreateOpen(true)}>Create workspace</Button>
          <Button variant="outline" onClick={() => router.push('/dashboard')}>
            Continue to dashboard
          </Button>
        </div>
      </div>

      <CreateWorkspaceDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
