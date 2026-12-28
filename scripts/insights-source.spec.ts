// Copyright 2026 Leon Xia. MIT License.

import { mkdtemp, cp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readInsightSource } from './insights-source';

describe('readInsightSource', () => {
  it('reads the three AI and cloud insights in presentation order', async () => {
    const source = await readInsightSource();

    expect(source.errors).toEqual([]);
    expect(source.insights).toEqual([
      'ai-work-agent',
      'ai-customer-service',
      'google-cloud-compute-platform',
    ]);
    const expected = [
      {
        exhibits: 11,
        notes: 15,
        mentions: 19,
        links: 15,
        end: 'This is a vendor’s account of evaluation methods.',
      },
      {
        exhibits: 12,
        notes: 19,
        mentions: 22,
        links: 25,
        end: 'Voluntary, cross-sector guidance.',
      },
      {
        exhibits: 12,
        notes: 27,
        mentions: 29,
        links: 27,
        end: 'Processing-location limitations of a global endpoint.',
      },
    ];
    expect(source.articles).toHaveLength(expected.length);
    for (const [
      index,
      { article, diagrams, mobileDiagrams },
    ] of source.articles.entries()) {
      const { exhibits, notes, mentions, links, end } = expected[index];
      const prose = article.blocks
        .flatMap((block) => (block.type === 'html' ? [block.html] : []))
        .join('');
      expect(prose).toContain(end);
      expect(prose.match(/data-footnote-ref/g)).toHaveLength(mentions);
      expect(prose.match(/data-footnote-backref=/g)).toHaveLength(mentions);
      expect(prose.match(/<li id="user-content-fn-/g)).toHaveLength(notes);
      expect(prose.match(/href="https:\/\//g)).toHaveLength(links);
      expect(diagrams.size).toBe(exhibits);
      expect(mobileDiagrams.size).toBe(exhibits);
      for (const text of [
        JSON.stringify(article.blocks),
        ...diagrams.values(),
        ...mobileDiagrams.values(),
      ]) {
        expect(text).not.toMatch(
          /£|\b(?:GBP|sterling|pence|pounds)\b|\b\d+p\b/i
        );
      }
      if (article.slug === 'ai-work-agent') {
        expect(prose).toContain('from US$4.00 to US$3.47');
      }
      if (article.slug === 'ai-customer-service') {
        const costs = article.blocks.find(
          (block) => block.type === 'exhibit' && block.number === 10
        );
        expect(costs?.type === 'exhibit' && costs.methods).toContain(
          'What if the rota does not change?'
        );
      }
      expect(
        article.blocks.flatMap((block) =>
          block.type === 'exhibit' ? [block.number] : []
        )
      ).toEqual(Array.from({ length: exhibits }, (_, n) => n + 1));
    }
    expect(source.cases).toEqual([
      {
        slug: 'ai-work-agent',
        title: 'When does an AI agent become a digital worker?',
        subtitle:
          'A misplaced credit reveals what it takes to give AI a job, measure its worth and know when the work is done.',
        description:
          'A duplicate payment, a service outage and a software change show how to set limits on AI employees, verify their work and price the cost of review.',
        updated: '2026-12-28',
        imageAlt:
          'An unattended workstation overlooking Hong Kong harbour shows code changes and test results.',
        author: 'DOGITECT Insights',
        seoTitle: 'AI employees and the cost of reliable work | DOGITECT',
        social: {
          title: 'When does an AI agent become a digital worker?',
          description:
            'Following a misapplied credit from detection to correction reveals which decisions a company can delegate and how much the human work still costs.',
        },
        imagePath: 'images/solutions/ai-work-agent.avif',
      },
      {
        slug: 'ai-customer-service',
        title: 'AI customer service and the cost of closing a case too soon',
        subtitle:
          'A phone that rings behind a blank screen shows what it takes to turn a good answer into a lasting fix.',
        description:
          'How can AI customer service distinguish a closed chat from a genuine fix? Follow a repair case and test the impact on staffing, cost and customer effort.',
        updated: '2026-12-28',
        imageAlt:
          'A headset hangs on a stand to the right of a monitor showing a customer support conversation.',
        author: 'Leon Xia',
        seoTitle: 'AI customer service and the cost of closing a case too soon',
        social: {
          title: 'The chat is over. Is the customer’s problem solved?',
          description:
            'A ringing phone, a blank screen and a costly assumption about the customers who never come back. How to design AI support around a verified result.',
        },
        imagePath: 'images/solutions/ai-customer-service.avif',
      },
      {
        slug: 'google-cloud-compute-platform',
        title: 'Architecting the AI-Native Cloud: From Prototype to Production',
        subtitle:
          'What a last-minute order, a revoked permission and a GPU bill reveal about designing AI services that businesses can depend on.',
        description:
          'A field guide to choosing cloud infrastructure for AI, recovering interrupted work and working out when running your own GPUs could pay.',
        updated: '2026-12-28',
        imageAlt:
          'Rows of server racks flank a brightly lit aisle in a data centre.',
        author: 'DOGITECT Insights',
        seoTitle: 'Architecting the AI-Native Cloud | DOGITECT Insights',
        social: {
          title:
            'Architecting the AI-Native Cloud: From Prototype to Production',
          description:
            'What happens when the model is right and the order still fails? Three cloud designs show how to recover work and weigh the cost of running inference.',
        },
        imagePath: 'images/solutions/google-cloud-compute-platform.avif',
      },
    ]);
  });

  it('keeps drafts out of the published catalog and article files', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'insight-catalog-'));
    try {
      const source = await readFile(
        'content/insights/ai-work-agent/article.md',
        'utf8'
      );
      await cp('content/insights/ai-work-agent', join(dir, 'draft'), {
        recursive: true,
      });
      await writeFile(
        join(dir, 'insights.json'),
        JSON.stringify({ insights: ['draft'] })
      );
      await writeFile(
        join(dir, 'draft/article.md'),
        source.replace('---', '---\ndraft: true')
      );
      const published = await readInsightSource(false, dir);
      expect(published.errors).toEqual([]);
      expect(published.cases).toEqual([]);
      expect(published.articles).toEqual([]);
      const preview = await readInsightSource(true, dir);
      expect(preview.errors).toEqual([]);
      expect(preview.cases[0]?.draft).toBe(true);
      expect(preview.articles[0]?.article.slug).toBe('draft');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
