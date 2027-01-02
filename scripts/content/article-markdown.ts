// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Markdown parsing and HTML sanitisation for blog posts. */

import type { Code, Root, RootContent } from 'mdast';
import mermaid from 'mermaid';
import rehypeSanitize, { defaultSchema, type Options } from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import type { ArticleHeading } from '../../src/shared/blog';
import type { ArticleBlock } from '../../src/shared/blog/article-block';
import { isArticleDate } from '../../src/shared/blog/article-date';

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
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!match?.[1]) {
    throw new Error(`${filename}: missing frontmatter`);
  }

  const data = parseFrontmatter(filename, match[1], keys);
  const tree = markdown.parse(source.slice(match[0].length));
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
  if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).replaceAll("''", "'");
  }
  return trimmed;
}

/** Keep publication dates independent of build time and timezone. */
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

function headingText(node: RootContent): string {
  if (node.type === 'text' || node.type === 'inlineCode') {
    return node.value;
  }
  if (node.type === 'break') {
    return ' ';
  }
  return 'children' in node ? node.children.map(headingText).join('') : '';
}

/** Assign IDs before splitting the article, excluding generated GFM footnotes. */
export function markSections(tree: Root): ArticleHeading[] {
  const headings: ArticleHeading[] = [];
  const used = new Set<string>();
  function visit(node: RootContent): void {
    if (node.type === 'footnoteDefinition') {
      return;
    }
    if (node.type === 'heading' && (node.depth === 2 || node.depth === 3)) {
      const title = headingText(node).replace(/\s+/g, ' ').trim();
      if (!title) {
        throw new Error('An article section needs a title');
      }
      const slug =
        title
          .normalize('NFKC')
          .toLowerCase()
          .replace(/['’]/g, '')
          .match(/[\p{L}\p{N}]+/gu)
          ?.join('-') || 'heading';
      const base = 'user-content-section-' + slug;
      let id = base;
      for (let suffix = 2; used.has(id); suffix++) {
        id = base + '-' + suffix;
      }
      used.add(id);
      node.data = { ...node.data, hProperties: { id } };
      headings.push({ id, title, level: node.depth });
    } else if ('children' in node) {
      node.children.forEach(visit);
    }
  }
  tree.children.forEach(visit);
  return headings;
}

/** Resolve GFM notes once, then split the sanitised tree at standalone media. */
export async function renderProse(
  tree: Root,
  mediaOffsets: ReadonlySet<number>
): Promise<{ heading?: string; parts: string[] }> {
  const html = await htmlProcessor.run(tree);
  // Keep the author's H1 intact so the reader can insert the byline after it.
  const first = html.children[0];
  let heading: string | undefined;
  if (first?.type === 'element' && first.tagName === 'h1') {
    heading = String(
      htmlProcessor.stringify({ type: 'root', children: [first] })
    );
    html.children.shift();
  }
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
  return { heading, parts };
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
