// Copyright 2027 Leon Xia. MIT License.
import { describe, expect, it } from 'vitest';
import { Density } from './density';

function run(density: Density, fps: number, seconds: number): void {
  for (let frame = 0; frame < fps * seconds; frame++) {
    density.update(1 / fps, false);
  }
}

const desktop = (density: Density): number =>
  density.size(1920, 1080, 2, 8192).w;

describe('WebGPU pixel density', () => {
  it('uses native pixels within the device and surface budgets', () => {
    const density = new Density();
    expect(desktop(density)).toBe(3840);
    expect(density.size(1583, 919, 2, 8192)).toEqual({ w: 3166, h: 1838 });
    expect(density.size(390, 844, 3, 8192)).toEqual({ w: 1170, h: 2532 });
    expect(density.size(5120, 1440, 2, 2048)).toEqual({ w: 2048, h: 576 });
    const large = density.size(3000, 2000, 2, 8192);
    expect(large.w * large.h).toBeLessThanOrEqual(7680 * 4320);
    expect(density.size(3072, 1728, 2, 8192)).toEqual({ w: 6144, h: 3456 });
    const larger = density.size(5120, 2880, 2, 8192);
    expect(larger.w * larger.h).toBeLessThanOrEqual(7680 * 4320);
    const phone = density.size(480, 960, 4, 8192);
    expect(phone.w * phone.h).toBeLessThanOrEqual(3_670_016);
  });

  it('ignores transient stalls and separates samples across tab pauses', () => {
    const density = new Density();
    run(density, 30, 1.5);
    density.update(0, false);
    run(density, 30, 1.5);
    run(density, 60, 5);
    expect(desktop(density)).toBe(3840);
  });

  it('recovers from a sustained near-budget deficit on an 8K TV', () => {
    const density = new Density();
    const tv = (): number => density.size(3840, 2160, 2, 8192).w;
    run(density, 53, 2);
    expect(tv()).toBe(7680);
    run(density, 53, 5);
    expect(tv()).toBe(6912);
    run(density, 60, 14);
    expect(tv()).toBe(7680);
  });

  it('steps down under load and backs off after a failed recovery', () => {
    const density = new Density();
    run(density, 30, 2.1);
    expect(desktop(density)).toBe(3456);
    run(density, 60, 13);
    expect(desktop(density)).toBe(3840);
    run(density, 30, 2.1);
    run(density, 60, 13);
    expect(desktop(density)).toBe(3456);
    run(density, 60, 13);
    expect(desktop(density)).toBe(3840);
  });

  it('bounds fallback and restores native resolution for reduced motion', () => {
    const density = new Density();
    run(density, 20, 25);
    expect(desktop(density)).toBe(2400);
    density.update(0.066, true);
    expect(desktop(density)).toBe(3840);
  });
});
