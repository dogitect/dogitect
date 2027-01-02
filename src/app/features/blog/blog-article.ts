// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview One article loaded from prebuilt JSON. */

import { DatePipe, NgOptimizedImage } from '@angular/common';
import { HttpErrorResponse, httpResource } from '@angular/common/http';
import {
  type InputSignal,
  type Signal,
  Component,
  computed,
  effect,
  inject,
  input,
  isDevMode,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ReaderOutline,
  readerPath,
  readerScroll,
} from '../../shared/reader-outline/reader-outline';
import type { Scroll } from '@angular/router';
import { ImageUrls } from '../../core/image-urls';
import {
  blogCategory,
  isBlogSlug,
  isBlogFile,
  type BlogFile,
} from '../../../shared/blog';
import { ogImageUrl, STATIC_PAGES } from '../../../shared/seo';
import { Seo } from '../../core/seo';
import { SITE_DATA } from '../../core/site-data';
import { NotFoundView } from '../../shared/not-found-view/not-found-view';
import { OptimizedImage } from '../../shared/optimized-image/optimized-image';
import { ArticleProse } from './article-prose/article-prose';

type ArticlePhase = 'waiting' | 'missing' | 'failed' | 'ready';

/** Reading view for one article. */
@Component({
  selector: 'app-blog-article',
  templateUrl: './blog-article.html',
  styleUrl: './blog-article.scss',
  imports: [
    ReaderOutline,
    ArticleProse,
    DatePipe,
    NgOptimizedImage,
    OptimizedImage,
    NotFoundView,
    RouterLink,
  ],
})
export class BlogArticle {
  private readonly seo = inject(Seo);
  protected readonly images: ImageUrls = inject(ImageUrls);
  private readonly sizes = inject(SITE_DATA).sizes;

  /** Route param. Undefined until the router binds it. */
  protected readonly slug: InputSignal<string | undefined> = input<string>();

  protected readonly articlePath: Signal<string> = readerPath(
    () => STATIC_PAGES.blog.path + '/' + this.slug()
  );

  private readonly article = httpResource<BlogFile>(
    () => {
      const slug = this.slug();
      if (!isBlogSlug(slug)) {
        return undefined;
      }
      return { url: `content/blog/${slug}.json`, cache: 'no-cache' };
    },
    {
      parse: (value: unknown): BlogFile => {
        const slug = this.slug();
        if (!slug || !isBlogFile(value, slug)) {
          throw new Error('Invalid article');
        }
        return value;
      },
    }
  );

  /** Waiting keeps the previous note from flashing a 404 during navigation. */
  protected readonly phase: Signal<ArticlePhase> = computed(
    (): ArticlePhase => {
      const slug = this.slug();
      if (slug === undefined) {
        return 'waiting';
      }
      if (!isBlogSlug(slug)) {
        return 'missing';
      }
      const status = this.article.status();
      if (status === 'error') {
        const error = this.article.error();
        return error instanceof HttpErrorResponse && error.status === 404
          ? 'missing'
          : 'failed';
      }
      if (status === 'resolved' || status === 'local') {
        return this.article.hasValue() &&
          this.article.value().draft &&
          !isDevMode()
          ? 'missing'
          : 'ready';
      }
      return 'waiting';
    }
  );

  protected readonly post: Signal<BlogFile | undefined> = computed(() =>
    this.phase() === 'ready' && this.article.hasValue()
      ? this.article.value()
      : undefined
  );

  protected readonly navigation: Signal<Scroll | undefined> = readerScroll();
  protected readonly category: Signal<string> = computed(() => {
    const post = this.post();
    return post ? blogCategory(post) : '';
  });

  constructor() {
    effect(() => {
      const slug = this.slug();
      const post = this.post();
      if (post) {
        this.seo.setBlogPostSeo(post);
      } else if (this.phase() === 'missing') {
        this.seo.setPageSeo('notFound');
      } else if (isBlogSlug(slug)) {
        this.seo.setPendingBlogSeo(slug);
      }
    });
  }

  /** Preserve the entire figure, including labels at the edges of screenshots. */
  protected imageRatio(path: string): string {
    const size = this.sizes[ogImageUrl(path)];
    return size ? `${size.width} / ${size.height}` : '16 / 9';
  }

  protected retry(): void {
    this.article.reload();
  }
}
