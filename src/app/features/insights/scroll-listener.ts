// Copyright 2026 Leon Xia. MIT License.

/** Clamp before splitting the position so overscroll cannot reveal another case. */
export function stackPosition(
  top: number,
  height: number,
  count: number
): number {
  return height > 0 ? Math.max(0, Math.min(top / height, count - 1)) : 0;
}

/** At exactly halfway the outgoing case still owns focus and pointer events. */
export function activeCard(position: number): number {
  const base = Math.floor(position);
  return position - base > 0.5 ? base + 1 : base;
}

/** Keep sampling until a frame is stable, including the end of a momentum scroll. */
export function setupScrollListener(
  view: Window,
  count: number,
  publish: (position: number) => void
): () => void {
  let frame: number | null = null;
  let lastPosition: number | undefined;
  function schedule(): void {
    frame ??= view.requestAnimationFrame(update);
  }
  function update(): void {
    frame = null;
    const position = stackPosition(view.scrollY, view.innerHeight, count);
    if (position !== lastPosition) {
      lastPosition = position;
      publish(position);
      schedule();
    }
  }
  view.addEventListener('scroll', schedule, { passive: true });
  view.addEventListener('scrollend', schedule, { passive: true });
  view.addEventListener('resize', schedule);
  update();
  return () => {
    if (frame !== null) {
      view.cancelAnimationFrame(frame);
    }
    view.removeEventListener('scroll', schedule);
    view.removeEventListener('scrollend', schedule);
    view.removeEventListener('resize', schedule);
  };
}
