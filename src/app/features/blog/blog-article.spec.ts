// Copyright 2026 Leon Xia. MIT License.

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import {
  assert,
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
} from 'vitest';
import { Seo } from '../../core/seo';
import type { BlogFile } from '../../../shared/blog';
import { SITE_DATA } from '../../core/site-data';
import { BlogArticle } from './blog-article';

describe('BlogArticle', () => {
  let fixture: ComponentFixture<BlogArticle>;
  let http: HttpTestingController;
  let originalHead: string;

  function postFile(slug: string, body: string): BlogFile {
    return {
      slug,
      title: slug,
      description: 'A note.',
      summary: 'A short note.',
      headings: [],
      date: '2026-01-01',
      categories: ['Hello'],
      cover: 'images/blog/default-cover.avif',
      draft: false,
      blocks: [{ type: 'html', html: `<p>${body}</p>` }],
    };
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BlogArticle],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: SITE_DATA,
          useValue: {
            images: {},
            sizes: {
              'https://assets.dogitect.com/images/blog/hello-world/diagram.avif':
                {
                  width: 800,
                  height: 600,
                },
            },
          },
        },
      ],
    }).compileComponents();

    originalHead = document.head.innerHTML;
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    document.head.innerHTML = originalHead;
    vi.unstubAllGlobals();
    http.verify();
  });

  it('waits without a request until a slug is bound', async () => {
    fixture = TestBed.createComponent(BlogArticle);
    await fixture.whenStable();

    http.expectNone(() => true);
    expect(fixture.nativeElement.textContent).toContain('Loading article.');
  });

  it('renders the note for the current slug', async () => {
    fixture = TestBed.createComponent(BlogArticle);
    fixture.componentRef.setInput('slug', 'hello-world');
    TestBed.tick();

    expect(fixture.nativeElement.textContent).toContain('Loading article.');
    const article = http.expectOne('content/blog/hello-world.json');
    expect(article.request.cache).toBe('no-cache');
    article.flush(postFile('hello-world', 'Hello body'));
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Hello body');
    expect(
      fixture.nativeElement.querySelector('app-not-found-view')
    ).toBeNull();

    fixture.componentRef.setInput('slug', 'second-note');
    TestBed.tick();
    http
      .expectOne('content/blog/second-note.json')
      .flush(postFile('second-note', 'Second body'));
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Second body');
  });

  it('identifies the author, category and draft without project links or empty navigation', async () => {
    fixture = TestBed.createComponent(BlogArticle);
    fixture.componentRef.setInput('slug', 'review-copy');
    TestBed.tick();
    http.expectOne('content/blog/review-copy.json').flush({
      ...postFile('review-copy', 'Private note'),
      categories: ['Engineering', 'Arcus'],
      draft: true,
    });
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('a[href="/blog"]')).toBeTruthy();
    expect(
      host.querySelector('a[href^="/projects/"],.reader__side,nav,dialog,.open')
    ).toBeNull();
    expect(host.querySelector('.reader__topic')?.textContent).toBe('Arcus');
    expect(host.querySelector('.reader__label')?.textContent).toContain(
      'Leon Xia'
    );
    expect(host.textContent).toContain('Draft');
    expect(
      document.querySelector('meta[name="robots"]')?.getAttribute('content')
    ).toContain('noindex');
  });

  it('keeps nested section links and unique heading IDs in the article route', async () => {
    fixture = TestBed.createComponent(BlogArticle);
    fixture.componentRef.setInput('slug', 'chapters');
    TestBed.tick();
    http.expectOne('content/blog/chapters.json').flush({
      ...postFile('chapters', ''),
      headings: [
        { title: 'First', level: 2, id: 'user-content-section-first' },
        { title: 'First', level: 3, id: 'user-content-section-first-2' },
      ],
      blocks: [
        { type: 'html', html: '<h1>Chapters</h1>' },
        {
          type: 'html',
          html: '<h2 id="user-content-section-first">First</h2><h3 id="user-content-section-first-2">First</h3>',
        },
      ],
    });
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelectorAll('h1')).toHaveLength(1);
    expect(host.querySelectorAll('nav .entries a')).toHaveLength(2);
    expect(
      host.querySelector('nav [aria-current="location"]')?.getAttribute('href')
    ).toBe('/blog/chapters#user-content-section-first');
    expect(host.querySelector('nav a.child')?.getAttribute('href')).toBe(
      '/blog/chapters#user-content-section-first-2'
    );
    expect(host.querySelector('h3')?.id).toBe('user-content-section-first-2');
  });

  it('sanitizes article HTML while retaining generated footnotes and task markers', async () => {
    fixture = TestBed.createComponent(BlogArticle);
    fixture.componentRef.setInput('slug', 'hello-world');
    TestBed.tick();

    http
      .expectOne('content/blog/hello-world.json')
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
    ).toBe('/blog/hello-world#user-content-fn-note');
    expect(article.querySelector('#user-content-fn-note')?.textContent).toBe(
      'Footnote'
    );
    expect(article.querySelector('#main-content, [style], img')).toBeNull();
    const task = article.querySelector('input');
    expect(task?.checked).toBe(true);
    expect(task?.disabled).toBe(true);
  });

  it('renders post images and generated diagrams without embedding external content', async () => {
    fixture = TestBed.createComponent(BlogArticle);
    fixture.componentRef.setInput('slug', 'hello-world');
    TestBed.tick();
    http.expectOne('content/blog/hello-world.json').flush({
      ...postFile('hello-world', 'Example'),
      blocks: [
        {
          type: 'html',
          html: '<h1>Example</h1><iframe src="https://figma.com"></iframe>',
        },
        {
          type: 'image',
          path: 'images/blog/hello-world/diagram.avif',
          alt: 'Sketch',
        },
        { type: 'mermaid', width: 400, height: 300, alt: 'Result' },
      ],
    });
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('iframe')).toBeNull();
    expect(
      host.querySelector('img[alt="Sketch"]')?.getAttribute('src')
    ).toContain('/images/blog/hello-world/diagram.avif');
    const frame =
      host.querySelector<HTMLImageElement>('img[alt="Sketch"]')?.parentElement;
    expect(frame?.style.aspectRatio).toBe('800 / 600');
    const link = frame?.closest('a');
    expect(link?.href).toContain('/images/blog/hello-world/diagram.avif');
    expect(link?.target).toBe('_blank');
    expect(link?.relList.contains('noopener')).toBe(true);
    expect(
      host.querySelector('img[alt="Result"]')?.getAttribute('src')
    ).toContain('content/blog/hello-world/diagram-2.svg');
  });

  it('cancels an earlier request while switching posts', async () => {
    fixture = TestBed.createComponent(BlogArticle);
    fixture.componentRef.setInput('slug', 'first');
    TestBed.tick();
    const stale = http.expectOne('content/blog/first.json');
    fixture.componentRef.setInput('slug', 'second');
    TestBed.tick();
    expect(stale.cancelled).toBe(true);
    http
      .expectOne('content/blog/second.json')
      .flush(postFile('second', 'New post'));
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('New post');
  });

  it.each([
    { ...postFile('hello-world', ''), blocks: [{ type: 'image', path: 123 }] },
    {
      ...postFile('hello-world', ''),
      blocks: [
        {
          type: 'image',
          path: 'images/blog/other/private.avif',
          alt: 'Wrong',
        },
      ],
    },
    {
      ...postFile('hello-world', ''),
      blocks: [
        { type: 'figma', embedUrl: 'https://embed.figma.com/design/Ab12' },
      ],
    },
    postFile('wrong-article', 'Other article'),
  ])('rejects invalid article data for $slug', async (response) => {
    fixture = TestBed.createComponent(BlogArticle);
    fixture.componentRef.setInput('slug', 'hello-world');
    TestBed.tick();
    http.expectOne('content/blog/hello-world.json').flush(response);
    await fixture.whenStable();

    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      'Could not load'
    );
    expect(host.querySelector('article')).toBeNull();
  });

  it.each(['../secret', 'index', 'unknown.json'])(
    'never requests an unsafe slug %s',
    async (slug) => {
      fixture = TestBed.createComponent(BlogArticle);
      fixture.componentRef.setInput('slug', slug);
      await fixture.whenStable();

      http.expectNone(() => true);
      expect(
        fixture.nativeElement.querySelector('app-not-found-view')
      ).toBeTruthy();
    }
  );

  it('shows the not-found view for an HTTP 404', async () => {
    fixture = TestBed.createComponent(BlogArticle);
    fixture.componentRef.setInput('slug', 'missing-note');
    TestBed.tick();

    http
      .expectOne('content/blog/missing-note.json')
      .flush('nope', { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    expect(
      fixture.nativeElement.querySelector('app-not-found-view')
    ).toBeTruthy();
    expect(fixture.nativeElement.textContent).not.toContain('Loading article.');
    expect(
      document.querySelector('meta[name="robots"]')?.getAttribute('content')
    ).toContain('noindex');
    expect(document.title).toBe('404 | DOGITECT');
  });

  it('keeps metadata for a direct article when reloading its body fails', async () => {
    const post = postFile('first-note', 'Some text');
    TestBed.inject(Seo).setBlogPostSeo(post);
    const schema = document.getElementById('page-specific-jsonld');
    expect(schema?.textContent).toContain('BlogPosting');
    fixture = TestBed.createComponent(BlogArticle);
    fixture.componentRef.setInput('slug', post.slug);
    TestBed.tick();
    http.expectOne('content/blog/first-note.json').flush(null, {
      status: 503,
      statusText: 'Service Unavailable',
    });
    await fixture.whenStable();
    expect(document.getElementById('page-specific-jsonld')).toBe(schema);
    expect(document.title).toBe('first-note | DOGITECT');
  });

  it.each(['index', 'article'])(
    'drops the previous %s metadata when an article fails and tracks only its successful retry',
    async (source) => {
      const seo = TestBed.inject(Seo);
      const previous = postFile('previous', 'Old');
      const gtag = vi.fn();
      vi.stubGlobal('gtag', gtag);
      if (source === 'index') {
        seo.setBlogSeo([previous]);
      } else {
        seo.setBlogPostSeo(previous);
      }
      expect(
        document.getElementById('page-specific-jsonld')?.textContent
      ).toContain('previous');
      gtag.mockClear();
      fixture = TestBed.createComponent(BlogArticle);
      fixture.componentRef.setInput('slug', 'retry-note');
      TestBed.tick();

      const url = 'content/blog/retry-note.json';
      http.expectOne(url).flush('unavailable', {
        status: 503,
        statusText: 'Service Unavailable',
      });
      await fixture.whenStable();
      const element = fixture.nativeElement as HTMLElement;
      expect(element.querySelector('app-not-found-view')).toBeNull();
      expect(element.querySelector('[role="alert"]')?.textContent).toContain(
        'Could not load'
      );
      const canonical = 'https://dogitect.com/blog/retry-note';
      expect(
        document.querySelector('link[rel="canonical"]')?.getAttribute('href')
      ).toBe(canonical);
      expect(
        document
          .querySelector('meta[property="og:url"]')
          ?.getAttribute('content')
      ).toBe(canonical);
      expect(
        document
          .querySelector('meta[property="og:type"]')
          ?.getAttribute('content')
      ).toBe('website');
      expect(
        document.querySelector('meta[name="robots"]')?.getAttribute('content')
      ).not.toContain('noindex');
      expect(
        document.querySelector('meta[property="article:published_time"]')
      ).toBeNull();
      expect(document.getElementById('page-specific-jsonld')).toBeNull();
      expect(document.getElementById('breadcrumb-jsonld')).toBeNull();
      expect(gtag).not.toHaveBeenCalled();
      element.querySelector('button')?.click();
      TestBed.tick();
      http.expectOne(url).flush(postFile('retry-note', 'Recovered body'));
      await fixture.whenStable();
      expect(element.textContent).toContain('Recovered body');
      expect(
        document.getElementById('page-specific-jsonld')?.textContent
      ).toContain('BlogPosting');
      expect(gtag).toHaveBeenCalledExactlyOnceWith(
        'event',
        'page_view',
        expect.objectContaining({
          page_location: canonical,
          page_title: 'retry-note | DOGITECT',
          page_referrer:
            source === 'index'
              ? 'https://dogitect.com/blog'
              : 'https://dogitect.com/blog/previous',
        })
      );
    }
  );
});
