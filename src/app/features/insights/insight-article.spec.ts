// Copyright 2026 Leon Xia. MIT License.

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { assert, describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { InsightFile } from '../../../shared/content';
import { InsightArticle } from './insight-article';

describe('InsightArticle', () => {
  let fixture: ComponentFixture<InsightArticle>;
  let http: HttpTestingController;

  function postFile(slug: string, body: string): InsightFile {
    return {
      slug,
      title: slug,
      description: 'A note.',
      date: '2026-01-01',
      categories: ['Hello'],
      draft: false,
      blocks: [{ type: 'html', html: `<p>${body}</p>` }],
    };
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InsightArticle],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('waits without a request until a slug is bound', async () => {
    fixture = TestBed.createComponent(InsightArticle);
    await fixture.whenStable();

    http.expectNone(() => true);
    expect(fixture.nativeElement.textContent).toContain('Loading article.');
  });

  it('renders the note for the current slug', async () => {
    fixture = TestBed.createComponent(InsightArticle);
    fixture.componentRef.setInput('slug', 'hello-world');
    TestBed.tick();

    expect(fixture.nativeElement.textContent).toContain('Loading article.');
    http
      .expectOne('content/insights/hello-world.json')
      .flush(postFile('hello-world', 'Hello body'));
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Hello body');
    expect(
      fixture.nativeElement.querySelector('app-not-found-view')
    ).toBeNull();

    fixture.componentRef.setInput('slug', 'second-note');
    TestBed.tick();
    http
      .expectOne('content/insights/second-note.json')
      .flush(postFile('second-note', 'Second body'));
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Second body');
  });

  it('sanitizes article HTML while retaining generated footnotes and task markers', async () => {
    fixture = TestBed.createComponent(InsightArticle);
    fixture.componentRef.setInput('slug', 'hello-world');
    TestBed.tick();

    http
      .expectOne('content/insights/hello-world.json')
      .flush(
        postFile(
          'hello-world',
          '<a data-footnote-ref href="#user-content-fn-note">1</a>' +
            '<span id="user-content-fn-note">Footnote</span>' +
            '<span id="main-content" style="color:red">Article text</span>' +
            '<input type="checkbox" checked disabled><img alt="Untrusted image">'
        )
      );
    await fixture.whenStable();

    const article = (fixture.nativeElement as HTMLElement).querySelector(
      '.article-prose'
    );
    assert.isNotNull(article);
    expect(
      article.querySelector('[data-footnote-ref]')?.getAttribute('href')
    ).toBe('/insights/hello-world#user-content-fn-note');
    expect(article.querySelector('#user-content-fn-note')?.textContent).toBe(
      'Footnote'
    );
    expect(article.querySelector('#main-content, [style], img')).toBeNull();
    const task = article.querySelector('input');
    expect(task?.checked).toBe(true);
    expect(task?.disabled).toBe(true);
  });

  it('renders only recognized Figma embed URLs', async () => {
    fixture = TestBed.createComponent(InsightArticle);
    fixture.componentRef.setInput('slug', 'hello-world');
    TestBed.tick();

    http.expectOne('content/insights/hello-world.json').flush({
      ...postFile('hello-world', 'Example'),
      blocks: [
        {
          type: 'figma',
          embedUrl: 'https://embed.figma.com/design/Ab12?node-id=1-2',
          title: 'Design',
        },
        {
          type: 'figma',
          embedUrl: 'https://example.com/design/Ab12',
          title: 'External',
        },
        {
          type: 'figma',
          embedUrl: 'https://embed.figma.com/other/Ab12',
          title: 'Unsupported path',
        },
      ],
    });
    await fixture.whenStable();

    const iframes = (fixture.nativeElement as HTMLElement).querySelectorAll(
      'iframe'
    );
    expect(iframes).toHaveLength(1);
    expect(iframes[0]?.title).toBe('Design');
  });

  it.each([
    { ...postFile('hello-world', ''), blocks: [{ type: 'image', path: 123 }] },
    postFile('wrong-article', 'Other article'),
  ])('rejects invalid article data for $slug', async (response) => {
    fixture = TestBed.createComponent(InsightArticle);
    fixture.componentRef.setInput('slug', 'hello-world');
    TestBed.tick();
    http.expectOne('content/insights/hello-world.json').flush(response);
    await fixture.whenStable();

    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      'Could not load'
    );
    expect(host.querySelector('article')).toBeNull();
  });

  it('shows the not-found view for an unsafe slug', async () => {
    fixture = TestBed.createComponent(InsightArticle);
    fixture.componentRef.setInput('slug', '../secret');
    await fixture.whenStable();

    http.expectNone(() => true);
    expect(
      fixture.nativeElement.querySelector('app-not-found-view')
    ).toBeTruthy();
  });

  it('shows the not-found view for an HTTP 404', async () => {
    fixture = TestBed.createComponent(InsightArticle);
    fixture.componentRef.setInput('slug', 'missing-note');
    TestBed.tick();

    http
      .expectOne('content/insights/missing-note.json')
      .flush('nope', { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    expect(
      fixture.nativeElement.querySelector('app-not-found-view')
    ).toBeTruthy();
    expect(fixture.nativeElement.textContent).not.toContain('Loading article.');
  });

  it('lets the reader retry a temporary failure', async () => {
    fixture = TestBed.createComponent(InsightArticle);
    fixture.componentRef.setInput('slug', 'retry-note');
    TestBed.tick();

    const url = 'content/insights/retry-note.json';
    http
      .expectOne(url)
      .flush('unavailable', { status: 503, statusText: 'Service Unavailable' });
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('app-not-found-view')).toBeNull();
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Could not load'
    );
    element.querySelector('button')?.click();
    TestBed.tick();
    http.expectOne(url).flush(postFile('retry-note', 'Recovered body'));
    await fixture.whenStable();
    expect(element.textContent).toContain('Recovered body');
  });
});
