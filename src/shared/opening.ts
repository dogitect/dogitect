// Copyright 2027 Leon Xia. MIT License.
import { seasonNow } from './seasons';
import { hongKongTime, minutesOfDay, solarDay } from './solar-day';

// Select against the same Hong Kong solar day as the renderer. The stills
// sample -14, +14, +55 and +155 minutes inward from each horizon crossing.
export function openingPhase(sun: {
  rise: string;
  set: string;
  observedTime: string;
}): string {
  const rise = minutesOfDay(sun.rise);
  const set = minutesOfDay(sun.set);
  const t = minutesOfDay(sun.observedTime);
  const morning = t < (rise + set) / 2;
  const delta = morning ? t - rise : set - t;
  if (delta < -30) {
    return 'night';
  }
  if (delta < 0) {
    return morning ? 'first' : 'last';
  }
  if (delta < 35) {
    return morning ? 'dawn' : 'dusk';
  }
  if (delta < 105) {
    return morning ? 'early' : 'late';
  }
  if (delta < (set - rise) / 4 + 77.5) {
    return morning ? 'am' : 'pm';
  }
  return 'noon';
}

export function openingFrame(instant: number, portrait: boolean): string {
  const season = seasonNow(new Date(instant)).toLowerCase();
  const local = hongKongTime(instant).toISOString();
  const day = solarDay(local.slice(0, 10));
  const phase = openingPhase({ ...day, observedTime: local.slice(11, 16) });
  return `/opening/${season}-${phase}${portrait ? '-portrait' : ''}.webp`;
}
