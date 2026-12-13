import * as React from 'react';
import { CloudSun } from 'lucide-react'; // Lightweight, standard visual match

interface WeatherProps {
  readonly dateString?: string;
  readonly temperature?: string;
  readonly location?: string;
}

export function Weather({
  dateString = 'Monday, July 13, 2026',
  temperature = '24°C',
  location = 'Lagos, NG',
}: WeatherProps): React.JSX.Element {
  return (
    <div className="flex flex-col items-end text-right select-none space-y-1">
      <span className="text-xs font-medium text-muted-foreground/80 tracking-tight">
        {dateString}
      </span>

      <div className="flex items-center gap-2.5 pt-0.5">
        <div
          className="relative flex size-7 items-center justify-center text-sky-500"
          aria-hidden="true"
        >
          <CloudSun className="size-6 stroke-[1.75]" />
          <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-amber-500 animate-pulse opacity-40" />
        </div>

        <div className="flex flex-col text-left leading-none">
          <span className="text-sm font-bold tracking-tight text-foreground">{temperature}</span>
          <span className="text-[10px] font-medium text-muted-foreground/70 tracking-wide mt-0.5">
            {location}
          </span>
        </div>
      </div>
    </div>
  );
}
