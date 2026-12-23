// Copyright 2026 Leon Xia. MIT License.

import { describe, expect, it } from 'vitest';
import { readSolutionSource } from './solutions-source';

describe('readSolutionSource', () => {
  it('reads the three AI and cloud solutions in presentation order', async () => {
    const source = await readSolutionSource();

    expect(source.errors).toEqual([]);
    expect(source.solutions).toEqual([
      'ai-work-agent',
      'ai-customer-service',
      'google-cloud-compute-platform',
    ]);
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
});
