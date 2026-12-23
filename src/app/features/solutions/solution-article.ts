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
import { ASSETS_ORIGIN } from '../../../shared/images';
import {
  isSolutionFile,
  type SolutionFile,
} from '../../../shared/solution-article';
import { STATIC_PAGES } from '../../../shared/seo';
import { ArticleProse } from '../../shared/article-prose/article-prose';
import { Seo } from '../../core/seo';
import { SITE_DATA } from '../../core/site-data';
import { NotFoundView } from '../../shared/not-found-view/not-found-view';
import { OptimizedImage } from '../../shared/optimized-image/optimized-image';

/** A standalone reference architecture at /solutions/:slug. */
@Component({
  imports: [ArticleProse, NgOptimizedImage, OptimizedImage, NotFoundView],
  selector: 'app-solution-article',
  styleUrl: './solution-article.scss',
  templateUrl: './solution-article.html',
})
export class SolutionArticle {
  private readonly solutions = inject(SITE_DATA).solutions;
  private readonly seo = inject(Seo);

  protected readonly slug: InputSignal<string> = input.required<string>();
  protected readonly summary: Signal<ContentSummary | undefined> = computed(
    () => this.solutions.find((solution) => solution.slug === this.slug())
  );
  protected readonly articlePath: Signal<string> = computed(
    () => STATIC_PAGES.solutions.path + '/' + this.slug()
  );
  protected readonly pdf: Signal<string> = computed(
    () => `${ASSETS_ORIGIN}/solutions/${this.slug()}.pdf`
  );

  // The shell index distinguishes an unknown URL from a failed article request.
  protected readonly article: HttpResourceRef<SolutionFile | undefined> =
    httpResource(
      () =>
        this.summary()
          ? `content/solutions/${this.slug()}/article.json`
          : undefined,
      {
        parse: (value: unknown): SolutionFile => {
          if (!isSolutionFile(value, this.slug())) {
            throw new Error('Invalid solution article');
          }
          return value;
        },
      }
    );

  protected readonly updatedLabel: Signal<string> = computed(() =>
    this.article.hasValue()
      ? formatArticleDate(this.article.value().updated, 'day')
      : ''
  );

  constructor() {
    effect(() => {
      const summary = this.summary();
      if (summary) {
        this.seo.setCaseSeo(summary);
      } else {
        this.seo.setPageSeo('notFound');
      }
    });
  }
}
