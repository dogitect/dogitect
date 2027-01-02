// Copyright 2027 Leon Xia. MIT License.

import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  effect,
  inject,
  input,
  type InputSignal,
  type Signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ReaderOutline,
  readerPath,
  readerScroll,
} from '../../shared/reader-outline/reader-outline';
import type { Scroll } from '@angular/router';
import type { ArticleHeading } from '../../../shared/blog';
import {
  reportHeadings,
  INSIGHTS,
  type Insight as Report,
} from '../../../shared/insights';
import { Seo } from '../../core/seo';
import { NotFoundView } from '../../shared/not-found-view/not-found-view';
import { EXCERPTS, type Excerpt } from '../../../shared/excerpts';

@Component({
  imports: [ReaderOutline, DatePipe, RouterLink, NotFoundView],
  selector: 'app-insight',
  styleUrl: './insight.scss',
  templateUrl: './insight.html',
})
export class Insight {
  protected readonly slug: InputSignal<string> = input.required<string>();
  protected readonly report: Signal<Report | undefined> = computed(() =>
    INSIGHTS.find((report) => report.slug === this.slug())
  );
  protected readonly extract: Signal<Excerpt | undefined> = computed(() => {
    const report = this.report();
    return report ? EXCERPTS[report.slug] : undefined;
  });

  protected readonly articlePath: Signal<string> = readerPath(
    () => '/insights/' + this.slug()
  );
  protected readonly navigation: Signal<Scroll | undefined> = readerScroll();
  protected readonly headings: Signal<readonly ArticleHeading[]> = computed(
    () => reportHeadings(!!this.extract()?.note)
  );
  constructor() {
    const seo = inject(Seo);
    effect(() => seo.setInsightSeo(this.slug()));
  }
}
