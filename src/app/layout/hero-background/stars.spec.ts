// Copyright 2027 Leon Xia. MIT License.
import { assert, describe, expect, it } from 'vitest';
import catalogue from '../../../../public/stars/hyg-v41-v6.json';
import { sunlight } from './light';
import { geometricPosition, isCatalogue, StarField } from './stars';

// Astronomy Engine 2.1.19, HYG v4.1 with proper motion, no refraction.
// Victoria Peak (22.27556 N, 114.14389 E, 552 m). Azimuth and altitude
// in degrees for Sirius, Canopus, Rigel and Antares, in that order.
const stars = [32349, 30438, 24436, 80763].map((hip) => {
  const row = catalogue.find((entry) => entry[6] === hip);
  if (!row) {
    throw new Error(`Missing HIP ${hip}`);
  }
  return row;
});
const observations = [
  [
    '2027-01-02T00:00',
    [170.3947, 50.4759],
    [179.4214, 15.0099],
    [209.4048, 55.6361],
    [105.1474, -64.6853],
  ],
  [
    '2027-01-02T22:00',
    [135.3499, 37.766],
    [162.04, 10.5943],
    [156.1443, 57.0561],
    [199.1265, -85.5296],
  ],
  [
    '2027-01-03T00:00',
    [171.8634, 50.6165],
    [180.0396, 15.0141],
    [210.9219, 55.1778],
    [105.0289, -63.8048],
  ],
  [
    '2027-07-02T22:00',
    [272.2746, -54.7282],
    [210.4233, -51.1765],
    [313.2282, -70.2109],
    [176.1358, 41.1294],
  ],
] as const;

describe('Victoria Peak star field', () => {
  it('checks the shape and coordinates of the versioned HYG data', () => {
    expect(isCatalogue(catalogue)).toBe(true);
    expect(isCatalogue([])).toBe(false);
    expect(isCatalogue({})).toBe(false);
    for (const first of [
      null,
      [],
      [1, 2, 3, 4, 5, 6],
      [6, 91, 1, 1, 0, 0, 0],
      [12, 0, 1, 0, NaN, 0, 0],
    ]) {
      expect(isCatalogue([first, ...catalogue.slice(1)])).toBe(false);
    }
  });

  for (const [time, ...positions] of observations) {
    it(`matches the reference sky at ${time} HKT within 0.02 degrees`, () => {
      const ms = Date.parse(time + ':00+08:00');
      const rad = Math.PI / 180;
      positions.forEach(([az, alt], i) => {
        const { azimuth, altitude } = geometricPosition(stars[i], ms);
        // Compare directions on the sphere, including near the nadir.
        const dot =
          Math.sin(alt * rad) * Math.sin(altitude * rad) +
          Math.cos(alt * rad) *
            Math.cos(altitude * rad) *
            Math.cos((az - azimuth) * rad);
        const separation = Math.acos(Math.min(1, dot)) / rad;
        expect(separation, `HIP ${stars[i][6]}`).toBeLessThan(0.02);
      });
    });
  }

  it('tracks Polaris in Hong Kong time and skips uploads for an unchanged view', () => {
    const polaris = catalogue.find((star) => star[6] === 11767);
    assert.isDefined(polaris);
    const field = new StarField([polaris]);
    const midnight = sunlight(Date.parse('2027-01-02T00:00:00+08:00')).light
      .instant;
    const evening = sunlight(Date.parse('2027-01-02T22:00:00+08:00')).light
      .instant;
    expect(midnight).toBe(Date.parse('2027-01-01T16:00:00Z'));
    expect(evening).toBe(Date.parse('2027-01-02T14:00:00Z'));
    expect(field.project(midnight, 16 / 9)).toBe(true);
    expect(field.count).toBe(1);
    const x = field.points[0];
    expect(field.project(evening, 16 / 9)).toBe(true);
    expect(field.count).toBe(1);
    expect(x).toBeCloseTo(0.737, 3);
    expect(field.points[0]).toBeGreaterThan(x);
    expect(field.project(evening, 16 / 9)).toBe(false);
    expect(field.project(evening, 4 / 3)).toBe(true);
  });

  it('excludes Canopus behind the camera as well as below the horizon', () => {
    const field = new StarField([stars[1]]);
    field.project(Date.parse('2027-01-02T22:00:00+08:00'), 16 / 9);
    expect(field.count).toBe(0);
    field.project(Date.parse('2027-07-02T22:00:00+08:00'), 16 / 9);
    expect(field.count).toBe(0);
  });
});
