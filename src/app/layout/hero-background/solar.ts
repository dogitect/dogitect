// Copyright 2027 Leon Xia. MIT License.
import { meridian, peak } from './stars';

const rad = Math.PI / 180;
const epoch = Date.UTC(2000, 0, 1, 12);
const sinLat = Math.sin(peak.lat * rad);
const cosLat = Math.cos(peak.lat * rad);
const observerRadiusAU = (6371000 + peak.metres) / 149597870700;

interface SolarPosition {
  solarEast: number;
  solarNorth: number;
  solarUp: number;
  azimuth: number;
  altitude: number;
}

/** Geometric direction to the solar centre at the summit. UTC approximates UT1.
 * Angles in degrees, clockwise from true north and above the local horizon.
 * No refraction, terrain correction or apparent solar radius.
 * https://aa.usno.navy.mil/faq/sun_approx
 * https://aa.usno.navy.mil/faq/alt_az
 */
export function solarPosition(ms: number): SolarPosition {
  const days = (ms - epoch) / 86400000;
  const g = (357.529 + 0.98560028 * days) * rad;
  const longitude =
    (280.459 +
      0.98564736 * days +
      1.915 * Math.sin(g) +
      0.02 * Math.sin(2 * g)) *
    rad;
  const obliquity = (23.439 - 0.00000036 * days) * rad;
  const distanceAU =
    1.00014 - 0.01671 * Math.cos(g) - 0.00014 * Math.cos(2 * g);

  // Rotate the equatorial vector of date into the same local basis as the stars.
  const x = Math.cos(longitude);
  const y = Math.sin(longitude) * Math.cos(obliquity);
  const z = Math.sin(longitude) * Math.sin(obliquity);
  const sidereal = meridian(ms);
  const c = Math.cos(sidereal);
  const s = Math.sin(sidereal);
  const along = c * x + s * y;
  const east = c * y - s * x;
  const north = cosLat * z - sinLat * along;
  // Approximate topocentric parallax with a spherical Earth.
  const up = sinLat * z + cosLat * along - observerRadiusAU / distanceAU;
  const length = Math.hypot(east, north, up);
  return {
    solarEast: east / length,
    solarNorth: north / length,
    solarUp: up / length,
    azimuth: (Math.atan2(east, north) / rad + 360) % 360,
    altitude: Math.atan2(up, Math.hypot(east, north)) / rad,
  };
}
