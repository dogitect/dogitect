// Copyright 2026 Leon Xia. MIT License.

import { isArticleDate } from './article-date';
import { isInsightCase, type InsightCase } from './content';
import type { ImageSize } from './images';

export interface Exhibit extends ImageSize {
  readonly type: 'exhibit';
  readonly number: number;
  readonly alt: string;
  readonly caption: string;
  readonly methods?: string;
  readonly mobile: ImageSize;
}

/** Diagrams are static SVG images. The browser never executes diagram source. */
export type InsightBlock =
  | { readonly type: 'html'; readonly html: string }
  | Exhibit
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
  readonly pdfSha256: string;
  readonly blocks: readonly InsightBlock[];
}

function isSize(value: unknown): value is ImageSize {
  return (
    !!value &&
    typeof value === 'object' &&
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
  if (
    !isSize(value) ||
    !('alt' in value) ||
    typeof value.alt !== 'string' ||
    !value.alt.trim()
  ) {
    return false;
  }
  return (
    value.type === 'mermaid' ||
    (value.type === 'exhibit' &&
      'number' in value &&
      typeof value.number === 'number' &&
      Number.isSafeInteger(value.number) &&
      value.number > 0 &&
      'caption' in value &&
      typeof value.caption === 'string' &&
      value.caption.trim() !== '' &&
      (!('methods' in value) ||
        (typeof value.methods === 'string' && value.methods.trim() !== '')) &&
      'mobile' in value &&
      isSize(value.mobile))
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
    'pdfSha256' in value &&
    typeof value.pdfSha256 === 'string' &&
    /^[a-f0-9]{64}$/.test(value.pdfSha256) &&
    'blocks' in value &&
    Array.isArray(value.blocks) &&
    value.blocks.every(isBlock) &&
    value.blocks.some((block) => block.type === 'html')
  );
}
