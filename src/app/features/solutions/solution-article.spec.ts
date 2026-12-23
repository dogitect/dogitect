// Copyright 2026 Leon Xia. MIT License.

import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SITE_DATA } from '../../core/site-data';
import { SolutionArticle } from './solution-article';

const agent = {
  slug: 'ai-work-agent',
  title: 'Agentic Workflow Automation',
  description: 'Plan a change.',
  subtitle: 'AI agents for enterprise workflows.',
  imagePath: 'images/solutions/ai-work-agent.avif',
};
const article = {
  ...agent,
  updated: '2026-01-01',
  imageAlt: 'An operations specialist reviews a workflow on a monitor.',
  blocks: [
    { type: 'html', html: '<h2>Reference architecture</h2>' },
    { type: 'mermaid', alt: 'Workflow orchestrator', width: 420, height: 320 },
    {
      type: 'html',
      html: '<h2>Turn the request into a proposal</h2><p>Check the order.</p>',
    },
  ],
};
const support = {
  slug: 'ai-customer-service',
  title: 'Intelligent Customer Support',
  description: 'Answer a question.',
};
const url = 'content/solutions/ai-work-agent/article.json';

describe('SolutionArticle', () => {
  let fixture: ComponentFixture<SolutionArticle>;
  let http: HttpTestingController;
  let host: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: SITE_DATA,
          useValue: { solutions: [agent, support], images: {}, sizes: {} },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SolutionArticle);
    host = fixture.nativeElement;
  });

  afterEach(() => http.verify());

  function navigate(slug: string): void {
    fixture.componentRef.setInput('slug', slug);
    TestBed.tick();
  }

  it('shows the requested title while loading and renders the matching article and PDF', async () => {
    navigate(agent.slug);
    expect(host.querySelector('h1')?.textContent).toBe(agent.title);
    expect(host.querySelector('[role="status"]')).toBeTruthy();
    expect(host.querySelector('a[download]')).toBeNull();
    expect(document.title).toBe('Agentic Workflow Automation | DOGITECT');
    http.expectOne(url).flush(article);
    await fixture.whenStable();
    expect(host.querySelector('[role="status"]')).toBeNull();
    expect(host.querySelector('article header, article nav')).toBeNull();
    expect(host.querySelector('article a[href="/solutions"]')).toBeNull();
    const updated = host.querySelector<HTMLTimeElement>('article time');
    expect(updated?.dateTime).toBe('2026-01-01');
    expect(updated?.textContent).toBe('Jan 1, 2026');
    expect(host.querySelector('img')?.alt).toBe(article.imageAlt);
    const diagram = host.querySelector('figure img');
    expect(diagram?.getAttribute('alt')).toBe('Workflow orchestrator');
    expect(diagram?.getAttribute('src')).toContain(
      'content/solutions/ai-work-agent/diagram-1.svg'
    );
    expect(
      host.querySelector('figure + app-article-prose h2')?.textContent
    ).toBe('Turn the request into a proposal');
    expect(
      host.querySelector('article > footer:last-child a[download]')
    ).toBeTruthy();
    expect(host.querySelector('a[download]')?.getAttribute('href')).toBe(
      'https://assets.dogitect.com/solutions/ai-work-agent.pdf'
    );
  });

  it('renders the shared 404 without requesting unknown or retired content', async () => {
    navigate('hermit');
    await fixture.whenStable();
    expect(host.textContent).toContain('Page Not Found');
    expect(document.title).toBe('404 | DOGITECT');
    expect(host.querySelector('a[download]')).toBeNull();
  });

  it('cancels stale requests and rejects a response for a different solution', async () => {
    navigate(agent.slug);
    const stale = http.expectOne(url);
    navigate(support.slug);
    expect(stale.cancelled).toBe(true);
    http
      .expectOne('content/solutions/ai-customer-service/article.json')
      .flush(article);
    await fixture.whenStable();
    expect(host.querySelector('[role="alert"]')).toBeTruthy();
    expect(host.querySelector('figure')).toBeNull();
    expect(host.querySelector('h1')?.textContent).toBe(support.title);
  });

  it('allows retry after a service error and rejects an incomplete diagram', async () => {
    navigate(agent.slug);
    http.expectOne(url).flush(null, { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      'Could not load'
    );
    host.querySelector('button')?.click();
    TestBed.tick();
    http.expectOne(url).flush({
      ...article,
      blocks: [
        article.blocks[0],
        { type: 'mermaid', alt: 'Missing dimensions' },
      ],
    });
    await fixture.whenStable();
    expect(host.querySelector('[role="alert"]')).toBeTruthy();
    host.querySelector('button')?.click();
    TestBed.tick();
    http.expectOne(url).flush(article);
    await fixture.whenStable();
    expect(host.querySelector('figure')).toBeTruthy();
    expect(host.querySelector('[role="alert"]')).toBeNull();
  });
});
