// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Compiles each insight into a summary, prose and standalone SVGs. */

import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Code, RootContent } from 'mdast';
import mermaid from 'mermaid';
import sharp from 'sharp';
import { insightStillPath, type ImageSize } from '../src/shared/images';
import type { InsightBlock, InsightFile } from '../src/shared/insight-article';
import {
  parseMarkdown,
  renderMethods,
  renderProse,
  requireDate,
  requireText,
} from './article-markdown';

const FIELDS = new Set([
  'draft',
  'title',
  'subtitle',
  'description',
  'imageAlt',
  'updated',
  'author',
  'seoTitle',
  'ogTitle',
  'ogDescription',
]);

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

interface InsightSection {
  readonly id: string;
  readonly level: 2 | 3;
  readonly title: string;
}

/** Keep print navigation and standalone diagrams out of the article payload. */
export interface InsightDocument {
  readonly article: Omit<InsightFile, 'pdfSha256'>;
  readonly sections: readonly InsightSection[];
  readonly diagrams: ReadonlyMap<number, string>;
  readonly mobileDiagrams: ReadonlyMap<number, string>;
}

interface ExhibitSource {
  readonly type: 'exhibit';
  readonly file: string;
  readonly number: number;
  readonly alt: string;
  readonly caption: string;
}

function headingText(node: RootContent): string {
  if ('children' in node) {
    return node.children.map(headingText).join('');
  }
  return node.type === 'text' || node.type === 'inlineCode' ? node.value : '';
}

function captionText(node: RootContent | undefined): string | undefined {
  if (node?.type !== 'paragraph' || node.children.length !== 1) {
    return;
  }
  const emphasis = node.children[0];
  if (emphasis.type !== 'emphasis' || emphasis.children.length !== 1) {
    return;
  }
  const text = emphasis.children[0];
  return text.type === 'text' && text.value.startsWith('Exhibit ')
    ? text.value
    : undefined;
}

/** Only checked-in, self-contained drawings can become diagram assets. */
async function readDrawing(
  path: string
): Promise<{ svg: string; size: ImageSize }> {
  const svg = await readFile(path, 'utf8');
  // The service drawings embed a self-contained Inter font. All remaining
  // elements are static SVG primitives, with only local marker references.
  const shapes = svg.replace(
    /<style>@font-face\{font-family:Inter;src:url\(data:font\/woff2;base64,[A-Za-z0-9+/]+=*\);font-weight:100 900\}<\/style>/,
    ''
  );
  if (
    !shapes.startsWith('<svg ') ||
    /<(?!\/?(?:svg|title|desc|g|rect|circle|path|text|marker|defs)[\s/>])/.test(
      shapes
    ) ||
    /[\s:](?:on\w+|href|style|src)\s*=|url\((?!#[\w-]+\))|@import|\\|&#/i.test(
      shapes
    )
  ) {
    throw new Error('Unsupported SVG content in ' + path);
  }
  const { format, width, height } = await sharp(Buffer.from(svg)).metadata();
  if (format !== 'svg' || !width || !height) {
    throw new Error('Invalid SVG dimensions in ' + path);
  }
  return { svg, size: { width, height } };
}

/** Render standalone exhibits and fenced Mermaid diagrams at build time. */
export async function parseInsightMarkdown(
  slug: string,
  source: string,
  directory: string = join('content/insights', slug)
): Promise<InsightDocument> {
  const filename = slug + '/article.md';
  const { data, tree } = parseMarkdown(filename, source, FIELDS);
  const draft = data['draft'];
  if (draft !== undefined && typeof draft !== 'boolean') {
    throw new Error(filename + ': invalid draft setting');
  }
  const updated = requireDate(filename, data, 'updated');
  const blocks: InsightBlock[] = [];
  const sections: InsightSection[] = [];
  const ids = new Set<string>();
  const diagrams = new Map<number, string>();
  const mobileDiagrams = new Map<number, string>();
  const figures: (Code | ExhibitSource)[] = [];
  const offsets = new Set<number>();
  let number = 0;
  for (const [index, node] of tree.children.entries()) {
    if (node.type === 'heading' && node.depth === 1) {
      throw new Error(
        'Use the front matter title and start sections at level two'
      );
    }
    if (node.type === 'heading' && (node.depth === 2 || node.depth === 3)) {
      const title = headingText(node).trim();
      if (!title) {
        throw new Error(filename + ': missing section title');
      }
      const name = title
        .toLowerCase()
        .replace(/['’]/g, '')
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-|-$/g, '');
      const base = 'user-content-section-' + (name || 'heading');
      let id = base;
      for (let repeat = 2; ids.has(id); repeat++) {
        id = base + '-' + repeat;
      }
      ids.add(id);
      node.data = { hProperties: { id, tabIndex: -1 } };
      sections.push({ id, level: node.depth, title });
    }
    const image =
      node.type === 'paragraph' && node.children.length === 1
        ? node.children[0]
        : undefined;
    if (image?.type === 'image') {
      const match = /^exhibits\/((?:exhibit-)?(\d{2})\.svg)$/.exec(image.url);
      number++;
      if (!match || Number(match[2]) !== number || !image.alt?.trim()) {
        throw new Error(
          filename +
            ': expected a local SVG and alternative text for exhibit ' +
            number
        );
      }
      const caption = captionText(tree.children[index + 1]);
      if (caption) {
        if (!caption.startsWith('Exhibit ' + number + '. ')) {
          throw new Error(filename + ': mismatched exhibit caption');
        }
        tree.children.splice(index + 1, 1);
      }
      figures.push({
        type: 'exhibit',
        file: match[1],
        number,
        alt: image.alt,
        caption: caption ?? 'Exhibit ' + number + '. ' + image.alt,
      });
    } else if (node.type === 'code' && node.lang === 'mermaid') {
      figures.push(node);
    } else {
      continue;
    }
    const offset = node.position?.start.offset;
    if (offset === undefined) {
      throw new Error('Missing figure position in ' + filename);
    }
    offsets.add(offset);
  }
  const prose = await renderProse(tree, offsets);
  for (const [part, html] of prose.entries()) {
    if (html) {
      blocks.push({ type: 'html', html });
    }
    const figure = figures[part];
    if (!figure) {
      continue;
    }
    const index = blocks.length;
    if (figure.type === 'exhibit') {
      const wide = await readDrawing(join(directory, 'exhibits', figure.file));
      const mobile = await readDrawing(
        join(directory, 'exhibits', 'mobile', figure.file)
      );
      diagrams.set(index, wide.svg);
      mobileDiagrams.set(index, mobile.svg);
      const methods = join(
        directory,
        'exhibits',
        figure.file.replace(/\.svg$/, '.md')
      );
      blocks.push({
        type: 'exhibit',
        number: figure.number,
        alt: figure.alt,
        caption: figure.caption,
        ...(existsSync(methods) && {
          methods: await renderMethods(await readFile(methods, 'utf8')),
        }),
        ...wide.size,
        mobile: mobile.size,
      });
      continue;
    }
    const { svg, width, height } = await mermaid.render(
      'diagram-' + index,
      figure.value
    );
    diagrams.set(index, svg);
    blocks.push({
      type: 'mermaid',
      width,
      height,
      alt: figure.meta?.trim() || 'Reference architecture',
    });
  }
  if (!blocks.some((block) => block.type === 'html')) {
    throw new Error('Missing article text');
  }
  const title = requireText(filename, data, 'title');
  return {
    article: {
      slug,
      ...(draft === true ? { draft } : {}),
      updated,
      title,
      ...(data['author'] !== undefined && {
        author: requireText(filename, data, 'author'),
      }),
      ...(data['seoTitle'] !== undefined && {
        seoTitle: requireText(filename, data, 'seoTitle'),
      }),
      ...((data['ogTitle'] !== undefined ||
        data['ogDescription'] !== undefined) && {
        social: {
          title:
            data['ogTitle'] === undefined
              ? title
              : requireText(filename, data, 'ogTitle'),
          description: requireText(filename, data, 'ogDescription'),
        },
      }),
      subtitle: requireText(filename, data, 'subtitle'),
      description: requireText(filename, data, 'description'),
      imageAlt: requireText(filename, data, 'imageAlt'),
      imagePath: insightStillPath(slug),
      blocks,
    },
    sections,
    diagrams,
    mobileDiagrams,
  };
}
