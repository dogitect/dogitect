// Copyright 2026 Leon Xia. MIT License.

/**
 * @fileoverview Turns a Markdown article into card fields and render blocks.
 * The Insights build script and the content validator both use this module.
 */

import type { Root, RootContent } from 'mdast';
import {
  parseMarkdown,
  renderHtml,
  requireDate,
  requireText,
} from './article-markdown';
import {
  isContentSlug,
  type InsightBlock,
  type InsightCard,
} from '../src/shared/content';
import { DEFAULT_INSIGHT_COVER } from '../src/shared/images';

const FRONTMATTER_KEYS = new Set([
  'draft',
  'slug',
  'date',
  'title',
  'description',
  'categories',
  'cover',
]);

const FIGMA_HOSTS = new Set(['figma.com', 'www.figma.com']);
const FIGMA_KINDS = new Set([
  'design',
  'file',
  'slides',
  'board',
  'proto',
  'make',
  'site',
]);

/** Parsed article with the image dependencies needed for publication. */
export interface InsightDocument extends InsightCard {
  readonly blocks: readonly InsightBlock[];
  readonly imagePaths: readonly string[];
}

/** Normalized embed URL with a readable iframe title. */
export interface FigmaEmbed {
  readonly embedUrl: string;
  readonly title: string;
}

/** Rewrites an allowed Figma file URL into an embed URL. `file` maps to `design`. */
export function figmaEmbed(raw: string): FigmaEmbed {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new Error(`Invalid Figma URL: ${raw.trim()}`);
  }

  if (
    url.protocol !== 'https:' ||
    url.username !== '' ||
    url.password !== '' ||
    url.port !== '' ||
    !FIGMA_HOSTS.has(url.hostname)
  ) {
    throw new Error(`Figma URL is not allowed: ${raw.trim()}`);
  }

  const parts = url.pathname.split('/').filter((part) => part !== '');
  const kind = parts[0] ?? '';
  const key = parts[1] ?? '';
  if (!FIGMA_KINDS.has(kind) || !/^[A-Za-z0-9]+$/.test(key)) {
    throw new Error(`Figma URL is not allowed: ${raw.trim()}`);
  }

  const embedKind = kind === 'file' ? 'design' : kind;
  const embed = new URL(`https://embed.figma.com/${embedKind}/${key}`);
  url.searchParams.forEach((value, name) => {
    if (name !== 'embed-host') {
      embed.searchParams.append(name, value);
    }
  });
  embed.searchParams.set('embed-host', 'dogitect');
  embed.searchParams.set('theme', 'dark');
  embed.searchParams.set('footer', 'false');
  embed.searchParams.set('page-selector', 'false');
  embed.searchParams.set('hide-ui', '1');

  const name = parts.slice(2).join(' ');
  let title = 'Figma';
  if (name !== '') {
    try {
      title = decodeURIComponent(name).replace(/-/g, ' ');
    } catch {
      throw new Error(`Figma URL is not allowed: ${raw.trim()}`);
    }
  }

  return { embedUrl: embed.toString(), title };
}

/** Logical AVIF path for one post. Anything else is rejected. */
export function insightImagePath(slug: string, raw: string): string {
  let path = raw.trim();
  try {
    path = decodeURIComponent(path);
  } catch {
    throw new Error(`Invalid image path: ${raw.trim()}`);
  }
  if (path.startsWith('/')) {
    path = path.slice(1);
  }

  const prefix = `images/insights/${slug}/`;
  const name = path.startsWith(prefix) ? path.slice(prefix.length) : '';
  if (!/^[a-zA-Z0-9_-]+\.avif$/.test(name) || path.includes('..')) {
    throw new Error(
      `Image must be ${prefix}<name>.avif, received "${raw.trim()}"`
    );
  }
  return path;
}

/** Drops drafts unless local preview asked for them, then sorts newest first. */
export function postsForBuild<T extends InsightCard>(
  posts: readonly T[],
  includeDrafts: boolean
): T[] {
  const visible = includeDrafts
    ? [...posts]
    : posts.filter((post) => !post.draft);
  return visible.sort(
    (a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug)
  );
}

/** Parses one Markdown file. `filename` is the basename, including `.md`. */
export async function parseInsightMarkdown(
  filename: string,
  source: string
): Promise<InsightDocument> {
  const { data, tree } = parseMarkdown(filename, source, FRONTMATTER_KEYS);
  const slug = requireSlug(filename, data['slug']);
  if (filename !== `${slug}.md`) {
    throw new Error(`${filename}: filename must match slug "${slug}"`);
  }

  const title = requireText(filename, data, 'title');
  const description = requireText(filename, data, 'description');
  const date = requireDate(filename, data, 'date');
  const categories = requireCategories(filename, data['categories']);
  const draft = requireDraft(filename, data['draft']);
  const cover =
    data['cover'] === undefined
      ? DEFAULT_INSIGHT_COVER
      : insightImagePath(slug, requireText(filename, data, 'cover'));

  assertPlacement(filename, tree);
  const blocks = await renderBlocks(filename, slug, tree);
  const imagePaths = [
    ...(cover ? [cover] : []),
    ...blocks
      .filter(
        (block): block is Extract<InsightBlock, { type: 'image' }> =>
          block.type === 'image'
      )
      .map((block) => block.path),
  ];

  return {
    slug,
    title,
    description,
    date,
    categories,
    draft,
    cover,
    blocks,
    imagePaths,
  };
}

function requireSlug(filename: string, value: unknown): string {
  if (!isContentSlug(value)) {
    throw new Error(
      `${filename}: "slug" must be a lowercase kebab-case string`
    );
  }
  if (value === 'index') {
    throw new Error(
      `${filename}: slug "index" is reserved for the Insights index`
    );
  }
  return value;
}

function requireCategories(filename: string, value: unknown): string[] {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.some((item) => typeof item !== 'string' || item.trim() === '')
  ) {
    throw new Error(`${filename}: "categories" must list one or more labels`);
  }
  return value.map((item) => item.trim());
}

function requireDraft(filename: string, value: unknown): boolean {
  if (value === undefined) {
    return false;
  }
  if (typeof value !== 'boolean') {
    throw new Error(`${filename}: "draft" must be true or false`);
  }
  return value;
}

function assertPlacement(filename: string, tree: Root): void {
  for (const node of tree.children) {
    if (node.type === 'code' && node.lang === 'figma') {
      continue;
    }
    if (node.type === 'paragraph') {
      const images = node.children.filter((child) => child.type === 'image');
      if (images.length > 0 && images.length !== node.children.length) {
        throw new Error(`${filename}: each image must be its own paragraph`);
      }
      continue;
    }
    if (containsImage(node)) {
      throw new Error(`${filename}: each image must be its own paragraph`);
    }
    if (containsFigma(node)) {
      throw new Error(`${filename}: a Figma embed must be its own block`);
    }
  }
}

function containsImage(node: RootContent): boolean {
  if (node.type === 'image') {
    return true;
  }
  if (!('children' in node)) {
    return false;
  }
  return node.children.some((child) => containsImage(child as RootContent));
}

function containsFigma(node: RootContent): boolean {
  if (node.type === 'code' && node.lang === 'figma') {
    return true;
  }
  if (!('children' in node)) {
    return false;
  }
  return node.children.some((child) => containsFigma(child as RootContent));
}

async function renderBlocks(
  filename: string,
  slug: string,
  tree: Root
): Promise<InsightBlock[]> {
  const blocks: InsightBlock[] = [];
  let prose: RootContent[] = [];

  const flush = async (): Promise<void> => {
    const html = await renderHtml(prose);
    prose = [];
    if (html !== '') {
      blocks.push({ type: 'html', html });
    }
  };

  for (const node of tree.children) {
    if (node.type === 'code' && node.lang === 'figma') {
      await flush();
      const lines = node.value
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line !== '');
      if (lines.length !== 1) {
        throw new Error(`${filename}: a Figma embed must be a single URL`);
      }
      blocks.push({ type: 'figma', ...figmaEmbed(lines[0] ?? '') });
      continue;
    }

    if (
      node.type === 'paragraph' &&
      node.children.length > 0 &&
      node.children.every((child) => child.type === 'image')
    ) {
      await flush();
      for (const child of node.children) {
        if (child.type !== 'image') {
          continue;
        }
        blocks.push({
          type: 'image',
          path: insightImagePath(slug, child.url),
          alt: child.alt ?? '',
        });
      }
      continue;
    }

    prose.push(node);
  }

  await flush();
  return blocks;
}
