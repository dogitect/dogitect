// Copyright 2026 Leon Xia. MIT License.

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Blog } from './blog';

describe('Blog', () => {
  let fixture: ComponentFixture<Blog>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Blog],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Blog);
    http = TestBed.inject(HttpTestingController);
    TestBed.tick();
  });

  afterEach(() => {
    http.verify();
  });

  it('shows a Draft mark when the index includes a draft', async () => {
    expect(fixture.nativeElement.textContent).toContain('Loading posts.');

    const index = http.expectOne('content/blog/index.json');
    expect(index.request.cache).toBe('no-cache');
    index.flush([
      {
        slug: 'hello-world',
        title: 'Hello world',
        description: 'A draft note kept off the published site.',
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
    expect(text).toContain('Jan 2026');
    expect(text).not.toContain('Loading posts.');
  });

  it('shows an error when the index fails', async () => {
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
