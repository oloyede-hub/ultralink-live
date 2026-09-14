'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';

const REFRESH_INTERVAL = 10 * 60 * 1000;
const LAGOS = { latitude: 6.5244, longitude: 3.3792, label: 'Lagos, NG' };

function getCondition(code: number, isDay: boolean) {
  if (code === 0) return { Icon: isDay ? Sun : Moon, label: 'Clear sky' };
  if (code === 1 || code === 2) return { Icon: isDay ? CloudSun : Moon, label: 'Partly cloudy' };
  if (code === 3) return { Icon: Cloud, label: 'Overcast' };
  if (code === 45 || code === 48) return { Icon: CloudFog, label: 'Fog' };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { Icon: CloudSnow, label: 'Snow' };
  if ([95, 96, 99].includes(code)) return { Icon: CloudLightning, label: 'Thunderstorm' };
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return { Icon: CloudRain, label: 'Rain' };
  }
  return { Icon: Cloud, label: 'Current weather' };
}

export function Weather(): React.JSX.Element {
  const [position, setPosition] = React.useState(LAGOS);
  const [now, setNow] = React.useState<Date | null>(null);

  React.useEffect(() => {
    let active = true;
    const updateDate = () => setNow(new Date());
    updateDate();
    const timer = window.setInterval(updateDate, 60_000);
    navigator.geolocation?.getCurrentPosition(
      ({ coords }) => {
        if (active) {
          setPosition({
            latitude: coords.latitude,
            longitude: coords.longitude,
            label: 'Current location',
          });
        }
      },
      () => {
        // Keep the explicitly labelled Lagos fallback when location is unavailable.
      },
      { timeout: 10_000, maximumAge: REFRESH_INTERVAL },
    );
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const weather = useQuery({
    queryKey: ['weather', position.latitude, position.longitude],
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({
        latitude: String(position.latitude),
        longitude: String(position.longitude),
        current: 'temperature_2m,weather_code,is_day',
        temperature_unit: 'celsius',
        timezone: 'auto',
      });
      const response = await fetch('https://api.open-meteo.com/v1/forecast?' + params, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
      });
      if (!response.ok) throw new Error('Weather request failed');
      const data = await response.json();
      if (
        !Number.isFinite(data.current?.temperature_2m) ||
        !Number.isInteger(data.current?.weather_code) ||
        ![0, 1].includes(data.current?.is_day) ||
        typeof data.timezone !== 'string'
      ) {
        throw new Error('Invalid weather response');
      }
      // Validate the API timezone before using it to format the date.
      new Intl.DateTimeFormat('en', { timeZone: data.timezone }).format();
      return {
        temperature: Math.round(data.current.temperature_2m as number),
        code: data.current.weather_code as number,
        isDay: data.current.is_day === 1,
        timezone: data.timezone as string,
      };
    },
    staleTime: REFRESH_INTERVAL,
    refetchInterval: REFRESH_INTERVAL,
    retry: 1,
  });

  const condition = weather.data
    ? getCondition(weather.data.code, weather.data.isDay)
    : { Icon: Cloud, label: 'Weather' };
  const { Icon } = condition;
  const date = now?.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: weather.data?.timezone,
  });

  return (
    <div className="flex flex-col items-end text-right select-none space-y-1">
      <span className="text-xs font-medium text-muted-foreground/80 tracking-tight">
        {date ?? '\u00a0'}
      </span>
      <div className="flex items-center gap-2.5 pt-0.5" role="status" aria-live="polite">
        <div
          className="relative flex size-7 items-center justify-center text-sky-500"
          aria-hidden="true"
        >
          <Icon className="size-6 stroke-[1.75]" />
        </div>
        <div className="flex flex-col text-left leading-none">
          <span
            className="text-sm font-bold tracking-tight text-foreground"
            title={condition.label}
          >
            {weather.data
              ? `${weather.data.temperature}\u00b0C`
              : weather.isError
                ? 'Weather unavailable'
                : 'Loading weather…'}
            {weather.data && <span className="sr-only">, {condition.label}</span>}
          </span>
          <span className="text-[10px] font-medium text-muted-foreground/70 tracking-wide mt-0.5">
            {position.label}
          </span>
        </div>
      </div>
      {weather.isError && (
        <button
          type="button"
          className="text-[10px] text-muted-foreground underline"
          onClick={() => void weather.refetch()}
          disabled={weather.isFetching}
        >
          {weather.isFetching
            ? 'Retrying…'
            : weather.data
              ? 'Update failed — retry'
              : 'Retry weather'}
        </button>
      )}
    </div>
  );
}
