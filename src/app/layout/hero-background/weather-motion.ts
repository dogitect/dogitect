// Copyright 2027 Leon Xia. MIT License.
import type { Sky } from './conditions';

/** Two damped responses to the same gust. Long boughs carry the load, outer
 * shoots respond faster and spring back while the heavy wood is still moving.
 * Changes of wind strength keep both the wave phase and the stored momentum.
 */
export class Canopy {
  private tip = 0;
  private speed = 0;
  private branch = 0;
  private velocity = 0;
  private phase = 0;
  private swell = 0;
  update(dt: number, sky: Sky, quiet: boolean, frame: Float32Array): void {
    if (quiet) {
      this.tip = this.speed = this.branch = this.velocity = 0;
      frame.fill(0, 28, 32);
      return;
    }
    const cyclone = sky.cyclone ?? 0;
    const wind = sky.wind;
    const load = 0.022 + 0.23 * wind + 1.04 * wind * wind + 0.44 * cyclone;
    const span = Math.min(0.1, Math.max(0, dt));
    const n = Math.max(1, Math.ceil(span * 120));
    const step = span / n;
    for (let i = 0; i < n; i++) {
      this.phase += step * (0.88 + 2.4 * wind + 1.05 * cyclone);
      const t = this.phase;
      const wave =
        Math.sin(t * 0.71) +
        0.41 * Math.sin(t * 1.394 + 0.73) +
        0.19 * Math.sin(t * 2.31);
      const gust = 0.5 + 0.5 * Math.sin(t * 0.43 + 0.67 * Math.sin(t * 0.712));
      this.swell = gust * gust * sky.gust;
      const pressure = load * (0.52 + 0.46 * wave + 0.62 * this.swell);
      const small =
        pressure +
        (0.016 + 0.29 * wind * wind + 0.14 * cyclone) *
          Math.sin(t * 2.43 + 0.45 * wave);
      this.velocity +=
        step * (24 * (pressure - this.branch) - 5.6 * this.velocity);
      this.branch += step * this.velocity;
      this.speed += step * (83 * (small - this.tip) - 10.4 * this.speed);
      this.tip += step * this.speed;
    }
    frame[28] = this.branch;
    frame[29] = this.tip;
    frame[30] = this.swell;
    frame[31] = cyclone;
  }
}

// The bolt's shape is chosen once per strike. Only its light changes with age.
export class Lightning {
  private next = 1.8;
  private age = 9;
  private center = 0.19;
  private seed = 0;
  update(dt: number, active: boolean, frame: Float32Array): void {
    if (!active) {
      this.next = 1.8;
      this.age = 9;
    } else {
      this.next -= dt;
      this.age += dt;
      if (this.next <= 0) {
        this.next = 7 + Math.random() * 6;
        this.center = 0.172 + 0.082 * Math.random();
        this.seed = Math.random() * 219;
        this.age = 0;
      }
    }
    frame[32] =
      this.age >= 1.65
        ? 0
        : Math.sin((Math.min(1, this.age / 0.105) * Math.PI) / 2) *
          Math.exp(-Math.max(0, this.age - 0.145) * 3.9);
    frame[33] = this.center;
    frame[34] = this.seed;
    frame[35] = this.age;
  }
}
