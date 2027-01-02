// Copyright 2026 Leon Xia. MIT License.

/**
 * @fileoverview Turns a Markdown article into card fields and render blocks.
 * The Blog build script and the content validator both use this module.
 */

import type { Code, Image, Paragraph, Root, RootContent } from 'mdast';
import {
  markSections,
  parseMarkdown,
  renderProse,
  renderDiagram,
  requireDate,
  requireText,
} from './article-markdown';
import {
  DEFAULT_BLOG_COVER,
  isBlogImage,
  isBlogSlug,
  type BlogBlock,
  type BlogCard,
  type BlogFile,
} from '../../src/shared/blog';

const FRONTMATTER_KEYS = new Set([
  'draft',
  'slug',
  'date',
  'title',
  'description',
  'summary',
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
export interface BlogDocument extends BlogFile {
  readonly imagePaths: readonly string[];
  readonly diagrams: ReadonlyMap<number, string>;
}

/** Keep the original file link. The current site disallows framed content. */
function figmaLink(raw: string): Paragraph {
  if (!/^\S+$/.test(raw.trim())) {
    throw new Error('A Figma block must contain a single URL');
  }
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

  const name = parts.slice(2).join(' ');
  let title = 'Figma';
  if (name !== '') {
    try {
      title = decodeURIComponent(name).replace(/-/g, ' ');
    } catch {
      throw new Error(`Figma URL is not allowed: ${raw.trim()}`);
    }
  }

  return {
    type: 'paragraph',
    children: [
      {
        type: 'link',
        url: url.href,
        children: [
          {
            type: 'text',
            value: title === 'Figma' ? 'Open in Figma' : title + ' on Figma',
          },
        ],
      },
    ],
  };
}

/** Logical AVIF path for one post. Anything else is rejected. */
export function blogImagePath(slug: string, raw: string): string {
  let path = raw.trim();
  try {
    path = decodeURIComponent(path);
  } catch {
    throw new Error(`Invalid image path: ${raw.trim()}`);
  }
  if (path.startsWith('/')) {
    path = path.slice(1);
  }

  if (!isBlogImage(slug, path)) {
    throw new Error(
      `Image must be images/blog/${slug}/<name>.avif, received "${raw.trim()}"`
    );
  }
  return path;
}

/** Drops drafts unless local preview asked for them, then sorts newest first. */
export function postsForBuild<T extends BlogCard>(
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
export async function parseBlogMarkdown(
  filename: string,
  source: string
): Promise<BlogDocument> {
  const { data, tree } = parseMarkdown(filename, source, FRONTMATTER_KEYS);
  const slug = requireSlug(filename, data['slug']);
  if (filename !== `${slug}.md`) {
    throw new Error(`${filename}: filename must match slug "${slug}"`);
  }

  const title = requireText(filename, data, 'title');
  const description = requireText(filename, data, 'description');
  const summary =
    data['summary'] === undefined
      ? description
      : requireText(filename, data, 'summary');
  const date = requireDate(filename, data, 'date');
  const categories = requireCategories(filename, data['categories']);
  const draft = requireDraft(filename, data['draft']);
  const cover =
    data['cover'] === undefined
      ? DEFAULT_BLOG_COVER
      : blogImagePath(slug, requireText(filename, data, 'cover'));

  const headings = markSections(tree);
  const { blocks, diagrams } = await renderBlocks(filename, slug, tree);
  if (!blocks.length) {
    throw new Error(filename + ': missing article body');
  }
  const imagePaths = [
    cover,
    ...blocks
      .filter((block) => block.type === 'image')
      .map((block) => block.path),
  ];

  return {
    slug,
    title,
    description,
    summary,
    headings,
    date,
    categories,
    draft,
    cover,
    blocks,
    imagePaths,
    diagrams,
  };
}

function requireSlug(filename: string, value: unknown): string {
  if (value === 'index') {
    throw new Error(filename + ': slug "index" is reserved for the Blog index');
  }
  if (!isBlogSlug(value)) {
    throw new Error(
      `${filename}: "slug" must be a lowercase kebab-case string`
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

function checkProse(filename: string, node: RootContent): void {
  if (node.type === 'image' || node.type === 'imageReference') {
    throw new Error(filename + ': each image must be its own paragraph');
  }
  if (
    node.type === 'code' &&
    (node.lang === 'figma' || node.lang === 'mermaid')
  ) {
    throw new Error(filename + ': media must be its own block');
  }
  if ('children' in node) {
    for (const child of node.children) {
      checkProse(filename, child);
    }
  }
}

async function renderBlocks(
  filename: string,
  slug: string,
  tree: Root
): Promise<Pick<BlogDocument, 'blocks' | 'diagrams'>> {
  const diagrams = new Map<number, string>();
  const blocks: BlogBlock[] = [];
  const media: (Code | Image[])[] = [];
  const offsets = new Set<number>();
  for (const [index, node] of tree.children.entries()) {
    if (node.type === 'code' && node.lang === 'figma') {
      tree.children[index] = figmaLink(node.value);
      continue;
    }
    if (node.type === 'code' && node.lang === 'mermaid') {
      media.push(node);
    } else if (
      node.type === 'paragraph' &&
      node.children.length > 0 &&
      node.children.every((child) => child.type === 'image')
    ) {
      media.push(node.children);
    } else {
      checkProse(filename, node);
      continue;
    }
    const offset = node.position?.start.offset;
    if (offset === undefined) {
      throw new Error(filename + ': missing media position');
    }
    offsets.add(offset);
  }

  const { heading, parts } = await renderProse(tree, offsets);
  if (heading) {
    blocks.push({ type: 'html', html: heading });
  }
  for (const [index, html] of parts.entries()) {
    if (html) {
      blocks.push({ type: 'html', html });
    }
    const figure = media[index];
    if (Array.isArray(figure)) {
      for (const image of figure) {
        blocks.push({
          type: 'image',
          path: blogImagePath(slug, image.url),
          alt: image.alt ?? '',
        });
      }
    } else if (figure) {
      const position = blocks.length;
      const { svg, block } = await renderDiagram(figure, position);
      diagrams.set(position, svg);
      blocks.push(block);
    }
  }
  return { blocks, diagrams };
}
