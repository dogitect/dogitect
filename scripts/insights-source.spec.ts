// Copyright 2026 Leon Xia. MIT License.

import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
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
    const endings = [
      'Decide when to expand the pilot',
      'Measure resolution beyond the chat',
      'Rehearse the opening minute',
    ];
    expect(source.articles).toHaveLength(endings.length);
    for (const [index, { article }] of source.articles.entries()) {
      const last = article.blocks.at(-1);
      expect(last?.type === 'html' && last.html).toContain(endings[index]);
    }
    expect(source.cases).toEqual([
      {
        slug: 'ai-work-agent',
        title: 'Agentic Workflow Automation',
        subtitle: 'AI agents for enterprise workflows.',
        description:
          'An architecture for orchestrating AI agents, business applications and enterprise knowledge to automate complex workflows while retaining human oversight.',
        imagePath: 'images/solutions/ai-work-agent.avif',
        updated: '2026-12-23',
        imageAlt:
          'An operations specialist reviews a branching automation workflow on a desktop monitor.',
      },
      {
        slug: 'ai-customer-service',
        title: 'Intelligent Customer Support',
        subtitle: 'Context-aware AI for customer service.',
        description:
          'An AI-powered approach to understanding customer enquiries, retrieving relevant information and assisting support teams with accurate, consistent responses.',
        imagePath: 'images/solutions/ai-customer-service.avif',
        updated: '2026-12-23',
        imageAlt:
          'A support specialist listens through a headset in a softly lit office.',
      },
      {
        slug: 'google-cloud-compute-platform',
        title: 'Elastic Application Hosting',
        subtitle: 'Lightweight, scalable infrastructure on Google Cloud.',
        description:
          'A cloud architecture designed for flexible application hosting, enabling workloads to scale computing resources on demand without relying on oversized dedicated servers.',
        imagePath: 'images/solutions/google-cloud-compute-platform.avif',
        updated: '2026-12-23',
        imageAlt:
          'Blue network cables run alongside rows of active servers in a data centre.',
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
      await mkdir(join(dir, 'draft'));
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
      expect(preview.cases[0]?.draft).toBe(true);
      expect(preview.articles[0]?.article.slug).toBe('draft');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
