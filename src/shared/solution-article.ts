// Copyright 2026 Leon Xia. MIT License.

import { isArticleDate } from './article-date';
import { isSolutionCase, type SolutionCase } from './content';

/** Diagrams are static SVG images. The browser never executes diagram source. */
export type SolutionBlock =
  | { readonly type: 'html'; readonly html: string }
  | {
      readonly type: 'mermaid';
      readonly alt: string;
      readonly width: number;
      readonly height: number;
    };

/** Only the selected solution loads its full article. */
export interface SolutionFile extends SolutionCase {
  readonly updated: string;
  readonly imageAlt: string;
  readonly blocks: readonly SolutionBlock[];
}

function isBlock(value: unknown): value is SolutionBlock {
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
export function isSolutionFile(
  value: unknown,
  slug: string
): value is SolutionFile {
  return (
    isSolutionCase(value) &&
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
