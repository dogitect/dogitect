// Copyright 2027 Leon Xia. MIT License.
import { describe, expect, it } from 'vitest';
import { sunlight } from './light';
import { view } from './sky-view';

// Independent azimuth and geometric altitude from Astronomy Engine 2.1.19,
// Equator(Sun, date, observer, true, true) and Horizon without refraction.
// The observer is at 22.27556° N, 114.14389° E, 552 m. Times are HKT.
const observations = [
  ['2027-01-02T00:00', 262.22761, -83.7435],
  ['2027-01-02T12:00', 171.24278, 44.30243],
  ['2027-01-02T17:51', 245.45314, -0.7588],
  ['2027-03-21T06:27', 89.60649, -0.87429],
  ['2027-03-21T12:00', 160.29855, 66.61664],
  ['2027-03-21T18:35', 270.62601, -0.91495],
  ['2027-06-21T05:40', 64.149, -0.86788],
  ['2027-06-21T12:00', 77.44426, 84.09817],
  ['2027-06-21T12:25', 1.39525, 88.83837],
  ['2027-06-21T19:10', 295.8287, -0.81588],
  ['2027-09-23T06:12', 89.49761, -0.89403],
  ['2027-09-23T12:00', 169.54845, 67.41856],
  ['2027-09-23T18:19', 270.23087, -0.74961],
  ['2027-12-22T06:58', 115.03335, -0.94313],
  ['2027-12-22T12:00', 173.08057, 43.98259],
  ['2027-12-22T17:45', 244.93094, -0.86223],
  ['2028-02-29T12:00', 162.70746, 58.68046],
] as const;
const rad = Math.PI / 180;

describe('Victoria Peak solar direction', () => {
  it('matches reference directions across the seasons and near zenith', () => {
    for (const [time, az, alt] of observations) {
      const { light, azimuth, altitude } = sunlight(
        Date.parse(time + ':00+08:00')
      );
      const { solarEast: e, solarNorth: n, solarUp: u } = light;
      expect(Math.hypot(e, n, u)).toBeCloseTo(1, 12);
      expect(azimuth).toBeGreaterThanOrEqual(0);
      expect(azimuth).toBeLessThan(360);
      expect(azimuth).toBeCloseTo((Math.atan2(e, n) / rad + 360) % 360, 10);
      expect(altitude).toBeCloseTo(Math.asin(u) / rad, 10);
      // The azimuth alone is poorly conditioned directly overhead.
      const dot =
        u * Math.sin(alt * rad) +
        (e * Math.sin(az * rad) + n * Math.cos(az * rad)) * Math.cos(alt * rad);
      expect(Math.acos(Math.min(1, dot)) / rad, time).toBeLessThan(0.02);
    }
  });

  it('uses the sunset of the Hong Kong calendar day, even outside the almanac', () => {
    for (const [date, bearing] of [
      ['2027-03-21', 270.62601],
      ['2027-06-21', 295.8287],
      ['2027-09-23', 270.23087],
      ['2027-12-22', 244.93094],
      ['2028-02-29', 262.05711],
    ] as const) {
      const day = sunlight(Date.parse(date + 'T00:00:00+08:00'));
      const evening = sunlight(Date.parse(date + 'T' + day.set + ':00+08:00'));
      expect(day.sunsetAzimuth).toBe(evening.azimuth);
      expect(Math.abs(day.sunsetAzimuth - bearing), date).toBeLessThan(0.02);
      expect(evening.light.solarEast).toBeLessThan(0);
      expect(evening.altitude).toBeLessThan(0);
      expect(evening.altitude).toBeGreaterThan(-1.1);
    }
  });
});

describe('exterior view of the south-facing cabin', () => {
  it('puts morning light on the right and evening light on the left in all months', () => {
    for (let m = 1; m <= 12; ++m) {
      const date = '2027-' + String(m).padStart(2, '0') + '-21T';
      const day = sunlight(Date.parse(date + '12:00:00+08:00'));
      for (const [time, sign] of [
        [day.rise, 1],
        [day.set, -1],
      ] as const) {
        const { light } = sunlight(Date.parse(date + time + ':00+08:00'));
        const side =
          view.north * light.solarEast - view.east * light.solarNorth;
        expect(side * sign, date + time).toBeGreaterThan(0);
      }
    }
  });
  it('shows the summer sun in the left opening and keeps winter sunset outside the lens', () => {
    function position(time: string): number {
      const {
        solarEast: e,
        solarNorth: n,
        solarUp: u,
      } = sunlight(Date.parse(time + ':00+08:00')).light;
      const right = view.north * e - view.east * n;
      const depth = view.cp * (view.east * e + view.north * n) + view.sp * u;
      return 0.5 + (view.focal * right) / ((depth * 16) / 9);
    }
    expect(position('2027-06-21T17:50')).toBeCloseTo(0.247, 2);
    expect(position('2027-12-22T17:45')).toBeLessThan(0);
  });
});
