// Copyright 2026 Leon Xia. MIT License.

import { isArticleBlock, type ArticleBlock } from './article-block';
import { isArticleDate } from './article-date';
import {
  isContentSlug,
  isContentSummary,
  type ContentSummary,
} from './content';

/** Saved links and original AVIF keys predate the separate Blog section. */
export const LEGACY_POST_SLUG = 'hello-world';
export const DEFAULT_BLOG_COVER = 'images/insights/default-cover.avif';

/** The index and article files share the same directory. */
export function isBlogSlug(value: unknown): value is string {
  return isContentSlug(value) && value !== 'index';
}

/** An article can only refer to its own AVIFs, never another post's assets. */
export function isBlogImage(slug: string, path: unknown): path is string {
  const prefix = `images/insights/${slug}/`;
  return (
    typeof path === 'string' &&
    path.startsWith(prefix) &&
    /^[a-zA-Z0-9_-]+\.avif$/.test(path.slice(prefix.length))
  );
}

/** One index entry, without article text or diagram source. */
export interface BlogCard extends ContentSummary {
  readonly date: string;
  readonly categories: readonly string[];
  readonly draft: boolean;
  readonly cover: string;
}

export type BlogBlock =
  | ArticleBlock
  | { readonly type: 'image'; readonly path: string; readonly alt: string };

export interface BlogFile extends BlogCard {
  readonly blocks: readonly BlogBlock[];
}

export function isBlogCard(value: unknown): value is BlogCard {
  return (
    isContentSummary(value) &&
    isBlogSlug(value.slug) &&
    'date' in value &&
    isArticleDate(value.date) &&
    typeof value.draft === 'boolean' &&
    'cover' in value &&
    (value.cover === DEFAULT_BLOG_COVER ||
      isBlogImage(value.slug, value.cover)) &&
    'categories' in value &&
    Array.isArray(value.categories) &&
    value.categories.length > 0 &&
    value.categories.every(
      (label) => typeof label === 'string' && label.trim() !== ''
    )
  );
}

function isBlogBlock(value: unknown, slug: string): value is BlogBlock {
  return (
    isArticleBlock(value) ||
    (!!value &&
      typeof value === 'object' &&
      'type' in value &&
      value.type === 'image' &&
      'path' in value &&
      isBlogImage(slug, value.path) &&
      'alt' in value &&
      typeof value.alt === 'string')
  );
}

export function isBlogFile(value: unknown, slug: string): value is BlogFile {
  return (
    isBlogCard(value) &&
    value.slug === slug &&
    'blocks' in value &&
    Array.isArray(value.blocks) &&
    value.blocks.length > 0 &&
    value.blocks.every((block) => isBlogBlock(block, slug))
  );
}
