// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Insights index loaded from prebuilt JSON. */

import { httpResource } from '@angular/common/http';
import { type Signal, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DEFAULT_INSIGHT_COVER } from '../../../shared/images';
import { formatArticleDate } from '../../../shared/article-date';
import { isInsightCard, type InsightCard } from '../../../shared/content';
import { STATIC_PAGES } from '../../../shared/seo';
import { Seo } from '../../core/seo';
import { OptimizedImage } from '../../shared/optimized-image/optimized-image';

interface InsightCardView extends InsightCard {
  readonly cover: string;
  readonly dateLabel: string;
  readonly categoriesLabel: string;
}

/** Dark card index of articles. */
@Component({
  selector: 'app-insights',
  templateUrl: './insights.html',
  styleUrl: './insights.scss',
  imports: [RouterLink, OptimizedImage],
})
export class Insights {
  private readonly seo = inject(Seo);
  protected readonly page: typeof STATIC_PAGES.insights = STATIC_PAGES.insights;

  private readonly index = httpResource<readonly InsightCard[]>(
    () => 'content/insights/index.json',
    {
      defaultValue: [],
      parse: (value: unknown): readonly InsightCard[] => {
        if (!Array.isArray(value) || !value.every(isInsightCard)) {
          throw new Error('Invalid Insights index');
        }
        return value;
      },
    }
  );

  /** True until the index request settles. */
  protected readonly waiting: Signal<boolean> = computed(() => {
    const status = this.index.status();
    return status === 'idle' || status === 'loading' || status === 'reloading';
  });

  /** True when the index request failed. */
  protected readonly failed: Signal<boolean> = computed(
    () => this.index.status() === 'error'
  );

  /** Published cards. Empty while the index is missing or failed. */
  private readonly posts = computed(() =>
    this.index.hasValue() ? this.index.value() : []
  );

  /** Cards with the labels the template prints. */
  protected readonly cards: Signal<readonly InsightCardView[]> = computed(
    (): readonly InsightCardView[] =>
      this.posts().map((post) => ({
        ...post,
        cover: post.cover || DEFAULT_INSIGHT_COVER,
        dateLabel: formatArticleDate(post.date, 'month'),
        categoriesLabel: post.categories.join(' | '),
      }))
  );

  constructor() {
    this.seo.setPageSeo('insights');
  }
}
