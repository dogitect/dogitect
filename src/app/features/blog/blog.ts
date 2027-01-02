// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Blog index loaded from prebuilt JSON. */

import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import {
  type Signal,
  Component,
  computed,
  effect,
  inject,
  isDevMode,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { blogCategory, isBlogCard, type BlogCard } from '../../../shared/blog';
import { STATIC_PAGES } from '../../../shared/seo';
import { Seo } from '../../core/seo';

interface BlogCardView extends BlogCard {
  readonly categoriesLabel: string;
}

/** Journal index in reverse chronological order. */
@Component({
  selector: 'app-blog',
  templateUrl: './blog.html',
  styleUrl: './blog.scss',
  imports: [RouterLink, DatePipe],
})
export class Blog {
  private readonly seo = inject(Seo);
  protected readonly page: typeof STATIC_PAGES.blog = STATIC_PAGES.blog;

  private readonly index = httpResource<readonly BlogCard[]>(
    // Revalidate cached cards when a deployment changes the image paths.
    () => ({ url: 'content/blog/index.json', cache: 'no-cache' }),
    {
      defaultValue: [],
      parse: (value: unknown): readonly BlogCard[] => {
        if (!Array.isArray(value) || !value.every(isBlogCard)) {
          throw new Error('Invalid Blog index');
        }
        return isDevMode() ? value : value.filter((post) => !post.draft);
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
  protected readonly cards: Signal<readonly BlogCardView[]> = computed(
    (): readonly BlogCardView[] =>
      this.posts().map((post) => ({
        ...post,
        categoriesLabel: blogCategory(post),
      }))
  );

  constructor() {
    effect(() => {
      if (this.waiting() || this.failed()) {
        this.seo.setPendingBlogSeo();
      } else {
        this.seo.setBlogSeo(this.posts());
      }
    });
  }

  protected retry(): void {
    this.index.reload();
  }
}
