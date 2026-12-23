// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Shared Markdown parsing and HTML sanitization for both article types. */

import type { Root, RootContent } from 'mdast';
import rehypeSanitize, { defaultSchema, type Options } from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { isArticleDate } from '../src/shared/article-date';

const REMOVED_TAGS = new Set([
  'img',
  'iframe',
  'script',
  'style',
  'object',
  'embed',
  'form',
]);

const sanitizeSchema: Options = {
  ...defaultSchema,
  // remark-rehype already namespaces generated GFM footnote IDs.
  clobberPrefix: '',
  tagNames: (defaultSchema.tagNames ?? []).filter(
    (tag) => !REMOVED_TAGS.has(tag)
  ),
};

const htmlProcessor = unified()
  .use(remarkRehype)
  .use(rehypeSanitize, sanitizeSchema)
  .use(rehypeStringify);

export function parseMarkdown(
  filename: string,
  source: string,
  keys: ReadonlySet<string>
): { data: Record<string, unknown>; tree: Root } {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match?.[1]) {
    throw new Error(`${filename}: missing frontmatter`);
  }

  const data = parseFrontmatter(filename, match[1], keys);
  const tree = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .parse(source.slice(match[0].length));
  return { data, tree };
}

function parseFrontmatter(
  filename: string,
  block: string,
  keys: ReadonlySet<string>
): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  const lines = block.split(/\r?\n/);
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? '';
    if (line.trim() === '') {
      index += 1;
      continue;
    }

    const matched = /^([A-Za-z]+):\s*(.*)$/.exec(line);
    if (!matched?.[1]) {
      throw new Error(`${filename}: invalid frontmatter line "${line}"`);
    }
    const key = matched[1];
    if (!keys.has(key)) {
      throw new Error(`${filename}: unknown frontmatter field "${key}"`);
    }
    if (data[key] !== undefined) {
      throw new Error(`${filename}: duplicate frontmatter field "${key}"`);
    }

    const rest = matched[2] ?? '';
    if (rest === '') {
      const items: string[] = [];
      index += 1;
      while (index < lines.length && /^\s*-\s+\S/.test(lines[index] ?? '')) {
        items.push(unquote((lines[index] ?? '').replace(/^\s*-\s+/, '')));
        index += 1;
      }
      if (items.length === 0) {
        throw new Error(`${filename}: "${key}" needs one or more items`);
      }
      data[key] = items;
      continue;
    }

    data[key] =
      rest === 'true' ? true : rest === 'false' ? false : unquote(rest);
    index += 1;
  }

  return data;
}

function unquote(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

/** Keep publication and update dates independent of build time and timezone. */
export function requireDate(
  filename: string,
  data: Record<string, unknown>,
  key: string
): string {
  const value = data[key];
  if (!isArticleDate(value)) {
    throw new Error(`${filename}: "${key}" must be a real YYYY-MM-DD day`);
  }
  return value;
}

/** Reads a required non-empty front matter value. */
export function requireText(
  filename: string,
  data: Record<string, unknown>,
  key: string
): string {
  const value = data[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${filename}: "${key}" must be a non-empty string`);
  }
  return value.trim();
}

/** Converts prose nodes to sanitized HTML, keeping media out of innerHTML. */
export async function renderHtml(nodes: RootContent[]): Promise<string> {
  if (nodes.length === 0) {
    return '';
  }
  const root: Root = { type: 'root', children: nodes };
  const transformed = await htmlProcessor.run(root);
  return String(htmlProcessor.stringify(transformed)).trim();
}
