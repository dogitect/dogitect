// Copyright 2027 Leon Xia. MIT License.
import { describe, expect, it } from 'vitest';
import { meteorClock } from './meteor';

describe('night sky', () => {
  const clear = { cloud: 0.09, rain: 0, daylight: 0, warmth: 0 };
  const day = { ...clear, daylight: 1 };
  it('does not count day, wet, overcast, or reduced-motion time toward a visit', () => {
    const next = meteorClock('natural', () => 0);
    const frame = new Float32Array(24);
    for (let i = 0; i < 1000; ++i) {
      next(0.05, day, false, frame);
      next(0.05, { ...clear, rain: 0.6 }, false, frame);
      next(0.05, { ...clear, cloud: 0.95 }, false, frame);
      next(0.05, clear, true, frame);
      expect(frame[23]).toBe(0);
    }
    for (let i = 0; i < 890; ++i) {
      next(0.05, clear, false, frame);
    }
    expect(frame[23]).toBe(0);
    for (let i = 0; i < 20; ++i) {
      next(0.05, clear, false, frame);
    }
    expect(frame[23]).toBeGreaterThan(0);
    next(0.05, day, false, frame);
    expect(frame[23]).toBe(0);
    next(0.05, clear, false, frame);
    expect(frame[23]).toBe(0);
  });
  it('plays one requested meteor only after the sky is dark and motion is allowed', () => {
    const single = meteorClock('single', () => 0.5);
    const frame = new Float32Array(24);
    for (let i = 0; i < 120; ++i) {
      single(0.05, day, false, frame);
      single(0.05, clear, true, frame);
      expect(frame[23]).toBe(0);
    }
    for (let i = 0; i < 54; ++i) {
      single(0.05, clear, false, frame);
    }
    expect(frame[23]).toBe(0);
    for (let i = 0; i < 4; ++i) {
      single(0.05, clear, false, frame);
    }
    expect(frame[23]).toBeGreaterThan(0);
    single(0.05, clear, true, frame);
    expect(frame[23]).toBe(0);
    let visits = 0;
    for (let i = 0; i < 10000; ++i) {
      single(0.05, clear, false, frame);
      if (frame[23] > 0) {
        visits++;
      }
    }
    expect(visits).toBe(0);
  });
  it('waits for darkness, burns out and observes the full random cooldown', () => {
    const next = meteorClock('natural', () => 0.5);
    const frame = new Float32Array(24);
    const starts: number[] = [];
    const ends: number[] = [];
    let visible = false;
    for (let i = 0; i < 9000; ++i) {
      next(0.05, clear, false, frame);
      if (visible !== frame[23] > 0) {
        visible = !visible;
        (visible ? starts : ends).push(i * 0.05);
      }
    }
    expect(starts).toHaveLength(2);
    expect(ends).toHaveLength(2);
    expect(Math.abs(starts[0] - 97.5)).toBeLessThanOrEqual(0.051);
    expect(Math.abs(starts[1] - ends[0] - 330)).toBeLessThanOrEqual(0.051);
    expect(ends[0] - starts[0]).toBeCloseTo(1.31, 1);
  });
});
