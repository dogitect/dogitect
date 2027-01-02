// Copyright 2027 Leon Xia. MIT License.
import { solarPosition } from './solar';
import {
  minutesOfDay,
  hongKongTime,
  solarDay,
} from '../../../shared/solar-day';

export interface Light {
  readonly instant: number;
  solarEast: number;
  solarNorth: number;
  solarUp: number;
  solarProgress: number;
  daylight: number;
  warmth: number;
  morning: number;
  elevation: number;
}
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export interface Sunlight {
  light: Light;
  azimuth: number;
  altitude: number;
  sunriseAzimuth: number;
  sunsetAzimuth: number;
  rise: string;
  set: string;
  date: string;
  official: boolean;
  isNight: boolean;
  observedTime: string;
}
// Angles are fixed for the selected solar day. Avoid recalculating them on every tick.
interface Bearings {
  date: string;
  sunriseAzimuth: number;
  sunsetAzimuth: number;
}
let cachedBearings: Bearings | undefined;
function bearings(date: string, rise: string, set: string): Bearings {
  if (cachedBearings?.date === date) {
    return cachedBearings;
  }
  cachedBearings = {
    date,
    sunriseAzimuth: solarPosition(Date.parse(date + 'T' + rise + ':00+08:00'))
      .azimuth,
    sunsetAzimuth: solarPosition(Date.parse(date + 'T' + set + ':00+08:00'))
      .azimuth,
  };
  return cachedBearings;
}

export function sunlight(now: number = Date.now()): Sunlight {
  const local = hongKongTime(now);
  const date = local.toISOString().slice(0, 10);
  const { rise, set, dawn, dusk, official } = solarDay(date);
  const { sunriseAzimuth, sunsetAzimuth } = bearings(date, rise, set);
  const r = minutesOfDay(rise),
    s = minutesOfDay(set);
  const { azimuth, altitude, solarEast, solarNorth, solarUp } =
    solarPosition(now);
  const time =
    local.getUTCHours() * 60 +
    local.getUTCMinutes() +
    local.getUTCSeconds() / 60;
  const morning = time < (r + s) / 2;
  const tillHorizon = morning ? time - r : s - time;
  const civil = morning ? r - dawn : dusk - s;
  const light: Light = {
    instant: now,
    solarEast,
    solarNorth,
    solarUp,
    solarProgress: Math.min(1, Math.max(0, (time - r) / (s - r))),
    daylight: smooth(-civil - 25, 56, tillHorizon),
    warmth:
      smooth(-civil - 18, 0, tillHorizon) * (1 - smooth(6, 95, tillHorizon)),
    morning: morning ? 1 : 0,
    elevation: Math.min(1, Math.max(-1, tillHorizon / 52)),
  };
  return {
    light,
    azimuth,
    altitude,
    sunriseAzimuth,
    sunsetAzimuth,
    rise,
    set,
    date,
    official,
    isNight: time < r || time >= s,
    observedTime: local.toISOString().slice(11, 16),
  };
}
