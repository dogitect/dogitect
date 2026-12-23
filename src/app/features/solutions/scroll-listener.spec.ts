// Copyright 2026 Leon Xia. MIT License.

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  activeCard,
  setupScrollListener,
  stackPosition,
} from './scroll-listener';
import { computeStackedCardStyles } from './card-animation';

describe('setupScrollListener', () => {
  const frames: FrameRequestCallback[] = [];
  let scrollY = 0;
  let stop: (() => void) | undefined;

  afterEach(() => {
    stop?.();
    frames.length = 0;
    vi.unstubAllGlobals();
  });

  function listen(onPosition: (position: number) => void): void {
    scrollY = 0;
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) =>
      frames.push(cb)
    );
    vi.stubGlobal('cancelAnimationFrame', (id: number) =>
      frames.splice(id - 1, 1)
    );
    vi.stubGlobal('innerHeight', 100);
    vi.stubGlobal('scrollY', 0);
    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      get: () => scrollY,
    });
    stop = setupScrollListener(window, 4, onPosition);
    flush();
  }

  function flush(): void {
    frames.shift()?.(0);
  }

  it('follows a fling that lands while the previous frame is rendering', () => {
    const positions: number[] = [];
    listen((position) => {
      positions.push(position);
      if (position === 1) {
        scrollY = 300;
      }
    });
    scrollY = 100;
    window.dispatchEvent(new Event('scroll'));
    flush();
    expect(positions.at(-1)).toBe(1);
    flush();
    expect(positions.at(-1)).toBe(3);
    flush();
    expect(frames).toHaveLength(0);
  });

  it('syncs to the resting position when scrolling ends', () => {
    const publish = vi.fn();
    listen(publish);
    scrollY = 250;
    window.dispatchEvent(new Event('scrollend'));
    flush();
    expect(publish).toHaveBeenLastCalledWith(2.5);
    flush();
    expect(frames).toHaveLength(0);
  });

  it('recalculates the visible case after resize and stops when disposed', () => {
    const publish = vi.fn();
    listen(publish);
    scrollY = 100;
    vi.stubGlobal('innerHeight', 200);
    window.dispatchEvent(new Event('resize'));
    flush();
    expect(publish).toHaveBeenLastCalledWith(0.5);
    stop?.();
    window.dispatchEvent(new Event('scroll'));
    expect(frames).toHaveLength(0);
  });

  it('clamps overscroll before deriving card styles', () => {
    const top = stackPosition(-1, 2000, 3);
    expect(top).toBe(0);
    expect(computeStackedCardStyles(3, top)[1]?.transform).toBe(
      'translateY(100%)'
    );
    expect(stackPosition(4001, 2000, 3)).toBe(2);
    expect(stackPosition(100, 0, 3)).toBe(0);
  });

  it('hands off the indicator just past halfway, including subpixel movements', () => {
    expect(activeCard(stackPosition(1000, 2000, 3))).toBe(0);
    expect(activeCard(stackPosition(1001, 2000, 3))).toBe(1);
  });
});
