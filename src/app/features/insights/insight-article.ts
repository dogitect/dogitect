// Copyright 2026 Leon Xia. MIT License.

import { DOCUMENT, NgOptimizedImage, ViewportScroller } from '@angular/common';
import { httpResource, type HttpResourceRef } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  signal,
  type InputSignal,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { formatArticleDate } from '../../../shared/article-date';
import type { ContentSummary } from '../../../shared/content';
import {
  type Exhibit,
  isInsightFile,
  type InsightFile,
} from '../../../shared/insight-article';
import { ASSETS_ORIGIN } from '../../../shared/images';
import { STATIC_PAGES } from '../../../shared/seo';
import { SUPPORT_NOTES } from '../../../shared/support-model';
import { ArticleProse } from '../../shared/article-prose/article-prose';
import { Seo } from '../../core/seo';
import { SITE_DATA } from '../../core/site-data';
import { NotFoundView } from '../../shared/not-found-view/not-found-view';
import { CloudCost } from './cloud-cost';
import { SupportModel } from './support-model';

/** A standalone research article at /insights/:slug. */
@Component({
  imports: [
    ArticleProse,
    NgOptimizedImage,
    NotFoundView,
    CloudCost,
    SupportModel,
  ],
  selector: 'app-insight-article',
  styleUrl: './insight-article.scss',
  templateUrl: './insight-article.html',
})
export class InsightArticle {
  private readonly site = inject(SITE_DATA);
  private readonly seo = inject(Seo);

  protected readonly slug: InputSignal<string> = input.required<string>();
  protected readonly readingProgress: WritableSignal<number> = signal(0);
  protected readonly supportNotes: typeof SUPPORT_NOTES = SUPPORT_NOTES;
  protected readonly enlarged: WritableSignal<
    { image: Exhibit; path: string } | undefined
  > = signal(undefined);
  protected readonly summary: Signal<ContentSummary | undefined> = computed(
    () => this.site.insights.find((insight) => insight.slug === this.slug())
  );
  protected readonly articlePath: Signal<string> = computed(
    () => STATIC_PAGES.insights.path + '/' + this.slug()
  );
  protected readonly pdf: Signal<string | undefined> = computed(() => {
    if (!this.article.hasValue()) {
      return undefined;
    }
    const { slug, draft, pdfSha256 } = this.article.value();
    const file = `/solutions/${slug}.pdf?v=${pdfSha256}`;
    // Never pair a new review article with an older public edition.
    if (this.site.localPdfs) {
      return this.site.localPdfs.includes(slug) ? file : undefined;
    }
    return draft || this.summary()?.draft ? undefined : ASSETS_ORIGIN + file;
  });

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
    const document = inject(DOCUMENT);
    const route = inject(ActivatedRoute);
    const viewport = inject(ViewportScroller);
    // Keep the target below the fixed navigation, including on return links.
    viewport.setOffset([0, 80]);
    inject(DestroyRef).onDestroy(() => viewport.setOffset([0, 0]));

    afterRenderEffect((onCleanup) => {
      const view = document.defaultView;
      if (!view || !this.article.hasValue()) {
        return;
      }
      const root = document.documentElement;
      let frame: number | undefined;
      const update = (): void => {
        frame = undefined;
        const range = root.scrollHeight - root.clientHeight;
        this.readingProgress.set(
          range > 0 ? Math.max(0, Math.min(1, view.scrollY / range)) : 1
        );
      };
      const schedule = (): void => {
        frame ??= view.requestAnimationFrame(update);
      };
      // Figures and expandable methods can change the reading length in place.
      const resize = view.ResizeObserver
        ? new view.ResizeObserver(schedule)
        : undefined;
      resize?.observe(document.body);
      view.addEventListener('scroll', schedule, { passive: true });
      view.addEventListener('resize', schedule);
      update();
      onCleanup(() => {
        if (frame !== undefined) {
          view.cancelAnimationFrame(frame);
        }
        resize?.disconnect();
        view.removeEventListener('scroll', schedule);
        view.removeEventListener('resize', schedule);
      });
    });

    // A cold link can arrive before the article and its fonts have laid out.
    afterRenderEffect((onCleanup) => {
      const fragment = route.snapshot.fragment;
      if (this.article.hasValue() && fragment) {
        let active = true;
        onCleanup(() => {
          active = false;
        });
        void document.fonts.ready.then(() => {
          if (active && route.snapshot.fragment === fragment) {
            viewport.scrollToAnchor(fragment, { behavior: 'instant' });
          }
        });
      }
    });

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
