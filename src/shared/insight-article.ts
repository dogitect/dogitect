// Copyright 2026 Leon Xia. MIT License.

import { isArticleDate } from './article-date';
import { isInsightCase, type InsightCase } from './content';

/** Diagrams are static SVG images. The browser never executes diagram source. */
export type InsightBlock =
  | { readonly type: 'html'; readonly html: string }
  | {
      readonly type: 'mermaid';
      readonly alt: string;
      readonly width: number;
      readonly height: number;
    };

/** Complete article payload served from the static content directory. */
export interface InsightFile extends InsightCase {
  readonly updated: string;
  readonly imageAlt: string;
  readonly blocks: readonly InsightBlock[];
}

function isBlock(value: unknown): value is InsightBlock {
  if (!value || typeof value !== 'object' || !('type' in value)) {
    return false;
  }
  if (value.type === 'html') {
    return (
      'html' in value &&
      typeof value.html === 'string' &&
      value.html.trim() !== ''
    );
  }
  return (
    value.type === 'mermaid' &&
    'alt' in value &&
    typeof value.alt === 'string' &&
    value.alt.trim() !== '' &&
    'width' in value &&
    typeof value.width === 'number' &&
    Number.isFinite(value.width) &&
    value.width > 0 &&
    'height' in value &&
    typeof value.height === 'number' &&
    Number.isFinite(value.height) &&
    value.height > 0
  );
}

/** Reject incomplete data and responses meant for a different route. */
export function isInsightFile(
  value: unknown,
  slug: string
): value is InsightFile {
  return (
    isInsightCase(value) &&
    value.slug === slug &&
    'updated' in value &&
    isArticleDate(value.updated) &&
    'imageAlt' in value &&
    typeof value.imageAlt === 'string' &&
    value.imageAlt.trim() !== '' &&
    'blocks' in value &&
    Array.isArray(value.blocks) &&
    value.blocks.every(isBlock) &&
    value.blocks.some((block) => block.type === 'html')
  );
}
