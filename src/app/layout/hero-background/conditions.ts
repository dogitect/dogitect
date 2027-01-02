// Copyright 2027 Leon Xia. MIT License.
import { weatherAt } from './weather-reading';
export {
  seasons,
  seasonNow,
  images,
  portraitImage,
  type Season,
} from '../../../shared/seasons';

export interface Report {
  observed: string;
  windTime: string;
  rainTime: string;
  station: string;
  icon: number | null;
  rainMm: number | null;
  cloud: number | null;
  windKmh: number | null;
  gustKmh: number | null;
  stale: boolean;
}

function fields(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function measurement(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : null;
}

// Each feed has its own clock. A delayed response cannot extend a sample's
// lifetime. Display timestamps in Hong Kong time even on a visitor's device.
function observedAt(value: unknown, now: number, minutes: number): string {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value)
  ) {
    return '';
  }
  const stamp = Date.parse(value);
  const age = (now - stamp) / 60_000;
  return age >= -5 && age <= minutes
    ? new Date(stamp + 8 * 3600_000).toISOString().slice(0, 19) + '+08:00'
    : '';
}

export function readReport(value: unknown, now: number): Report | null {
  if (
    !fields(value) ||
    value['station'] !== "King's Park" ||
    typeof value['stale'] !== 'boolean'
  ) {
    return null;
  }
  const observed = observedAt(value['observed'], now, 95);
  const rainTime = observedAt(value['rainTime'], now, 60);
  const windTime = observedAt(value['windTime'], now, 40);
  const code = measurement(value['icon']);
  const icon = observed && weatherAt(code, false).code ? code : null;
  const cloud = measurement(value['cloud']);
  const rainMm = rainTime ? measurement(value['rainMm']) : null;
  const windKmh = windTime ? measurement(value['windKmh']) : null;
  const gustKmh = windTime ? measurement(value['gustKmh']) : null;
  if (
    icon === null &&
    rainMm === null &&
    windKmh === null &&
    gustKmh === null
  ) {
    return null;
  }
  return {
    station: value['station'],
    observed: icon !== null ? observed : '',
    rainTime: rainMm !== null ? rainTime : '',
    windTime: windKmh !== null || gustKmh !== null ? windTime : '',
    icon,
    cloud: icon !== null && cloud !== null && cloud <= 1 ? cloud : null,
    rainMm,
    windKmh,
    gustKmh,
    stale:
      value['stale'] ||
      icon === null ||
      rainMm === null ||
      windKmh === null ||
      gustKmh === null,
  };
}

/** Independent Worker instances can return partial or older observations.
 * Keep only newer, still-valid samples, without separating wind and gust.
 */
export function refreshReport(
  previous: Report | null,
  value: unknown,
  now: number
): Report | null {
  const next = readReport(value, now);
  const last = readReport(previous, now);
  if (!last) {
    return next;
  }
  if (!next) {
    return { ...last, stale: true };
  }
  // readReport normalises all times to the same HKT representation. A
  // missing measurement has an empty timestamp, which sorts before any date.
  if (last.observed > next.observed) {
    next.observed = last.observed;
    next.icon = last.icon;
    next.cloud = last.cloud;
    next.stale = true;
  }
  if (last.rainTime > next.rainTime) {
    next.rainTime = last.rainTime;
    next.rainMm = last.rainMm;
    next.stale = true;
  }
  if (last.windTime > next.windTime) {
    next.windTime = last.windTime;
    next.windKmh = last.windKmh;
    next.gustKmh = last.gustKmh;
    next.stale = true;
  }
  return next;
}

export interface Sky {
  cloud: number;
  wind: number;
  gust: number;
  rain: number;
  thunder?: number;
  cyclone?: number;
}

// HKO's icon is regional. Use the station's trailing one-hour amount to modulate
// intensity. A dry sky after a shower should not keep producing heavy rainfall.
export function toSky(report: Report | null): Sky {
  const icon = report?.icon ?? -1;
  const rainMm = report?.rainMm ?? 0;
  const rainCode: Record<number, number> = {
    53: 0.1,
    54: 0.19,
    62: 0.26,
    63: 0.52,
    64: 0.89,
    65: 0.73,
  };
  const rain = Math.min(
    1,
    (rainCode[icon] ?? 0) +
      Math.min(rainCode[icon] ? 0.4 : 0.22, Math.sqrt(rainMm) * 0.12)
  );
  const wind = Math.min(1, (report?.windKmh ?? 5) / 43);
  return {
    cloud: Math.max(report?.cloud ?? 0.27, Math.min(1, rain * 1.5)),
    wind,
    gust: Math.max(wind, Math.min(1, (report?.gustKmh ?? 8) / 53)),
    rain,
    thunder: icon === 65 ? 1 : 0,
    // Continue increasing branch and mist response after the ordinary wind
    // range saturates. This is a visual weight, never a warning classification.
    cyclone:
      Math.min(1, Math.max(0, ((report?.windKmh ?? 0) - 43) / 37)) * rain,
  };
}
