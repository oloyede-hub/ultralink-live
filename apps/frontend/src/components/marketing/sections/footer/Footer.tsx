import Link from 'next/link';
import { navigation } from '@/data/navigation';
export function Footer() {
  return (
    <footer id="resources" className="scroll-mt-24 border-t bg-background">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold">UltraLink Live</h2>
          <p className="mt-4 max-w-sm leading-7 text-muted-foreground">
            Connecting ultrasound operators and remote imaging experts through live guidance,
            communication and coordinated clinical workflows.
          </p>
          <nav aria-label="Footer navigation" className="mt-6 flex flex-wrap gap-4 text-sm">
            {navigation
              .filter((item) => item.href !== '#resources')
              .map((item) => (
                <Link key={item.href} href={item.href} className="text-primary hover:underline">
                  {item.title}
                </Link>
              ))}
            <Link href="/login" className="text-primary hover:underline">
              Sign In
            </Link>
          </nav>
        </div>
        <div>
          <h2 className="text-lg font-semibold">Resources &amp; common questions</h2>
          <details className="mt-4 border-b py-4">
            <summary className="cursor-pointer font-medium">Who is UltraLink Live for?</summary>
            <p className="mt-3 leading-7 text-muted-foreground">
              Clinics and diagnostic centres, ultrasound operators and imaging experts who need to
              collaborate during ultrasound examinations.
            </p>
          </details>
          <details className="border-b py-4">
            <summary className="cursor-pointer font-medium">
              How does live collaboration work?
            </summary>
            <p className="mt-3 leading-7 text-muted-foreground">
              Operators share ultrasound imaging while experts provide guidance through voice, video
              and interactive annotations. Consultations are organised through clinical cases and
              role-based workspaces.
            </p>
          </details>
          <details className="border-b py-4">
            <summary className="cursor-pointer font-medium">
              Is the hero image a live session?
            </summary>
            <p className="mt-3 leading-7 text-muted-foreground">
              The image is generated marketing material illustrating the platform. It does not show
              a real clinical session or patient record.
            </p>
          </details>
        </div>
      </div>
      <div className="border-t py-6 text-center text-sm text-muted-foreground">
        ? {new Date().getFullYear()} UltraLink. All rights reserved.
      </div>
    </footer>
  );
}
