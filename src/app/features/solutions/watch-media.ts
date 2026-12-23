// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Media query subscriptions for the solution layouts. */

import { signal } from '@angular/core';
import type { DestroyRef, Signal } from '@angular/core';

/** Follow the media query until the solution view is removed. */
export function watchMedia(
  query: string,
  view: Window | null,
  destroyRef: DestroyRef
): Signal<boolean> {
  const media = view?.matchMedia?.(query);
  const matches = signal(media?.matches ?? false);
  if (media) {
    const update = (event: MediaQueryListEvent): void =>
      matches.set(event.matches);
    media.addEventListener('change', update);
    destroyRef.onDestroy(() => media.removeEventListener('change', update));
  }
  return matches.asReadonly();
}
