// Copyright 2027 Leon Xia. MIT License.
import { describe, expect, it } from 'vitest';
import {
  readReport,
  refreshReport,
  seasonNow,
  toSky,
  type Report,
} from './conditions';
import { sunlight } from './light';

describe('Hong Kong clock', () => {
  it('changes the sky symbol at the local sunrise and sunset', () => {
    const at = (time: string): boolean =>
      sunlight(Date.parse('2027-01-02T' + time + '+08:00')).isNight;
    expect(at('07:02:59')).toBe(true);
    expect(at('07:03:00')).toBe(false);
    expect(at('17:50:59')).toBe(false);
    expect(at('17:51:00')).toBe(true);
  });
  it('uses local dates across midnight, even outside Hong Kong', () => {
    expect(sunlight(Date.parse('2027-01-01T15:59:00Z')).date).toBe(
      '2027-01-01'
    );
    expect(sunlight(Date.parse('2027-01-01T16:00:00Z'))).toMatchObject({
      date: '2027-01-02',
      observedTime: '00:00',
      rise: '07:03',
      set: '17:51',
      official: true,
    });
    expect(seasonNow(new Date('2027-02-28T15:59:59Z'))).toBe('Winter');
    expect(seasonNow(new Date('2027-02-28T16:00:00Z'))).toBe('Spring');
  });
  it('has a continuous sunrise and sunset and a fallback across years', () => {
    const level = (time: string): number =>
      sunlight(Date.parse('2027-01-02T' + time + ':00+08:00')).light.daylight;
    expect(level('06:00')).toBe(0);
    expect(level('12:00')).toBe(1);
    expect(level('20:00')).toBe(0);
    expect(level('07:02')).toBeLessThan(level('07:04'));
    expect(level('17:50')).toBeGreaterThan(level('17:52'));
    expect(level('07:04') - level('07:02')).toBeLessThan(0.04);
    const next = sunlight(Date.parse('2028-02-29T12:00:00+08:00'));
    expect(next.official).toBe(false);
    expect(next.light.daylight).toBe(1);
    expect(next.rise).toMatch(/^0[67]:[0-5][0-9]$/);
  });
});

describe('weather effects', () => {
  const clear: Report = {
    station: "King's Park",
    observed: '',
    windTime: '',
    rainTime: '',
    icon: 50,
    rainMm: 0,
    cloud: 0.05,
    windKmh: 2,
    gustKmh: 4,
    stale: false,
  };
  it('distinguishes recent showers from a current heavy rain report', () => {
    expect(toSky(null).rain).toBe(0);
    expect(toSky(clear).rain).toBe(0);
    expect(toSky({ ...clear, rainMm: 30 }).rain).toBeLessThan(0.25);
    expect(toSky({ ...clear, rainMm: 30, icon: 64 }).rain).toBe(1);
  });
  it('does not infer storms from stale rain or high winds alone', () => {
    expect(toSky({ ...clear, windKmh: 90 }).cyclone).toBe(0);
    expect(toSky({ ...clear, rainMm: 45, icon: 64 }).cyclone).toBe(0);
    expect(toSky({ ...clear, rainMm: 45, icon: 64, windKmh: 85 }).cyclone).toBe(
      1
    );
    expect(toSky({ ...clear, icon: 65 }).thunder).toBe(1);
  });
  it('keeps storm animation values bounded', () => {
    expect(toSky({ ...clear, windKmh: 88, gustKmh: 115 })).toMatchObject({
      wind: 1,
      gust: 1,
    });
  });
});

describe('weather observations', () => {
  const time = '2027-01-02T11:10:00+08:00';
  const now = Date.parse(time);
  const reading = {
    station: "King's Park",
    observed: time,
    windTime: time,
    rainTime: time,
    icon: 65,
    rainMm: 0,
    cloud: 1,
    windKmh: 5,
    gustKmh: 12,
    stale: false,
  };

  it('expires each reading independently, including between requests', () => {
    const report = readReport(reading, now + 40 * 60_000);
    expect(report).toEqual(reading);
    const noWind = readReport(report, now + 41 * 60_000);
    expect(noWind).toMatchObject({
      stale: true,
      windTime: '',
      windKmh: null,
      gustKmh: null,
      rainMm: 0,
      icon: 65,
    });
    const noRain = readReport(noWind, now + 61 * 60_000);
    expect(noRain).toMatchObject({ rainMm: null, rainTime: '', icon: 65 });
    expect(readReport(noRain, now + 96 * 60_000)).toBeNull();
  });

  it('retains valid observations across incomplete responses and recovers independently', () => {
    const nextTime = '2027-01-02T11:15:00+08:00';
    const next = {
      ...reading,
      rainTime: nextTime,
      rainMm: 3,
      observed: '2027-01-02T11:00:00+08:00',
      icon: 50,
      windTime: '',
      windKmh: null,
      gustKmh: null,
    };
    const mixed = refreshReport(reading, next, Date.parse(nextTime));
    expect(mixed).toEqual({
      ...reading,
      rainTime: nextTime,
      rainMm: 3,
      stale: true,
    });
    expect(refreshReport(mixed, null, now + 41 * 60_000)).toMatchObject({
      windTime: '',
      windKmh: null,
      gustKmh: null,
      stale: true,
    });
    const fresh = {
      ...reading,
      observed: nextTime,
      rainTime: nextTime,
      windTime: nextTime,
      icon: 76,
    };
    expect(refreshReport(mixed, fresh, Date.parse(nextTime))).toEqual(fresh);
    expect(
      refreshReport(reading, { ...fresh, gustKmh: null }, Date.parse(nextTime))
    ).toMatchObject({ windTime: nextTime, gustKmh: null, stale: true });
    expect(refreshReport(reading, null, now + 96 * 60_000)).toBeNull();
  });

  it('discards malformed fields without inventing observations', () => {
    expect(readReport(null, now)).toBeNull();
    expect(readReport({ ...reading, station: 1 }, now)).toBeNull();
    expect(readReport(reading, now - 6 * 60_000)).toBeNull();
    expect(
      readReport({ ...reading, observed: {}, rainMm: '3', windKmh: -1 }, now)
    ).toMatchObject({
      observed: '',
      icon: null,
      cloud: null,
      rainTime: '',
      rainMm: null,
      windKmh: null,
      gustKmh: 12,
      stale: true,
    });
    expect(
      readReport(
        { ...reading, cloud: 2, windTime: 'wrong', rainMm: Infinity },
        now
      )
    ).toMatchObject({
      cloud: null,
      icon: 65,
      gustKmh: null,
      rainMm: null,
      stale: true,
    });
    expect(
      readReport({ ...reading, observed: '2027-01-02T03:10:00Z' }, now)
        ?.observed
    ).toBe(time);
  });
});
