// Copyright 2026 Leon Xia. MIT License.

import { describe, expect, it } from 'vitest';
import { parseInsightMarkdown } from './insight-document';

const source = [
  '---',
  'title: Help desk',
  'updated: 2024-02-29',
  'subtitle: Route a request',
  'description: Direct questions to an agent.',
  'imageAlt: A support team.',
  '---',
  '## Routing',
  '**Start** with a question.',
  '',
  '```mermaid Question to agent',
  'flowchart TD',
  'Question --> Agent',
  '```',
  '',
  'Confirm receipt.',
].join('\n');

describe('parseInsightMarkdown', () => {
  it('renders a diagram between formatted paragraphs and keeps the SVG out of the payload', async () => {
    const { article, diagrams } = await parseInsightMarkdown(
      'help-desk',
      source
    );
    expect(article.updated).toBe('2024-02-29');
    expect(article.blocks).toEqual([
      { type: 'html', html: expect.stringContaining('<strong>Start</strong>') },
      {
        type: 'mermaid',
        alt: 'Question to agent',
        width: expect.any(Number),
        height: expect.any(Number),
      },
      { type: 'html', html: '<p>Confirm receipt.</p>' },
    ]);
    expect(diagrams.get(1)).toContain('<svg');
    expect(diagrams.get(1)).toContain('Question');
  });

  it.each(['', 'updated: 2026-02-29', 'updated: 2026-12-1'])(
    'rejects missing or invalid update dates (%s)',
    async (field) => {
      await expect(
        parseInsightMarkdown(
          'help-desk',
          source.replace('updated: 2024-02-29', field)
        )
      ).rejects.toThrow(/updated.*YYYY-MM-DD/);
    }
  );

  it('rejects invalid Mermaid source during the build', async () => {
    await expect(
      parseInsightMarkdown(
        'help-desk',
        source.replace('flowchart TD', 'unrecognized-diagram')
      )
    ).rejects.toThrow(/diagram/i);
  });

  it('reserves the page heading for the front matter title', async () => {
    await expect(
      parseInsightMarkdown(
        'help-desk',
        source.replace('## Routing', '# Routing')
      )
    ).rejects.toThrow(/level two/);
  });
});

describe('markdown compatibility', () => {
  it('keeps GitHub markdown and drops a script tag', async () => {
    const source = `---
updated: 2026-04-01
subtitle: Test
imageAlt: Test
title: Marks
description: A compatibility sample.
---

## Marks

**Bold** and ~~gone~~.[^note]

| Name | Count |
| --- | ---: |
| Cards | 4 |

- [x] Done
- [ ] Left

\`\`\`ts
const value = 1;
\`\`\`

<script>alert(1)</script>

[^note]: A footnote.
`;
    const { article: post } = await parseInsightMarkdown(
      'markdown-marks',
      source
    );
    const html = post.blocks
      .filter((block) => block.type === 'html')
      .map((block) => (block.type === 'html' ? block.html : ''))
      .join('\n');

    expect(html).toContain('<strong>Bold</strong>');
    expect(html).toContain('<del>gone</del>');
    expect(html).toContain('<table>');
    expect(html).toContain('<th align="right">Count</th>');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('checked');
    expect(html).toContain('<pre><code class="language-ts">');
    expect(html).toContain('href="#user-content-fn-note"');
    expect(html).toContain('id="user-content-fn-note"');
    expect(html).toContain('href="#user-content-fnref-note"');
    expect(html).toContain('id="user-content-fnref-note"');
    expect(html).not.toContain('script');
  });
});
