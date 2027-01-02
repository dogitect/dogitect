// Copyright 2027 Leon Xia. MIT License.

import almanac from './hko-2027.json';

// HKO's almanac reference point at mean sea level, with a fixed HKT offset.
// https://www.hko.gov.hk/en/gts/astronomy/astro_portal.html
const rad = Math.PI / 180;
const latitude = 22.302 * rad;
const longitude = 114.1743;
const offset = 8 * 60;

// Solve the hour angle at the event, refining declination and equation of
// time twice after the initial noon estimate. Civil twilight uses the centre
// at -6 degrees, sunrise and sunset include refraction and the solar radius.
// https://gml.noaa.gov/grad/solcalc/calcdetails.html
function event(date: string, altitude: number, direction: number): string {
  const midnight = Date.parse(date + 'T00:00:00+08:00');
  let minute = 720;
  for (let step = 0; step < 3; step++) {
    const days =
      (midnight + minute * 60000 - Date.UTC(2000, 0, 1, 12)) / 86400000;
    const mean = (280.46 + 0.9856474 * days) * rad;
    const anomaly = (357.528 + 0.9856003 * days) * rad;
    const ecliptic =
      mean + rad * (1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly));
    const tilt = (23.439 - 0.0000004 * days) * rad;
    const ascension = Math.atan2(
      Math.cos(tilt) * Math.sin(ecliptic),
      Math.cos(ecliptic)
    );
    const declination = Math.asin(Math.sin(tilt) * Math.sin(ecliptic));
    const equation =
      Math.atan2(Math.sin(mean - ascension), Math.cos(mean - ascension)) / rad;
    const arc =
      Math.acos(
        (Math.sin(altitude * rad) -
          Math.sin(latitude) * Math.sin(declination)) /
          (Math.cos(latitude) * Math.cos(declination))
      ) / rad;
    minute = 720 + offset - 4 * (longitude + equation - direction * arc);
  }
  return new Date(Math.round(minute) * 60000).toISOString().slice(11, 16);
}

// Annual rise and set for Hong Kong. Source: Hong Kong Observatory.
// https://data.weather.gov.hk/weatherAPI/opendata/opendata.php?dataType=SRS&year=2027&rformat=json
const calendar: Readonly<Partial<Record<string, readonly string[]>>> = almanac;
export function minutesOfDay(s: string): number {
  return Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
}

export function hongKongTime(now: number): Date {
  return new Date(now + offset * 60_000);
}

interface SolarDay {
  date: string;
  rise: string;
  set: string;
  dawn: number;
  dusk: number;
  official: boolean;
}

// One public calendar day is enough for both the Worker and the renderer.
let cached: SolarDay | undefined;
export function solarDay(date: string): SolarDay {
  if (cached?.date === date) {
    return cached;
  }
  const [rise, set] = calendar[date] ?? [
    event(date, -0.833, -1),
    event(date, -0.833, 1),
  ];
  cached = {
    date,
    rise,
    set,
    dawn: minutesOfDay(event(date, -6, -1)),
    dusk: minutesOfDay(event(date, -6, 1)),
    official: !!calendar[date],
  };
  return cached;
}
