// Copyright 2026 Leon Xia. MIT License.

/** Diagrams are static SVG images. The browser never executes diagram source. */
export type ArticleBlock =
  | { readonly type: 'html'; readonly html: string }
  | {
      readonly type: 'mermaid';
      readonly alt: string;
      readonly width: number;
      readonly height: number;
    };

export function isArticleBlock(value: unknown): value is ArticleBlock {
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
