// Copyright 2026 Leon Xia. MIT License.

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
  it('gives sections stable, unique anchors across figures and inline markup', async () => {
    const { article, sections } = await parseInsightMarkdown(
      'help-desk',
      source + '\n\n### **Routing**\n\n## Routing 2\n\n## What’s next?'
    );
    const prose = article.blocks
      .flatMap((block) => (block.type === 'html' ? [block.html] : []))
      .join('');
    expect(sections.map(({ id }) => id)).toEqual([
      'user-content-section-routing',
      'user-content-section-routing-2',
      'user-content-section-routing-2-2',
      'user-content-section-whats-next',
    ]);
    for (const { level, id } of sections) {
      expect(prose).toContain(`<h${level} id="${id}"`);
    }
    expect(sections[1]).toMatchObject({ level: 3, title: 'Routing' });
  });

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

  it('keeps one numbered footnote and both return links across a diagram', async () => {
    const { article } = await parseInsightMarkdown(
      'help-desk',
      source.replace('question.', 'question.[^1]') +
        '[^1]\n\n[^1]: Shared note.'
    );
    const [before, , after] = article.blocks;
    expect(before.type === 'html' && before.html).toContain(
      'href="#user-content-fn-1"'
    );
    expect(after.type === 'html' && after.html).toContain(
      'href="#user-content-fnref-1-2"'
    );
    expect(after.type === 'html' && after.html).toContain(
      'href="#user-content-fnref-1"'
    );
    expect(after.type === 'html' && after.html).toContain('Shared note.');
  });

  it.each([
    '![Network](https://example.org/01.svg)',
    '![Traversal](exhibits/../01.svg)',
    '![Out of order](exhibits/02.svg)',
    '![](exhibits/01.svg)',
    '![Test](exhibits/01.svg)\n\n*Exhibit 2. Wrong number.*',
  ])('rejects invalid exhibits before reading assets (%s)', async (image) => {
    await expect(
      parseInsightMarkdown('test', source + '\n\n' + image)
    ).rejects.toThrow(/exhibit/);
  });

  it('requires a separate, static mobile drawing for every exhibit', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'exhibit-'));
    const content = source.replace(
      /```mermaid[\s\S]*?```/,
      '![Answer](exhibits/01.svg)\n\n*Exhibit 1. A reply.*'
    );
    const wide =
      '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"></svg>';
    const mobile = join(dir, 'exhibits/mobile/01.svg');
    try {
      await mkdir(join(dir, 'exhibits/mobile'), { recursive: true });
      await writeFile(join(dir, 'exhibits/01.svg'), wide);
      await expect(
        parseInsightMarkdown('sample', content, dir)
      ).rejects.toThrow(/01.svg/);
      await writeFile(
        mobile,
        wide.replace('</svg>', '<script>alert(1)</script></svg>')
      );
      await expect(
        parseInsightMarkdown('sample', content, dir)
      ).rejects.toThrow(/Unsupported SVG/);
      await writeFile(mobile, wide.replace('600', '180'));
      const { article } = await parseInsightMarkdown('sample', content, dir);
      expect(article.blocks[1]).toEqual({
        type: 'exhibit',
        number: 1,
        alt: 'Answer',
        caption: 'Exhibit 1. A reply.',
        width: 600,
        height: 300,
        mobile: { width: 180, height: 300 },
      });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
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
