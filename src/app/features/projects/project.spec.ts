// Copyright 2027 Leon Xia. MIT License.

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { DEFAULT_BLOG_COVER } from '../../../shared/blog';
import { Project } from './project';

describe('Project details', () => {
  it('retains the project and its website when the article index fails', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    const fixture = TestBed.createComponent(Project);
    fixture.componentRef.setInput('slug', 'pinax');
    TestBed.tick();
    const http = TestBed.inject(HttpTestingController);
    http
      .expectOne('content/blog/index.json')
      .flush(null, { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('h1')?.textContent).toBe('Pinax');
    expect(host.querySelector('a[href^="/blog/"]')).toBeNull();
    expect(host.querySelector('a[target="_blank"]')?.getAttribute('href')).toBe(
      'https://pinax.dogitect.com'
    );
    http.verify();
  });

  it('keeps the website link, tracks the current slug and links only available posts', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    const fixture = TestBed.createComponent(Project);
    const host: HTMLElement = fixture.nativeElement;
    const http = TestBed.inject(HttpTestingController);
    for (const [name, next] of [
      ['Etra', 'arcus'],
      ['Arcus', 'krios'],
      ['Krios', 'serio'],
      ['Serio', 'pinax'],
      ['Pinax', 'rune'],
      ['Rune', 'etra'],
    ]) {
      const slug = name.toLowerCase();
      fixture.componentRef.setInput('slug', slug);
      TestBed.tick();
      if (name === 'Etra') {
        http.expectOne('content/blog/index.json').flush([
          {
            title: 'Architecture',
            slug: 'demo',
            categories: ['Arcus'],
            description: 'Example',
            summary: 'A short example.',
            date: '2026-12-12',
            cover: DEFAULT_BLOG_COVER,
            draft: false,
          },
        ]);
      } else {
        http.expectNone('content/blog/index.json');
      }
      await fixture.whenStable();
      expect(host.querySelector('h1')?.textContent).toBe(name);
      expect(host.querySelectorAll('h2')).toHaveLength(2);
      expect(host.querySelector('.scene img')?.getAttribute('src')).toContain(
        '/images/projects/' + slug + '.avif'
      );
      if (slug === 'krios') {
        expect(host.textContent).toContain('simulated traffic');
        expect(host.textContent).toContain('p95');
      }
      expect(host.querySelector('.return a')?.getAttribute('href')).toBe(
        '/projects'
      );
      expect(host.querySelector('.next')?.getAttribute('href')).toBe(
        '/projects/' + next
      );
      expect(host.querySelector('a[href="/blog/demo"]') !== null).toBe(
        name === 'Arcus'
      );
      const external =
        host.querySelector<HTMLAnchorElement>('a[target="_blank"]');
      expect(!!host.querySelector('a[href="/contact"]')).toBe(name === 'Etra');
      if (name === 'Etra') {
        expect(external).toBeNull();
        expect(host.querySelector('.stage')).toBeNull();
      } else {
        expect(host.querySelector('.stage')?.textContent).toContain(
          ['krios', 'serio'].includes(slug) ? 'Alpha' : 'Beta'
        );
        expect(external?.href).toBe('https://' + slug + '.dogitect.com/');
        expect(external?.relList.contains('noopener')).toBe(true);
        expect(external?.relList.contains('noreferrer')).toBe(true);
      }
    }
    fixture.componentRef.setInput('slug', 'missing');
    await fixture.whenStable();
    expect(host.querySelector('app-not-found-view')).not.toBeNull();
    expect(document.title).toBe('404 | DOGITECT');
    http.verify();
  });
});
