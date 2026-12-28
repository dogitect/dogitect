// Copyright 2026 Leon Xia. MIT License.

import { inject, Service } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { DOCUMENT } from '@angular/common';
import {
  blogIndexMeta,
  blogPostMeta,
  breadcrumbSchema,
  detailMeta,
  metaTags,
  SITE_ORIGIN,
  staticMeta,
  type DocumentMeta,
  type PageKey,
} from '../../shared/seo';
import type { BlogCard } from '../../shared/blog';
import type { ContentSummary } from '../../shared/content';
import { PageViews } from './page-view';
import { SITE_DATA } from './site-data';

/** Keeps the document head in sync with client-side navigation. */
@Service()
export class Seo {
  private readonly views = inject(PageViews);
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);
  private readonly document = inject(DOCUMENT);
  private readonly data = inject(SITE_DATA);

  setPageSeo(key: PageKey): void {
    this.apply(
      staticMeta(key, this.document.location.pathname, this.data.insights),
      key !== 'notFound'
    );
  }

  setInsightArticleSeo(entry: ContentSummary): void {
    this.apply(detailMeta(entry), !entry.draft);
  }

  setBlogSeo(posts: readonly BlogCard[]): void {
    this.apply(blogIndexMeta(posts));
  }

  setBlogPostSeo(post: BlogCard): void {
    this.apply(blogPostMeta(post), !post.draft);
  }

  private apply(page: DocumentMeta, track = true): void {
    this.title.setTitle(page.title);
    for (const [attr, key, content] of metaTags(page, this.data.sizes)) {
      if (content) {
        this.meta.updateTag({ [attr]: key, content });
      } else {
        this.meta.removeTag(`${attr}="${key}"`);
      }
    }
    const link =
      this.document.querySelector('link[rel="canonical"]') ??
      this.document.head.appendChild(this.document.createElement('link'));
    link.setAttribute('rel', 'canonical');
    link.setAttribute('href', SITE_ORIGIN + page.canonicalPath);

    this.setSchema('breadcrumb-jsonld', breadcrumbSchema(page.breadcrumbs));
    this.setSchema('page-specific-jsonld', page.schema);
    this.views.record(track ? page : null);
  }

  private setSchema(id: string, schema: object | undefined): void {
    const existing = this.document.getElementById(id);
    if (!schema) {
      existing?.remove();
      return;
    }
    const script = existing ?? this.document.createElement('script');
    script.id = id;
    script.setAttribute('type', 'application/ld+json');
    script.textContent = JSON.stringify(schema);
    if (!existing) {
      this.document.head.appendChild(script);
    }
  }
}
