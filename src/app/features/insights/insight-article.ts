// Copyright 2026 Leon Xia. MIT License.

import { NgOptimizedImage } from '@angular/common';
import { httpResource, type HttpResourceRef } from '@angular/common/http';
import {
  Component,
  computed,
  effect,
  inject,
  input,
  type InputSignal,
  type Signal,
} from '@angular/core';
import { formatArticleDate } from '../../../shared/article-date';
import type { ContentSummary } from '../../../shared/content';
import {
  isInsightFile,
  type InsightFile,
} from '../../../shared/insight-article';
import { ASSETS_ORIGIN } from '../../../shared/images';
import { STATIC_PAGES } from '../../../shared/seo';
import { ArticleProse } from '../../shared/article-prose/article-prose';
import { Seo } from '../../core/seo';
import { SITE_DATA } from '../../core/site-data';
import { NotFoundView } from '../../shared/not-found-view/not-found-view';
import { OptimizedImage } from '../../shared/optimized-image/optimized-image';

/** A standalone reference architecture at /insights/:slug. */
@Component({
  imports: [ArticleProse, NgOptimizedImage, OptimizedImage, NotFoundView],
  selector: 'app-insight-article',
  styleUrl: './insight-article.scss',
  templateUrl: './insight-article.html',
})
export class InsightArticle {
  private readonly insights = inject(SITE_DATA).insights;
  private readonly seo = inject(Seo);

  protected readonly slug: InputSignal<string> = input.required<string>();
  protected readonly summary: Signal<ContentSummary | undefined> = computed(
    () => this.insights.find((insight) => insight.slug === this.slug())
  );
  protected readonly articlePath: Signal<string> = computed(
    () => STATIC_PAGES.insights.path + '/' + this.slug()
  );
  protected readonly pdf: Signal<string> = computed(
    () => `${ASSETS_ORIGIN}/solutions/${this.slug()}.pdf`
  );

  // The shell index distinguishes an unknown URL from a failed article request.
  protected readonly article: HttpResourceRef<InsightFile | undefined> =
    httpResource(
      () =>
        this.summary()
          ? `content/insights/${this.slug()}/article.json`
          : undefined,
      {
        parse: (value: unknown): InsightFile => {
          if (!isInsightFile(value, this.slug())) {
            throw new Error('Invalid insight article');
          }
          return value;
        },
      }
    );

  protected readonly updatedLabel: Signal<string> = computed(() =>
    this.article.hasValue()
      ? formatArticleDate(this.article.value().updated)
      : ''
  );

  constructor() {
    effect(() => {
      const summary = this.summary();
      if (summary) {
        this.seo.setInsightArticleSeo(summary);
      } else {
        this.seo.setPageSeo('notFound');
      }
    });
  }
}
