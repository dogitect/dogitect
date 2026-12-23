// Copyright 2026 Leon Xia. MIT License.

import { DOCUMENT } from '@angular/common';
import { inject, Service } from '@angular/core';
import { SITE_ORIGIN, type DocumentMeta } from '../../shared/seo';

/** Records resolved pages only, including articles with asynchronous titles. */
@Service()
export class PageViews {
  private readonly document = inject(DOCUMENT);
  private previous: string | undefined;

  record(page: DocumentMeta | null): void {
    if (!page) {
      // Unknown paths can contain private information. Never send them as referrers.
      this.previous = '';
      return;
    }
    const window = this.document.defaultView;
    if (!window || !('gtag' in window) || typeof window.gtag !== 'function') {
      return;
    }
    const location = SITE_ORIGIN + page.canonicalPath;
    if (location === this.previous) {
      return;
    }
    window.gtag('event', 'page_view', {
      page_title: page.title,
      page_location: location,
      page_referrer: this.previous ?? this.referrerOrigin(),
    });
    this.previous = location;
  }

  private referrerOrigin(): string {
    const referrer = this.document.referrer;
    return referrer ? new URL(referrer).origin : '';
  }
}
