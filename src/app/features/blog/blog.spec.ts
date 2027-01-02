// Copyright 2026 Leon Xia. MIT License.

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { applyDocumentMeta } from '../../../shared/seo/document-meta';
import { blogIndexMeta } from '../../../shared/seo';
import { Blog } from './blog';

describe('Blog', () => {
  let fixture: ComponentFixture<Blog>;
  let http: HttpTestingController;
  let originalHead: string;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Blog],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    originalHead = document.head.innerHTML;
    http = TestBed.inject(HttpTestingController);
  });

  function render(): void {
    fixture = TestBed.createComponent(Blog);
    TestBed.tick();
  }

  afterEach(() => {
    document.head.innerHTML = originalHead;
    vi.unstubAllGlobals();
    http.verify();
  });

  it('shows a Draft mark when the index includes a draft', async () => {
    render();
    expect(fixture.nativeElement.textContent).toContain('Loading posts.');

    const index = http.expectOne('content/blog/index.json');
    expect(index.request.cache).toBe('no-cache');
    index.flush([
      {
        slug: 'hello-world',
        title: 'Hello world',
        description: 'A draft note kept off the published site.',
        summary: 'Short introduction.',
        date: '2026-01-01',
        categories: ['Hello'],
        cover: 'images/blog/default-cover.avif',
        draft: true,
      },
    ]);
    await fixture.whenStable();

    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('h1')?.textContent).toBe('Blog');
    expect(host.querySelector('a')?.getAttribute('href')).toBe(
      '/blog/hello-world'
    );
    const text = host.textContent ?? '';
    expect(text).toContain('Hello world');
    expect(text).toContain('Draft');
    expect(host.querySelector('.publication__link p')?.textContent).toBe(
      'Short introduction.'
    );
    expect(host.querySelector('.publication__link svg')).toBeNull();
    expect(text).toContain('Jan 2026');
    expect(text).not.toContain('Loading posts.');
  });

  it('keeps the Worker list until a successful retry confirms an empty index', async () => {
    const post = {
      slug: 'first-note',
      title: 'First note',
      description: 'A note.',
      summary: 'A short note.',
      date: '2026-12-01',
      categories: ['Notes'],
      cover: 'images/blog/default-cover.avif',
      draft: false,
    };
    const html = applyDocumentMeta(
      '<head><title>Home</title><link rel="canonical" href="" /></head>',
      blogIndexMeta([post])
    );
    document.head.innerHTML = new DOMParser().parseFromString(
      html,
      'text/html'
    ).head.innerHTML;
    const list = document.getElementById('page-specific-jsonld');
    expect(list?.textContent).toContain('First note');
    const gtag = vi.fn();
    vi.stubGlobal('gtag', gtag);
    render();
    expect(document.getElementById('page-specific-jsonld')).toBe(list);
    http.expectOne('content/blog/index.json').flush(null, {
      status: 503,
      statusText: 'Service Unavailable',
    });
    await fixture.whenStable();
    expect(document.getElementById('page-specific-jsonld')).toBe(list);
    expect(gtag).not.toHaveBeenCalled();
    fixture.nativeElement.querySelector('button')?.click();
    TestBed.tick();
    expect(document.getElementById('page-specific-jsonld')).toBe(list);
    http.expectOne('content/blog/index.json').flush([]);
    await fixture.whenStable();
    expect(document.getElementById('page-specific-jsonld')).toBeNull();
    expect(gtag).toHaveBeenCalledExactlyOnceWith(
      'event',
      'page_view',
      expect.objectContaining({ page_location: 'https://dogitect.com/blog' })
    );
  });

  it('shows an error when the index fails', async () => {
    render();
    http
      .expectOne('content/blog/index.json')
      .flush('nope', { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Could not load posts.');
    expect(text).not.toContain('Loading posts.');
    const host: HTMLElement = fixture.nativeElement;
    host.querySelector('button')?.click();
    TestBed.tick();
    http.expectOne('content/blog/index.json').flush([]);
    await fixture.whenStable();
    expect(host.textContent).toContain('No posts published yet.');
  });
});
