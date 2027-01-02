// Copyright 2026 Leon Xia. MIT License.

import { isArticleBlock, type ArticleBlock } from './blog/article-block';
import { isArticleDate } from './blog/article-date';

export const DEFAULT_BLOG_COVER = 'images/blog/default-cover.avif';

/** The index and article files share the same directory. */
export function isBlogSlug(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value !== 'index' &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
  );
}

/** An article can only refer to its own AVIFs, never another post's assets. */
export function isBlogImage(slug: string, path: unknown): path is string {
  const prefix = `images/blog/${slug}/`;
  return (
    typeof path === 'string' &&
    path.startsWith(prefix) &&
    /^[a-zA-Z0-9_-]+\.avif$/.test(path.slice(prefix.length))
  );
}

/** One index entry, without article text or diagram source. */
export interface BlogCard {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly summary: string;
  readonly date: string;
  readonly categories: readonly string[];
  readonly draft: boolean;
  readonly cover: string;
}

export function blogCategory(post: BlogCard): string {
  return post.slug === 'hello-world'
    ? 'Journal'
    : post.categories
        .filter((category) => category !== 'Engineering')
        .join(' / ') || 'Engineering';
}

export interface ArticleHeading {
  readonly id: string;
  readonly title: string;
  readonly level: 2 | 3;
}

export type BlogBlock =
  | ArticleBlock
  | { readonly type: 'image'; readonly path: string; readonly alt: string };

export interface BlogFile extends BlogCard {
  readonly headings: readonly ArticleHeading[];
  readonly blocks: readonly BlogBlock[];
}

export function isBlogCard(value: unknown): value is BlogCard {
  return (
    !!value &&
    typeof value === 'object' &&
    'slug' in value &&
    isBlogSlug(value.slug) &&
    'title' in value &&
    typeof value.title === 'string' &&
    value.title.length > 0 &&
    'description' in value &&
    typeof value.description === 'string' &&
    value.description.length > 0 &&
    'summary' in value &&
    typeof value.summary === 'string' &&
    value.summary.trim().length > 0 &&
    'date' in value &&
    isArticleDate(value.date) &&
    'draft' in value &&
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

function isHeading(value: unknown): value is ArticleHeading {
  return (
    !!value &&
    typeof value === 'object' &&
    'title' in value &&
    typeof value.title === 'string' &&
    value.title.trim() !== '' &&
    'level' in value &&
    (value.level === 2 || value.level === 3) &&
    'id' in value &&
    typeof value.id === 'string' &&
    /^user-content-section-[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(value.id)
  );
}

export function isBlogFile(value: unknown, slug: string): value is BlogFile {
  return (
    isBlogCard(value) &&
    value.slug === slug &&
    'headings' in value &&
    Array.isArray(value.headings) &&
    value.headings.every(isHeading) &&
    new Set(value.headings.map((section) => section.id)).size ===
      value.headings.length &&
    'blocks' in value &&
    Array.isArray(value.blocks) &&
    value.blocks.length > 0 &&
    value.blocks.every((block) => isBlogBlock(block, slug))
  );
}
