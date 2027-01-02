// Copyright 2026 Leon Xia. MIT License.

import { inject, Service } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { DOCUMENT } from '@angular/common';
import {
  blogIndexMeta,
  detailMeta,
  blogLoadingTitle,
  blogPostMeta,
  breadcrumbSchema,
  metaTags,
  SITE_ORIGIN,
  staticMeta,
  type DocumentMeta,
  type PageKey,
} from '../../shared/seo';
import type { BlogCard } from '../../shared/blog';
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
      staticMeta(key, this.document.location.pathname),
      key !== 'notFound'
    );
  }

  setProjectSeo(slug: string): void {
    this.setDetailSeo('projects', slug);
  }

  setInsightSeo(slug: string): void {
    this.setDetailSeo('insights', slug);
  }

  private setDetailSeo(section: 'projects' | 'insights', slug: string): void {
    const page = detailMeta(section, slug);
    if (page) {
      this.apply(page);
    } else {
      this.setPageSeo('notFound');
    }
  }

  /** Keep a matching Worker response, but never carry over a different page. */
  setPendingBlogSeo(slug?: string): void {
    const blog = staticMeta('blog');
    const path = slug ? blog.canonicalPath + '/' + slug : blog.canonicalPath;
    const current = this.document.querySelector('link[rel="canonical"]');
    if (current?.getAttribute('href') === SITE_ORIGIN + path) {
      return;
    }
    // Pending and retryable states must not count as a resolved page view.
    this.updateHead(
      slug
        ? {
            ...blog,
            title: blogLoadingTitle(slug),
            canonicalPath: path,
            breadcrumbs: undefined,
          }
        : blog
    );
  }

  setBlogSeo(posts: readonly BlogCard[]): void {
    this.apply(blogIndexMeta(posts));
  }

  setBlogPostSeo(post: BlogCard): void {
    this.apply(blogPostMeta(post, this.data.sizes), !post.draft);
  }

  private apply(page: DocumentMeta, track = true): void {
    this.updateHead(page);
    this.views.record(track ? page : null);
  }

  private updateHead(page: DocumentMeta): void {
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
