// Copyright 2026 Leon Xia. MIT License.

import { isArticleDate } from './article-date';

/** One lowercase route segment shared by a source filename and its public URL. */
export function isContentSlug(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

/** Solution and article indexes include a slug and descriptive copy. */
export interface ContentSummary {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly updated?: string;
  readonly imageAlt?: string;
}

/** A case in presentation order. */
export interface SolutionCase extends ContentSummary {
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
    (!('updated' in value) || isArticleDate(value.updated)) &&
    (!('imageAlt' in value) || typeof value.imageAlt === 'string')
  );
}

/** Checks the case fields consumed by the stacked and reading layouts. */
export function isSolutionCase(value: unknown): value is SolutionCase {
  return (
    isContentSummary(value) &&
    'subtitle' in value &&
    typeof value.subtitle === 'string' &&
    'imagePath' in value &&
    typeof value.imagePath === 'string'
  );
}

/** Metadata used to resolve a published article at the edge. */
export interface InsightSummary extends ContentSummary {
  readonly date: string;
  readonly draft?: boolean;
  readonly cover?: string;
}

/** Index entry with explicit publication state and categories. */
export interface InsightCard extends InsightSummary {
  readonly categories: readonly string[];
  readonly draft: boolean;
}

/** Checks the metadata required before the Worker constructs an article response. */
export function isInsightSummary(value: unknown): value is InsightSummary {
  return (
    isContentSummary(value) &&
    'date' in value &&
    typeof value.date === 'string' &&
    (!('draft' in value) || typeof value.draft === 'boolean') &&
    (!('cover' in value) || typeof value.cover === 'string')
  );
}

/** Checks every category before the index formats it as text. */
export function isInsightCard(value: unknown): value is InsightCard {
  return (
    isInsightSummary(value) &&
    typeof value.draft === 'boolean' &&
    'categories' in value &&
    Array.isArray(value.categories) &&
    value.categories.every((item) => typeof item === 'string')
  );
}

/** Content blocks supported by the Markdown compiler and article reader. */
export type InsightBlock =
  | { readonly type: 'html'; readonly html: string }
  | { readonly type: 'image'; readonly path: string; readonly alt: string }
  | {
      readonly type: 'figma';
      readonly embedUrl: string;
      readonly title: string;
    };

/** One post as written to `/content/insights/<slug>.json`. */
export interface InsightFile extends InsightCard {
  readonly blocks: readonly InsightBlock[];
}

function isInsightBlock(value: unknown): value is InsightBlock {
  if (!value || typeof value !== 'object' || !('type' in value)) {
    return false;
  }
  switch (value.type) {
    case 'html':
      return 'html' in value && typeof value.html === 'string';
    case 'image':
      return (
        'path' in value &&
        typeof value.path === 'string' &&
        'alt' in value &&
        typeof value.alt === 'string'
      );
    case 'figma':
      return (
        'embedUrl' in value &&
        typeof value.embedUrl === 'string' &&
        'title' in value &&
        typeof value.title === 'string'
      );
    default:
      return false;
  }
}

/** Checks the full article payload before any block is rendered. */
export function isInsightFile(value: unknown): value is InsightFile {
  return (
    isInsightCard(value) &&
    'blocks' in value &&
    Array.isArray(value.blocks) &&
    value.blocks.every(isInsightBlock)
  );
}
