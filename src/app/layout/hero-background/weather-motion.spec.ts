// Copyright 2027 Leon Xia. MIT License.
import { describe, expect, it } from 'vitest';
import type { Sky } from './conditions';
import { Canopy, Lightning } from './weather-motion';

const samples = {
  breeze: { cloud: 0.24, wind: 0.21, gust: 0.33, rain: 0 },
  'moderate-wind': { cloud: 0.4, wind: 0.49, gust: 0.66, rain: 0 },
  wind: { cloud: 0.55, wind: 0.84, gust: 1, rain: 0 },
  typhoon: { cloud: 1, wind: 1, gust: 1, rain: 1, cyclone: 1 },
} satisfies Record<string, Sky>;
type Weather = keyof typeof samples;
describe('weather motion', () => {
  it('has bounded tip response and comparable motion across frame rates', () => {
    function motion(mode: Weather, fps: number): number {
      const state = samples[mode];
      const wind = new Canopy(),
        frame = new Float32Array(36);
      let peak = 0;
      for (let i = 0; i < fps * 40; i++) {
        wind.update(1 / fps, state, false, frame);
        peak = Math.max(peak, Math.abs(frame[29]));
      }
      wind.update(1 / fps, state, true, frame);
      expect(frame[28]).toBe(0);
      expect(frame[29]).toBe(0);
      return peak;
    }
    const light = motion('breeze', 60);
    const moderate = motion('moderate-wind', 60);
    const strong = motion('wind', 60);
    const cyclone = motion('typhoon', 60);
    expect(moderate).toBeGreaterThan(2 * light);
    expect(strong).toBeGreaterThan(2 * moderate);
    expect(cyclone).toBeGreaterThan(1.45 * strong);
    expect(motion('typhoon', 30)).toBeCloseTo(motion('typhoon', 60), 1);
    expect(motion('typhoon', 30)).toBeLessThan(4);
  });
  it('keeps increasing branch travel through the strongest two grades', () => {
    function travel(mode: Weather): number {
      const c = new Canopy(),
        state = samples[mode],
        frame = new Float32Array(36);
      let path = 0;
      for (let tick = 0; tick < 60 * 60; ++tick) {
        const last = frame[28];
        c.update(1 / 60, state, false, frame);
        path += Math.abs(frame[28] - last);
      }
      return path;
    }
    expect(travel('wind')).toBeGreaterThan(2 * travel('moderate-wind'));
    expect(travel('typhoon')).toBeGreaterThan(1.65 * travel('wind'));
  });
  it('preserves the channel position and seed throughout the stroke', () => {
    const light = new Lightning(),
      frame = new Float32Array(36);
    light.update(1.81, true, frame);
    const origin = frame.slice(33, 35);
    for (let i = 0; i < 8; ++i) {
      light.update(1 / 60, true, frame);
    }
    expect(frame[32]).toBeGreaterThan(0.96);
    expect(frame.slice(33, 35)).toEqual(origin);
    light.update(0.6, true, frame);
    expect(frame[32]).toBeLessThan(0.15);
    expect(frame.slice(33, 35)).toEqual(origin);
  });
  it('ends a storm flash immediately and avoids fast repeated pulses', () => {
    const light = new Lightning(),
      frame = new Float32Array(36);
    let starts = 0,
      lit = false;
    for (let i = 0; i < 60 * 8; i++) {
      light.update(1 / 60, true, frame);
      if (!lit && frame[32] > 0) {
        starts++;
      }
      lit = frame[32] > 0;
    }
    expect(starts).toBe(1);
    light.update(0, false, frame);
    expect(frame[32]).toBe(0);
  });
});
