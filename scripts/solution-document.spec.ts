// Copyright 2026 Leon Xia. MIT License.

import { describe, expect, it } from 'vitest';
import { parseSolutionMarkdown } from './solution-document';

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

describe('parseSolutionMarkdown', () => {
  it('renders a diagram between formatted paragraphs and keeps the SVG out of the payload', async () => {
    const { article, diagrams } = await parseSolutionMarkdown(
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
        parseSolutionMarkdown(
          'help-desk',
          source.replace('updated: 2024-02-29', field)
        )
      ).rejects.toThrow(/updated.*YYYY-MM-DD/);
    }
  );

  it('rejects invalid Mermaid source during the build', async () => {
    await expect(
      parseSolutionMarkdown(
        'help-desk',
        source.replace('flowchart TD', 'unrecognized-diagram')
      )
    ).rejects.toThrow(/diagram/i);
  });

  it('reserves the page heading for the front matter title', async () => {
    await expect(
      parseSolutionMarkdown(
        'help-desk',
        source.replace('## Routing', '# Routing')
      )
    ).rejects.toThrow(/level two/);
  });
});
