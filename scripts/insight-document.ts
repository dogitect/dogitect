// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Compiles each insight into a summary, prose and standalone SVGs. */

import type { RootContent } from 'mdast';
import mermaid from 'mermaid';
import { insightStillPath } from '../src/shared/images';
import type { InsightBlock, InsightFile } from '../src/shared/insight-article';
import {
  parseMarkdown,
  renderHtml,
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

/** Generated diagrams are written as siblings of the article payload. */
export interface InsightDocument {
  readonly article: InsightFile;
  readonly diagrams: ReadonlyMap<number, string>;
}

/** Render fenced Mermaid diagrams at build time. */
export async function parseInsightMarkdown(
  slug: string,
  source: string
): Promise<InsightDocument> {
  const filename = slug + '/article.md';
  const { data, tree } = parseMarkdown(filename, source, FIELDS);
  const draft = data['draft'];
  if (draft !== undefined && typeof draft !== 'boolean') {
    throw new Error(filename + ': invalid draft setting');
  }
  const updated = requireDate(filename, data, 'updated');
  const blocks: InsightBlock[] = [];
  const diagrams = new Map<number, string>();
  const prose: RootContent[] = [];
  async function flush(): Promise<void> {
    const html = await renderHtml(prose);
    prose.length = 0;
    if (html) {
      blocks.push({ type: 'html', html });
    }
  }
  for (const node of tree.children) {
    if (node.type === 'heading' && node.depth === 1) {
      throw new Error(
        'Use the front matter title and start sections at level two'
      );
    }
    if (node.type !== 'code' || node.lang !== 'mermaid') {
      prose.push(node);
      continue;
    }
    await flush();
    const index = blocks.length;
    const { svg, width, height } = await mermaid.render(
      'diagram-' + index,
      node.value
    );
    diagrams.set(index, svg);
    blocks.push({
      type: 'mermaid',
      width,
      height,
      alt: node.meta?.trim() || 'Reference architecture',
    });
  }
  await flush();
  if (!blocks.some((block) => block.type === 'html')) {
    throw new Error('Missing article text');
  }
  return {
    article: {
      slug,
      ...(draft === true ? { draft } : {}),
      updated,
      title: requireText(filename, data, 'title'),
      subtitle: requireText(filename, data, 'subtitle'),
      description: requireText(filename, data, 'description'),
      imageAlt: requireText(filename, data, 'imageAlt'),
      imagePath: insightStillPath(slug),
      blocks,
    },
    diagrams,
  };
}
