// Copyright 2027 Leon Xia. MIT License.

/** @fileoverview Project articulated swifts into a reusable WebGPU vertex buffer. */

// Distance behind the leader, height offset, apparent wingspan and phase.
const SWIFTS = [
  [0, 0, 1, 0.4],
  [0.047, -0.043, 0.74, 2.5],
  [0.079, 0.032, 0.87, 5.1],
  [0.112, -0.018, 0.66, 9.3],
  [0.168, 0.052, 0.79, 7.6],
] as const;

function ease(v: number): number {
  const p = Math.max(0, Math.min(1, v));
  return p * p * (3 - 2 * p);
}

/** Daylight can change while the tab is hidden. A flight only advances on visible frames. */
export class Flight {
  private elapsed = 0;
  private active = false;
  opacity = 0;

  update(
    dt: number,
    aspect: number,
    sky: { daylight: number; rain: number },
    quiet: boolean,
    positions: Float32Array
  ): number {
    if (quiet) {
      this.active = false;
      this.opacity = 0;
    } else if (sky.daylight < 0.095 || sky.rain > 0.62) {
      this.active = false;
    } else if (this.opacity === 0 && sky.daylight >= 0.18 && sky.rain <= 0.54) {
      this.active = true;
    }
    // Finish fading even if the slider reverses immediately. A new flock
    // always starts offscreen, never at the old flock's last coordinates.
    this.opacity = this.active ? 1 : Math.max(0, this.opacity - dt / 0.38);
    if (this.opacity === 0) {
      this.elapsed = 0;
      return 0;
    }
    this.elapsed += dt;
    return buildFlock(this.elapsed, aspect, positions);
  }
}

/**
 * Write double-sided triangles as clip-space xy pairs. Return the vertex count.
 * t is an animation clock in seconds, not wall time. Each pass begins offscreen.
 */
function buildFlock(
  t: number,
  aspect: number,
  positions: Float32Array
): number {
  const portrait = ease((1.4 - aspect) / 0.95);
  const pass = Math.floor(t / 19);
  const direction = pass % 2 === 0 ? 1 : -1;
  const travel = (t % 19) * (0.068 + 0.027 * portrait) - 0.08;
  if (travel > 1.45) {
    return 0;
  }

  // Each strip reuses the last two points to form a pair of triangles.
  let n = 0;
  let ax = 0,
    ay = 0,
    bx = 0,
    by = 0;
  function strip(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    start = false
  ): void {
    if (!start) {
      positions[n++] = ax;
      positions[n++] = ay;
      positions[n++] = bx;
      positions[n++] = by;
      positions[n++] = x1;
      positions[n++] = y1;
      positions[n++] = x1;
      positions[n++] = y1;
      positions[n++] = bx;
      positions[n++] = by;
      positions[n++] = x2;
      positions[n++] = y2;
    }
    ax = x1;
    ay = y1;
    bx = x2;
    by = y2;
  }

  for (const [delay, dy, size, seed] of SWIFTS) {
    const angle = seed + pass * 2.3;
    const u =
      travel -
      (delay + 0.009 * Math.sin(t * 0.7 + angle)) * (1 + portrait * 0.65);
    const x = direction === 1 ? u : 1 - u;
    if (x < -0.06 || x > 1.06) {
      continue;
    }

    // Follow the gap over the ridge, disappearing behind trees and the roof.
    const bend = ease((x - 0.035) / 0.76);
    const y =
      0.327 -
      0.253 * bend +
      dy * (1 - 0.35 * bend) +
      0.014 * Math.sin(t * 1.1 + angle) +
      0.015 * Math.sin(0.68 * t + pass);
    const cx = 2 * x - 1;
    const cy = 1 - 2 * y;

    // Project a slightly oblique view from below. Limit the size in a
    // narrow portrait crop to preserve a readable silhouette.
    const distance = 1 + 0.15 * Math.sin(t * 0.57 + angle);
    const radius = 0.039 * Math.min(1, aspect * 1.55) * distance * size;
    const sx = (direction * radius) / aspect;
    const yaw = 0.64 + 0.17 * Math.sin(t * 0.87 + angle);
    const span = Math.cos(yaw);
    const forward = Math.sin(yaw);
    const pitch = 0.26 * direction + 0.095 * Math.cos(t * 1.1 + angle);
    const bank = 0.33 * Math.sin(t * 1.16 + angle) - pitch * 0.37;
    const dx = sx * forward;
    const dyBody = radius * pitch;

    // Head, breast and tapering tail seen side-on.
    function body(
      length: number,
      top: number,
      bottom: number,
      start = false
    ): void {
      const px = cx + length * dx;
      const py = cy + length * dyBody;
      strip(px, py + top * radius, px, py + bottom * radius, start);
    }
    body(0.44, 0.02, 0.02, true);
    body(0.31, 0.07, -0.05);
    body(0.11, 0.09, -0.095);
    body(-0.14, 0.05, -0.068);
    body(-0.31, 0.022, -0.04);
    body(-0.61, 0.06, -0.035);

    // Short bursts of beats alternate with gliding. The outer primaries lag
    // behind the elbow and sweep aft on recovery.
    const burst = ease(0.36 + 1.05 * Math.sin(2.14 * t + angle));
    const beat = (3.48 + 0.6 * Math.sin(angle)) * Math.PI * 2 * t + angle;
    const upper = 0.39 + burst * 0.79 * Math.sin(beat);
    const lower = -0.14 + burst * 0.92 * Math.sin(beat - 0.81);
    const sweep = 0.15 * burst * Math.max(0, Math.cos(beat));
    for (let side = -1; side <= 1; side += 2) {
      const elbow = upper + side * bank;
      const wrist = lower + side * bank;
      const ux = sx * span * Math.cos(elbow) * side;
      const uy = radius * Math.sin(elbow);
      const vx = sx * span * Math.cos(wrist) * side;
      const vy = radius * Math.sin(wrist);
      const wx = cx + 0.43 * ux;
      const wy = cy + 0.43 * uy;
      function wing(
        px: number,
        py: number,
        front: number,
        back: number,
        start = false
      ): void {
        strip(
          px + front * dx * 0.41,
          py + front * radius * 0.48,
          px + back * dx * 0.41,
          py + back * radius * 0.48,
          start
        );
      }
      wing(cx, cy, 0.15, -0.19, true);
      wing(cx + 0.21 * ux, cy + 0.21 * uy + 0.013 * radius, 0.19, -0.165);
      wing(wx, wy, 0.175, -0.14);
      wing(
        wx + 0.21 * vx,
        wy + 0.21 * vy,
        0.16 - sweep * 0.3,
        -0.1 - sweep * 0.3
      );
      wing(
        wx + 0.41 * vx,
        wy + 0.41 * vy - 0.06 * radius,
        0.011 - sweep * 0.7,
        -0.16 - sweep * 0.7
      );
      wing(
        wx + 0.57 * vx,
        wy + 0.57 * vy - 0.15 * radius,
        -0.21 - sweep,
        -0.21 - sweep
      );
    }
  }
  return n / 2;
}
