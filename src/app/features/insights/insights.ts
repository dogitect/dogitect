// Copyright 2026 Leon Xia. MIT License.

/**
 * @fileoverview Insights page. Desktop stacks one case per viewport.
 * Small viewports and reduced motion use a normal document flow.
 */

import {
  type Signal,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  afterRenderEffect,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { RouterLink } from '@angular/router';
import type { InsightCase } from '../../../shared/content';
import { formatArticleDate } from '../../../shared/article-date';
import { Seo } from '../../core/seo';
import { OptimizedImage } from '../../shared/optimized-image/optimized-image';
import { computeStackedCardStyles, type CardStyle } from './card-animation';
import { KeyboardScroll } from './keyboard-scroll';
import { InsightsStore } from './insights-store';
import { watchMedia } from './watch-media';
import { activeCard, setupScrollListener } from './scroll-listener';

/** Full-screen case list for the Insights page. */
@Component({
  selector: 'app-insights',
  templateUrl: './insights.html',
  styleUrl: './insights.scss',
  imports: [OptimizedImage, RouterLink],
  host: {
    '(document:keydown)': 'moveFromKey($event)',
    '(document:wheel)': 'keyboardScroll.cancel()',
    '(document:touchstart)': 'keyboardScroll.cancel()',
    '(window:resize)': 'keyboardScroll.cancel()',
  },
})
export class Insights {
  private readonly store = inject(InsightsStore);
  private readonly seo = inject(Seo);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  // A larger browser font needs more space before a fixed card can fit its text.
  private readonly compact = watchMedia(
    '(width < 768px), (width < 48rem), (height < 32rem), (width < 64rem) and (height < 40rem)',
    this.document.defaultView,
    this.destroyRef
  );
  private readonly reducedMotion = watchMedia(
    '(prefers-reduced-motion: reduce)',
    this.document.defaultView,
    this.destroyRef
  );

  protected readonly keyboardScroll: KeyboardScroll = new KeyboardScroll(
    this.document.defaultView
  );

  protected readonly readingLayout: Signal<boolean> = computed(
    () => this.compact() || this.reducedMotion()
  );
  protected readonly loading: Signal<boolean> = this.store.loading;
  protected readonly formatDate: typeof formatArticleDate = formatArticleDate;
  protected readonly loadError: Signal<string | null> = this.store.loadError;
  protected readonly cases: Signal<readonly InsightCase[]> = computed(() =>
    this.store.cases.hasValue() ? this.store.cases.value() : []
  );

  protected readonly totalCases: Signal<number> = computed(
    () => this.cases().length
  );
  private readonly position = signal(0);
  protected readonly activeIndex: Signal<number> = computed(() =>
    activeCard(this.position())
  );
  protected readonly cardStyles: Signal<readonly CardStyle[]> = computed(() =>
    computeStackedCardStyles(this.totalCases(), this.position())
  );

  constructor() {
    this.seo.setPageSeo('insights');

    afterRenderEffect((onCleanup) => {
      const view = this.document.defaultView;
      const count = this.totalCases();
      if (!view || !count || this.readingLayout()) {
        return;
      }
      const stop = setupScrollListener(view, count, (position) =>
        this.position.set(position)
      );
      onCleanup(() => {
        stop();
        this.keyboardScroll.cancel();
      });
    });
  }

  protected isNearby(index: number): boolean {
    return Math.abs(index - this.activeIndex()) <= 1;
  }

  protected retry(): void {
    this.store.retry();
  }

  protected moveFromKey(event: KeyboardEvent): void {
    if (
      !this.totalCases() ||
      this.readingLayout() ||
      event.defaultPrevented ||
      event.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      (event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          event.target.closest('a[href], button, input, select, textarea')))
    ) {
      return;
    }

    // Single-letter shortcuts must only be active within the focused region.
    if (
      /^[jk]$/i.test(event.key) &&
      !(
        event.target instanceof HTMLElement &&
        event.target.matches('.cards-viewport:focus')
      )
    ) {
      return;
    }

    let direction: 1 | -1;
    switch (event.key) {
      case 'ArrowDown':
      case 'j':
      case 'J':
        direction = 1;
        break;
      case 'ArrowUp':
      case 'k':
      case 'K':
        direction = -1;
        break;
      default:
        return;
    }

    event.preventDefault();
    if (!event.repeat) {
      this.keyboardScroll.move(direction, this.totalCases());
    }
  }
}
