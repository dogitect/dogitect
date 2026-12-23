// Copyright 2026 Leon Xia. MIT License.

import {
  Component,
  computed,
  inject,
  input,
  type InputSignal,
  type Signal,
} from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { createArticleSanitizer } from './article-html';

/** Render one precompiled Markdown block, preserving GFM footnotes and task markers. */
@Component({
  selector: 'app-article-prose',
  template: '<div class="article-prose" [innerHTML]="content()"></div>',
  styles: ':host { display: block; }',
})
export class ArticleProse {
  readonly html: InputSignal<string> = input.required<string>();
  readonly path: InputSignal<string> = input.required<string>();
  private readonly sanitizer = inject(DomSanitizer);
  private readonly purify = createArticleSanitizer(this.path);
  protected readonly content: Signal<SafeHtml | string> = computed(() => {
    if (!this.purify.isSupported) {
      return '';
    }
    // Angular strips generated fragment IDs. Trust only DOMPurify's filtered output.
    return this.sanitizer.bypassSecurityTrustHtml(
      this.purify.sanitize(this.html())
    );
  });
}
