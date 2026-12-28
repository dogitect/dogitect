// Copyright 2026 Leon Xia. MIT License.

import { isArticleDate } from './article-date';

/** One lowercase route segment shared by a source filename and its public URL. */
export function isContentSlug(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

/** Article indexes include a slug and descriptive copy. */
export interface ContentSummary {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly draft?: boolean;
  readonly updated?: string;
  readonly imageAlt?: string;
  readonly author?: string;
  readonly seoTitle?: string;
  readonly social?: { readonly title: string; readonly description: string };
}

/** A case in presentation order. */
export interface InsightCase extends ContentSummary {
  readonly subtitle: string;
  readonly imagePath: string;
}

/** Validates the common fields used in structured data and links. */
export function isContentSummary(value: unknown): value is ContentSummary {
  return (
    !!value &&
    typeof value === 'object' &&
    'slug' in value &&
    isContentSlug(value.slug) &&
    'title' in value &&
    typeof value.title === 'string' &&
    value.title.length > 0 &&
    'description' in value &&
    typeof value.description === 'string' &&
    value.description.length > 0 &&
    (!('draft' in value) || typeof value.draft === 'boolean') &&
    (!('updated' in value) || isArticleDate(value.updated)) &&
    (!('imageAlt' in value) || typeof value.imageAlt === 'string') &&
    (!('author' in value) || typeof value.author === 'string') &&
    (!('seoTitle' in value) || typeof value.seoTitle === 'string') &&
    (!('social' in value) ||
      (!!value.social &&
        typeof value.social === 'object' &&
        'title' in value.social &&
        typeof value.social.title === 'string' &&
        'description' in value.social &&
        typeof value.social.description === 'string'))
  );
}

/** Checks the case fields consumed by the stacked and reading layouts. */
export function isInsightCase(value: unknown): value is InsightCase {
  return (
    isContentSummary(value) &&
    'subtitle' in value &&
    typeof value.subtitle === 'string' &&
    'imagePath' in value &&
    typeof value.imagePath === 'string'
  );
}
