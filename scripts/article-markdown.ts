// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Markdown parsing and HTML sanitization for Insights and Blog. */

import type { Code, Root } from 'mdast';
import mermaid from 'mermaid';
import rehypeSanitize, { defaultSchema, type Options } from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import type { ArticleBlock } from '../src/shared/article-block';
import { isArticleDate } from '../src/shared/article-date';

mermaid.initialize({
  startOnLoad: false,
  deterministic: true,
  securityLevel: 'strict',
  theme: 'base',
  themeVariables: {
    darkMode: true,
    background: '#000000',
    primaryColor: '#0e0e10',
    primaryTextColor: '#f5f5f7',
    primaryBorderColor: '#545458',
    lineColor: '#98989d',
    fontFamily: 'Inter, Arial, sans-serif',
    fontSize: '16px',
  },
  flowchart: {
    curve: 'linear',
    nodeSpacing: 24,
    rankSpacing: 38,
    padding: 12,
    wrappingWidth: 280,
    useMaxWidth: false,
  },
});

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

const markdown = unified().use(remarkParse).use(remarkGfm);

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
  const tree = markdown.parse(source.slice(match[0].length));
  return { data, tree };
}

/** Supplementary methods use the same Markdown and sanitisation as the article. */
export async function renderMethods(source: string): Promise<string> {
  const [html] = await renderProse(markdown.parse(source), new Set());
  if (!html) {
    throw new Error('Missing exhibit methods');
  }
  return html;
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
  if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).replaceAll("''", "'");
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

/** Resolve GFM notes once, then split the sanitised tree at standalone media. */
export async function renderProse(
  tree: Root,
  mediaOffsets: ReadonlySet<number>
): Promise<string[]> {
  const html = await htmlProcessor.run(tree);
  const parts: string[] = [];
  let start = 0;
  function emit(end: number): void {
    const children = html.children.slice(start, end);
    parts.push(
      String(htmlProcessor.stringify({ type: 'root', children })).trim()
    );
    start = end + 1;
  }
  for (const [index, node] of html.children.entries()) {
    const offset = node.position?.start.offset;
    if (offset !== undefined && mediaOffsets.has(offset)) {
      emit(index);
    }
  }
  if (parts.length !== mediaOffsets.size) {
    throw new Error('Could not place every article figure');
  }
  emit(html.children.length);
  return parts;
}

/** Render a strict, standalone SVG. Only its dimensions and label enter the JSON. */
export async function renderDiagram(
  node: Code,
  index: number
): Promise<{ svg: string; block: ArticleBlock }> {
  const { svg, width, height } = await mermaid.render(
    'diagram-' + index,
    node.value
  );
  return {
    svg,
    block: {
      type: 'mermaid',
      width,
      height,
      alt: node.meta?.trim() || 'Reference architecture',
    },
  };
}
