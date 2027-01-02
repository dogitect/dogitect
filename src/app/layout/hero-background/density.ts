// Copyright 2027 Leon Xia. MIT License.
const desktopPixels = 7680 * 4320;
const scales = [1, 0.9, 0.8, 0.7, 0.625] as const;

/** Measure whole seconds so brief upload stalls don't resize the canvas. */
export class Density {
  private tier = 0;
  private elapsed = 0;
  private frames = 0;
  private slow = 0;
  private stable = 0;
  private recovery = 12;
  private probing = false;

  update(dt: number, quiet: boolean): void {
    if (quiet || dt <= 0) {
      this.elapsed = this.frames = this.slow = this.stable = 0;
      if (quiet) {
        this.tier = 0;
        this.recovery = 12;
        this.probing = false;
      }
      return;
    }
    this.elapsed += dt;
    this.frames++;
    if (this.elapsed < 1) {
      return;
    }
    const fps = this.frames / this.elapsed;
    this.elapsed = this.frames = 0;
    // Treat partially slow windows as a fraction of a full overload.
    // Sustained 52–56 fps also needs a lower tier on a TV. Accumulate
    // slowly for small deficits, decay on recovery, ignore a single stall.
    this.slow =
      fps < 57
        ? this.slow + Math.min(1, (59 - fps) / 15)
        : Math.max(0, this.slow - 0.65);
    this.stable = fps >= 58 ? this.stable + 1 : 0;
    if (this.slow >= 2) {
      this.tier = Math.min(scales.length - 1, this.tier + 1);
      this.slow = 0;
      // Space out retries when the next tier repeatedly overloads the GPU.
      if (this.probing) {
        this.recovery = Math.min(48, this.recovery * 2);
        this.probing = false;
      }
    } else if (this.stable >= this.recovery && this.tier > 0) {
      this.tier--;
      this.stable = 0;
      this.probing = true;
    } else if (this.stable >= 8 && this.probing) {
      this.recovery = 12;
      this.probing = false;
    }
  }

  size(
    width: number,
    height: number,
    dpr: number,
    maxDimension: number
  ): { w: number; h: number } {
    const budget = Math.min(width, height) < 600 ? 3_670_016 : desktopPixels;
    const scale =
      Math.min(
        dpr,
        Math.sqrt(budget / (width * height)),
        maxDimension / Math.max(width, height)
      ) * scales[this.tier];
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    return w * h <= budget
      ? { w, h }
      : { w: Math.floor(width * scale), h: Math.floor(height * scale) };
  }
}
