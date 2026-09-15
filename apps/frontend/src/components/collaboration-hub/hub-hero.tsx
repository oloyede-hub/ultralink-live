import { HeartHandshake, ShieldCheck, Video, Activity } from 'lucide-react';
import { Card } from '@/components/shared/Card/card';
export function HubHero() {
  return (
    <Card className="relative isolate overflow-hidden border-slate-800 bg-slate-950 p-6 text-white sm:p-8">
      <div className="relative z-10 max-w-xl lg:max-w-[62%]">
        <p className="mb-3 flex items-center gap-2 text-[10px] font-semibold tracking-wider text-emerald-300">
          <span className="size-2 rounded-full bg-emerald-400 ring-4 ring-emerald-400/15" />{' '}
          REAL-TIME EXPERT SUPPORT
        </p>
        <h2 className="font-heading text-2xl font-semibold tracking-tight">
          Expert guidance, wherever you are
        </h2>
        <p className="mt-3 max-w-md text-sm leading-6 text-slate-300">
          Share your ultrasound in real time, get expert input, and collaborate on patient care
          together.
        </p>
        <div className="mt-6 grid gap-4 text-xs sm:grid-cols-3">
          {[
            { icon: Video, text: 'Live ultrasound streaming' },
            { icon: ShieldCheck, text: 'Secure, reliable connection' },
            { icon: HeartHandshake, text: 'Built for clinical collaboration' },
          ].map(({ icon: Icon, text }) => (
            <div key={text} className="flex items-center gap-3">
              <span className="rounded-full bg-blue-300/15 p-2.5">
                <Icon className="size-4 text-blue-200" />
              </span>
              <span className="max-w-28 leading-5">{text}</span>
            </div>
          ))}
        </div>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 hidden w-[35%] items-center justify-center bg-gradient-to-l from-blue-900/35 to-transparent lg:flex"
      >
        <div className="w-4/5 rotate-[-5deg] rounded-2xl border border-blue-300/20 bg-slate-900/80 p-4 shadow-2xl">
          <div className="mb-3 flex items-center justify-between text-blue-300">
            <Activity className="size-5" />
            <Video className="size-5" />
          </div>
          <svg viewBox="0 0 260 115" className="w-full text-blue-300" fill="none">
            <path
              d="M0 58H42L52 45L64 72L79 22L93 96L112 43L125 58H157L174 34L190 74L207 58H260"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path d="M0 88H260M0 28H260" stroke="currentColor" opacity=".12" />
          </svg>
          <div className="mt-2 flex gap-2">
            <span className="h-2 w-2/3 rounded bg-blue-200/15" />
            <span className="h-2 flex-1 rounded bg-emerald-300/30" />
          </div>
        </div>
      </div>
    </Card>
  );
}
