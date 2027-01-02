// Copyright 2027 Leon Xia. MIT License.
import { describe, expect, it } from 'vitest';
import { Flight } from './flock';

const day = { daylight: 1, rain: 0 };
const night = { daylight: 0, rain: 0 };
const storm = { daylight: 1, rain: 0.9 };

function scene(aspect = 16 / 9): {
  flock: Flight;
  tick: (sky?: typeof day, quiet?: boolean) => number;
} {
  const flock = new Flight();
  const vertices = new Float32Array(1024);
  const tick = (sky = day, quiet = false): number => {
    const count = flock.update(1 / 60, aspect, sky, quiet, vertices);
    let right = -Infinity;
    for (let i = 0; i < count * 2; i += 2) {
      right = Math.max(right, vertices[i]);
    }
    return right;
  };
  return { flock, tick };
}

describe('swifts', () => {
  it.each([16 / 9, 390 / 844])(
    'crosses the left edge on first load and after a night at aspect %f',
    (aspect) => {
      const { tick } = scene(aspect);
      for (const hiddenFrames of [0, 743]) {
        for (let i = 0; i < hiddenFrames; i++) {
          const right = tick(night);
          if (i > 30) {
            expect(right).toBe(-Infinity);
          }
        }
        let right = tick();
        expect(right).toBe(-Infinity);
        for (let i = 0; i < 120 && right < -1; i++) {
          right = tick();
        }
        expect(right).toBeGreaterThanOrEqual(-1);
        expect(right).toBeLessThan(-0.99);
      }
    }
  );
  it('keeps moving on the same path across daylight changes', () => {
    const baseline = scene();
    const variable = scene();
    for (let i = 0; i < 480; ++i) {
      expect(variable.tick({ daylight: i % 2 === 0 ? 0.2 : 1, rain: 0 })).toBe(
        baseline.tick()
      );
    }
  });
  it.each([night, storm])(
    'finishes a fade after a quick reversal from %o and restarts offscreen',
    (sky) => {
      const { flock, tick } = scene();
      for (let i = 0; i < 420; ++i) {
        tick();
      }
      expect(tick(sky)).toBeGreaterThan(-0.5);
      expect(flock.opacity).toBeLessThan(1);
      expect(flock.opacity).toBeGreaterThan(0);
      const first = flock.opacity;
      tick();
      expect(flock.opacity).toBeLessThan(first);
      for (let i = 0; i < 30 && flock.opacity > 0; ++i) {
        tick();
      }
      expect(flock.opacity).toBe(0);
      expect(tick()).toBe(-Infinity);
    }
  );
  it('stops immediately when reduced motion is enabled', () => {
    const { flock, tick } = scene();
    for (let i = 0; i < 240; ++i) {
      tick();
    }
    expect(tick(day, true)).toBe(-Infinity);
    expect(flock.opacity).toBe(0);
    expect(tick()).toBe(-Infinity);
  });
});
