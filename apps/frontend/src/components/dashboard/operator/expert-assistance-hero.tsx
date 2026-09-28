import Link from 'next/link';
import { ScanLine, Video, FilePlus2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
export function ExpertAssistanceHero({ onRequest }: { onRequest: () => void }) {
  return (
    <section
      aria-labelledby="operator-assistance"
      className="flex flex-col gap-5 rounded-xl border border-primary/20 bg-gradient-to-br from-primary/10 via-primary/5 to-background p-5 sm:flex-row sm:items-center sm:p-6"
    >
      <div
        aria-hidden
        className="relative flex h-28 w-32 shrink-0 items-center justify-center self-center rounded-2xl border border-primary/10 bg-background/70 text-primary"
      >
        <ScanLine className="size-16" strokeWidth={1.2} />
        <span className="absolute -bottom-2 -right-2 rounded-xl border border-primary/15 bg-background p-3">
          <Video className="size-6" />
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <h2 id="operator-assistance" className="text-lg font-semibold tracking-tight">
          Need expert assistance with an examination?
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Connect with an imaging expert for real-time ultrasound guidance, a second opinion or case
          review.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button onClick={onRequest}>
            <Video aria-hidden className="size-4" />
            Request Live Expert
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/create-case">
              <FilePlus2 aria-hidden className="size-4" />
              Create Clinical Case
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
