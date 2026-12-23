// Copyright 2026 Leon Xia. MIT License.

import { activeCard, stackPosition } from './scroll-listener';

const KEYBOARD_SCROLL_MS = 680;
const KEYBOARD_PAUSE_MS = 30;

/** Scrolls the stack by one case, yielding to direct touch or wheel input. */
export class KeyboardScroll {
  private frame: number | null = null;
  private availableAt = 0;
  constructor(private readonly view: Window | null) {}

  move(direction: 1 | -1, count: number): void {
    const view = this.view;
    if (!view) {
      return;
    }
    const now = view.performance.now();
    if (this.frame !== null || now < this.availableAt) {
      return;
    }

    const from = view.scrollY;
    const height = view.innerHeight;
    const current = activeCard(stackPosition(from, height, count));
    const next = Math.min(Math.max(current + direction, 0), count - 1);
    const distance = next * height - from;
    if (Math.abs(distance) <= 1) {
      return;
    }

    // Drive the same scroll position the card stack uses for mouse and touch.
    const animate = (time: number): void => {
      const progress = Math.min(
        Math.max((time - now) / KEYBOARD_SCROLL_MS, 0),
        1
      );
      const eased = progress * progress * (3 - 2 * progress);
      view.scrollTo({ top: from + distance * eased, behavior: 'instant' });

      if (progress < 1) {
        this.frame = view.requestAnimationFrame(animate);
      } else {
        this.frame = null;
        this.availableAt = view.performance.now() + KEYBOARD_PAUSE_MS;
      }
    };
    this.frame = view.requestAnimationFrame(animate);
  }

  cancel(): void {
    if (this.frame !== null) {
      this.view?.cancelAnimationFrame(this.frame);
      this.frame = null;
    }
  }
}
