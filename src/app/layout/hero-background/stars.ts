// Copyright 2027 Leon Xia. MIT License.
import { view } from './sky-view';

// Data attribution and redistribution terms: /stars/ATTRIBUTION.txt
const rad = Math.PI / 180;
const arcsec = rad / 3600;
const epoch = Date.UTC(2000, 0, 1, 12);
const day = 86400000;
export const peak: Readonly<{ lat: number; lon: number; metres: number }> = {
  lat: 22.27556,
  lon: 114.14389,
  metres: 552,
};
const sl = Math.sin(peak.lat * rad),
  cl = Math.cos(peak.lat * rad);
const { cp, sp, focal } = view;
const airPressure = Math.pow(1 - 2.25577e-5 * peak.metres, 5.25588);
const columns = 5;

// The HYG v4.1 file contains seven numbers per star, ending with a HIP ID.
// Check the catalogue before allocating per-star GPU and projection buffers.
export function isCatalogue(value: unknown): value is number[][] {
  if (!Array.isArray(value) || value.length !== 5068) {
    return false;
  }
  return value.every(
    (row: unknown) =>
      Array.isArray(row) &&
      row.length === 7 &&
      row.every(Number.isFinite) &&
      row[0] >= 0 &&
      row[0] < 24 &&
      Math.abs(row[1]) <= 90 &&
      row[2] <= 6 &&
      Number.isSafeInteger(row[6]) &&
      row[6] >= 0
  );
}

// USNO mean sidereal time. UTC approximates UT1 for unaided-eye rendering.
// https://aa.usno.navy.mil/faq/GAST
export function meridian(ms: number): number {
  const days = (ms - epoch) / day;
  const t = days / 36525;
  const hours = 18.697375 + 24.065709824279 * days + 0.0000258 * t * t;
  return ((hours * 15 + peak.lon) % 360) * rad;
}

// J2000 to mean equator of date. HYG proper motion in mas/yr, pmRA* includes
// cos(dec). Advance the vector on its tangent plane before IAU 1976 precession.
// https://iers-conventions.obspm.fr/archive/2003/tn32.pdf (section 5.5.2)
function ofDate(entries: number[][], ms: number): Float64Array {
  const years = (ms - epoch) / (365.25 * day),
    t = years / 100;
  const a = t * (2306.2181 + t * (0.30188 + 0.017998 * t)) * arcsec;
  const z = t * (2306.2181 + t * (1.09468 + 0.018203 * t)) * arcsec;
  const b = t * (2004.3109 - t * (0.42665 + 0.041833 * t)) * arcsec;
  const cz = Math.cos(z),
    sz = Math.sin(z),
    cb = Math.cos(b),
    sb = Math.sin(b);
  const result = new Float64Array(entries.length * columns);
  let index = 0;
  for (const [hours, deg, mag, bv, muA, muD] of entries) {
    const ra = hours * 15 * rad + a,
      dec = deg * rad + years * muD * 0.001 * arcsec;
    const motion = years * muA * 0.001 * arcsec;
    const x = Math.cos(dec) * Math.cos(ra) - motion * Math.sin(ra);
    const y = Math.cos(dec) * Math.sin(ra) + motion * Math.cos(ra);
    const w = Math.sin(dec);
    const u = cb * x - sb * w;
    result[index++] = cz * u - sz * y;
    result[index++] = sz * u + cz * y;
    result[index++] = sb * x + cb * w;
    result[index++] = mag;
    result[index++] = bv;
  }
  return result;
}

// Local east, north, zenith. Heading increases from true north towards east.
// https://aa.usno.navy.mil/faq/alt_az
function horizontal(
  x: number,
  y: number,
  z: number,
  cosL: number,
  sinL: number,
  out: Float64Array
): void {
  const meridianX = cosL * x + sinL * y;
  out[0] = cosL * y - sinL * x;
  out[1] = cl * z - sl * meridianX;
  out[2] = sl * z + cl * meridianX;
}

export function geometricPosition(
  star: number[],
  ms: number
): { azimuth: number; altitude: number } {
  const [x, y, z] = ofDate([star], ms),
    angle = meridian(ms),
    v = new Float64Array(3);
  horizontal(x, y, z, Math.cos(angle), Math.sin(angle), v);
  return {
    azimuth: (Math.atan2(v[0], v[1]) / rad + 360) % 360,
    altitude: Math.asin(v[2]) / rad,
  };
}

export class StarField {
  readonly points: Float32Array<ArrayBuffer>;
  private readonly enu = new Float64Array(3);
  private vectors: Float64Array = new Float64Array(0);
  private epochDay = NaN;
  private lastTime = NaN;
  private lastAspect = NaN;
  count = 0;
  constructor(private readonly rows: number[][]) {
    this.points = new Float32Array(rows.length * 4);
  }

  // Refresh at 4 Hz, below a tenth of a pixel per step near the centre
  // even at 8K. An aspect change always requires an immediate re-projection.
  project(ms: number, aspect: number): boolean {
    if (Math.abs(ms - this.lastTime) < 250 && this.lastAspect === aspect) {
      return false;
    }
    this.lastTime = ms;
    this.lastAspect = aspect;
    const date = Math.floor(ms / day);
    if (date !== this.epochDay) {
      this.vectors = ofDate(this.rows, (date + 0.5) * day);
      this.epochDay = date;
    }
    const angle = meridian(ms),
      sinL = Math.sin(angle),
      cosL = Math.cos(angle);
    const table = this.vectors,
      pt = this.points,
      v = this.enu;
    let write = 0;
    for (let k = 0; k < table.length; k += columns) {
      horizontal(table[k], table[k + 1], table[k + 2], cosL, sinL, v);
      const up = v[2],
        along = v[0] * view.east + v[1] * view.north,
        across = v[0] * view.north - v[1] * view.east;
      if (up <= 0 || along <= 0 || up > 0.8 * along + 0.16) {
        continue;
      }
      // Saemundsson refraction at standard summit pressure, nominal 18 C.
      // https://britastro.org/2019/atmospheric-refraction
      const alt = Math.asin(up) / rad;
      const refract =
        (1.02 * airPressure * (283 / 291) * rad) /
        60 /
        Math.tan((alt + 10.3 / (alt + 5.11)) * rad);
      const apparentUp = up + refract / Math.sqrt(1 - up * up);
      const depth = cp * along + sp * apparentUp;
      const x = 0.5 + (focal * across) / (depth * aspect);
      const y = 0.5 - (focal * (cp * apparentUp - sp * along)) / depth;
      if (x < -0.025 || x > 1.025 || y < -0.025 || y > 0.567) {
        continue;
      }
      // Extinction toward the horizon. A gradual limit avoids popping as a
      // star crosses from the clearer sky into the city glow.
      const mag = table[k + 3] + 0.19 * (1 / Math.max(0.035, up) - 1);
      if (mag >= 6.35) {
        continue;
      }
      pt[write++] = x;
      pt[write++] = y;
      pt[write++] = mag;
      pt[write++] = table[k + 4];
    }
    this.count = write / 4;
    return true;
  }
}
