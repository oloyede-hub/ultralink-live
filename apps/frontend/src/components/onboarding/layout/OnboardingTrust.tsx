'use client';

import { Activity, Brain, Lock, ShieldCheck, Video } from 'lucide-react';

export function OnboardingTrust() {
  return (
    <section className="border-y bg-muted/30">
      <div className="mx-auto max-w-7xl px-6 py-14">
        <div className="mb-10 text-center">
          <h3 className="text-xl font-semibold">Built for modern clinical collaboration</h3>

          <p className="mt-2 text-muted-foreground">
            Everything inside UltraLink is designed for secure, real-time medical collaboration.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          <TrustItem icon={<Lock className="size-6" />} title="End-to-End Encryption" />

          <TrustItem icon={<ShieldCheck className="size-6" />} title="Audit Logging" />

          <TrustItem icon={<Brain className="size-6" />} title="AI-assisted Reporting" />

          <TrustItem icon={<Video className="size-6" />} title="Live Ultrasound" />

          <TrustItem icon={<Activity className="size-6" />} title="Real-time Collaboration" />
        </div>
      </div>
    </section>
  );
}

function TrustItem({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="rounded-2xl border bg-background p-6 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        {icon}
      </div>

      <h4 className="font-semibold">{title}</h4>
    </div>
  );
}
