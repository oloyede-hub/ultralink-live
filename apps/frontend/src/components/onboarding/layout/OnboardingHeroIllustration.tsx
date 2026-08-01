'use client';

import { Brain, Circle, FileText, MessageSquare, Mic, MoreHorizontal, Video } from 'lucide-react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

export function OnboardingHeroIllustration() {
  return (
    <div className="relative w-full max-w-[620px]">
      {/* Background Glow */}

      <div className="absolute inset-0 -z-10 rounded-[40px] bg-primary/10 blur-3xl" />

      <div className="overflow-hidden rounded-[32px] border bg-card shadow-2xl">
        {/* Window Header */}

        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Live Session</p>

            <h3 className="mt-1 font-semibold">Emergency Abdominal Ultrasound</h3>
          </div>

          <Badge className="rounded-full bg-emerald-500 hover:bg-emerald-500">
            <Circle className="mr-2 size-2 fill-current" />
            LIVE
          </Badge>
        </div>

        {/* Video */}

        <div className="relative aspect-video border-b bg-gradient-to-br from-slate-100 via-background to-slate-50">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="rounded-full bg-primary/10 p-8">
              <Video className="size-12 text-primary" />
            </div>
          </div>

          {/* Floating Controls */}

          <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-3 rounded-full border bg-background/95 px-5 py-3 shadow-lg backdrop-blur">
            <Mic className="size-5" />

            <Video className="size-5 text-primary" />

            <MessageSquare className="size-5" />

            <MoreHorizontal className="size-5" />
          </div>
        </div>

        {/* Bottom */}

        <div className="grid grid-cols-[1.4fr_1fr]">
          {/* Left */}

          <div className="border-r p-6">
            <div className="mb-6 flex items-center justify-between">
              <h4 className="font-semibold">Participants</h4>

              <Badge variant="secondary">3 Online</Badge>
            </div>

            <Participant initials="DM" name="Dr Musa" role="Radiologist" />

            <Participant initials="DS" name="Dr Sarah" role="Sonologist" />

            <Participant initials="RA" name="Radiographer" role="Operator" />
          </div>

          {/* Right */}

          <div className="space-y-4 p-6">
            <MiniCard
              icon={<Brain className="size-5" />}
              title="AI Findings"
              subtitle="Generating draft report..."
            />

            <MiniCard
              icon={<MessageSquare className="size-5" />}
              title="Case Discussion"
              subtitle="2 unread comments"
            />

            <MiniCard
              icon={<FileText className="size-5" />}
              title="Clinical Report"
              subtitle="Draft in progress"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function Participant({ initials, name, role }: { initials: string; name: string; role: string }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <Avatar>
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>

        <div>
          <p className="font-medium">{name}</p>

          <p className="text-sm text-muted-foreground">{role}</p>
        </div>
      </div>

      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
    </div>
  );
}

function MiniCard({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="rounded-2xl border bg-background p-4">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
        {icon}
      </div>

      <p className="font-medium">{title}</p>

      <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
    </div>
  );
}
