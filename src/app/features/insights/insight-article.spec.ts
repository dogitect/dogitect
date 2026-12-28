// Copyright 2026 Leon Xia. MIT License.

import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { assert, afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { SiteData } from '../../../shared/site-data';
import { SITE_DATA } from '../../core/site-data';
import { InsightArticle } from './insight-article';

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
  pdfSha256: 'ab'.repeat(32),
  imageAlt: 'An operations specialist reviews a workflow on a monitor.',
  blocks: [
    {
      type: 'html',
      html: '<h2 id="user-content-section-reference">Reference architecture</h2>',
    },
    { type: 'mermaid', alt: 'Workflow orchestrator', width: 420, height: 320 },
    {
      type: 'html',
      html: '<h3 id="user-content-section-start">How the workflow starts</h3><p>Check the order.</p>',
    },
  ],
};
const support = {
  slug: 'ai-customer-service',
  title: 'Intelligent Customer Support',
  description: 'Answer a question.',
};
const url = 'content/insights/ai-work-agent/article.json';

describe('InsightArticle', () => {
  let fixture: ComponentFixture<InsightArticle>;
  let http: HttpTestingController;
  let host: HTMLElement;
  let site: SiteData & { localPdfs?: string[] };
  let preview: typeof agent & { draft?: boolean };

  beforeEach(() => {
    preview = { ...agent };
    site = { insights: [preview, support], images: {}, sizes: {} };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: SITE_DATA,
          useValue: site,
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(InsightArticle);
    host = fixture.nativeElement;
  });

  afterEach(() => http.verify());

  function navigate(slug: string): void {
    fixture.componentRef.setInput('slug', slug);
    TestBed.tick();
  }

  it('shows the requested title while loading and renders the complete article with its PDF', async () => {
    navigate(agent.slug);
    expect(host.querySelector('h1')?.textContent).toBe(agent.title);
    expect(host.querySelector('[role="status"]')).toBeTruthy();
    expect(host.querySelector('progress')).toBeNull();
    expect(host.querySelector('a[download]')).toBeNull();
    expect(document.title).toBe('Agentic Workflow Automation | DOGITECT');
    http.expectOne(url).flush(article);
    await fixture.whenStable();
    expect(host.querySelector('[role="status"]')).toBeNull();
    expect(host.textContent).not.toContain(article.subtitle);
    expect(host.querySelector('article header')).toBeNull();
    expect(host.querySelector('article nav')).toBeNull();
    expect(
      host.querySelector('progress[aria-label="Reading progress"]')
    ).toBeTruthy();
    expect(
      host.querySelector('#user-content-section-reference')?.textContent
    ).toBe('Reference architecture');
    expect(host.querySelector('article a[href="/insights"]')).toBeNull();
    const updated = host.querySelector<HTMLTimeElement>('article time');
    expect(updated?.dateTime).toBe('2026-01-01');
    expect(updated?.textContent).toBe('1 January 2026');
    expect(host.querySelectorAll('article img')).toHaveLength(1);
    const diagram = host.querySelector('figure img');
    expect(diagram?.getAttribute('alt')).toBe('Workflow orchestrator');
    expect(diagram?.getAttribute('src')).toContain(
      'content/insights/ai-work-agent/diagram-1.svg'
    );
    expect(
      host.querySelector('figure + app-article-prose h3')?.textContent
    ).toBe('How the workflow starts');
    const download = host.querySelector(
      'article > footer:last-child a[download]'
    );
    expect(download?.getAttribute('href')).toBe(
      'https://assets.dogitect.com/solutions/ai-work-agent.pdf?v=' +
        article.pdfSha256
    );
    expect(download?.getAttribute('aria-label')).toBe(
      'Download PDF — ' + agent.title
    );
    expect(host.querySelector('article a[href^="/api/"]')).toBeNull();
  });

  it('only offers a locally generated PDF for the same draft', async () => {
    preview.draft = true;
    site.localPdfs = [agent.slug];
    navigate(agent.slug);
    http.expectOne(url).flush({ ...article, draft: true });
    await fixture.whenStable();
    expect(host.querySelector('a[download]')?.getAttribute('href')).toBe(
      '/solutions/ai-work-agent.pdf?v=' + article.pdfSha256
    );
    expect(
      document.querySelector('meta[name=robots]')?.getAttribute('content')
    ).toContain('noindex');
  });

  it('never falls back to a public PDF for a draft', async () => {
    preview.draft = true;
    navigate(agent.slug);
    http.expectOne(url).flush({ ...article, draft: true });
    await fixture.whenStable();
    expect(host.querySelector('a[download]')).toBeNull();
  });

  it('hides a missing local PDF even when its slug was published before', async () => {
    site.localPdfs = [support.slug];
    navigate(agent.slug);
    http.expectOne(url).flush(article);
    await fixture.whenStable();
    expect(host.querySelector('article figure')).toBeTruthy();
    expect(host.querySelector('a[download]')).toBeNull();
  });

  it('rejects a malformed download revision', async () => {
    navigate(agent.slug);
    http.expectOne(url).flush({ ...article, pdfSha256: '../stale.pdf' });
    await fixture.whenStable();
    expect(host.querySelector('[role=alert]')).toBeTruthy();
    expect(host.querySelector('a[download]')).toBeNull();
  });

  it('rejects exhibits without a valid mobile aspect ratio', async () => {
    navigate(agent.slug);
    http.expectOne(url).flush({
      ...article,
      blocks: [
        article.blocks[0],
        {
          type: 'exhibit',
          number: 1,
          alt: 'Flow',
          caption: 'Exhibit 1. Requests.',
          width: 500,
          height: 390,
          mobile: { width: 0, height: 340 },
        },
      ],
    });
    await fixture.whenStable();
    expect(host.querySelector('[role=alert]')).toBeTruthy();
    expect(host.querySelector('figure')).toBeNull();
  });

  it('sanitizes article HTML while retaining generated footnotes and task markers', async () => {
    navigate(agent.slug);
    http.expectOne(url).flush({
      ...article,
      blocks: [
        {
          type: 'html',
          html:
            '<a data-footnote-ref href="#user-content-fn-note">1</a>' +
            '<span id="user-content-fn-note">Footnote</span>' +
            '<span id="main-content" style="color:red">Article text</span>' +
            '<input type="checkbox" checked disabled><img alt="Untrusted image">',
        },
      ],
    });
    await fixture.whenStable();

    const prose = host.querySelector('.article-prose');
    assert.isNotNull(prose);
    expect(
      prose.querySelector('[data-footnote-ref]')?.getAttribute('href')
    ).toBe('/insights/ai-work-agent#user-content-fn-note');
    expect(prose.querySelector('#user-content-fn-note')?.textContent).toBe(
      'Footnote'
    );
    expect(prose.querySelector('#main-content, [style], img')).toBeNull();
    const task = prose.querySelector('input');
    expect(task?.checked).toBe(true);
    expect(task?.disabled).toBe(true);
  });

  it.each(['hermit', '../secret', 'hello-world'])(
    'renders the shared 404 without requesting unknown or retired content %s',
    async (slug) => {
      navigate(slug);
      await fixture.whenStable();
      expect(host.textContent).toContain('Page Not Found');
      expect(host.querySelector('progress')).toBeNull();
      expect(document.title).toBe('404 | DOGITECT');
      expect(host.querySelector('a[download]')).toBeNull();
    }
  );

  it('cancels stale requests and rejects a response for a different insight', async () => {
    navigate(agent.slug);
    const stale = http.expectOne(url);
    navigate(support.slug);
    expect(stale.cancelled).toBe(true);
    http
      .expectOne('content/insights/ai-customer-service/article.json')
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
    expect(host.querySelector('progress')).toBeNull();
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
    expect(host.querySelector('progress')).toBeTruthy();
    expect(host.querySelector('[role="alert"]')).toBeNull();
  });
});
