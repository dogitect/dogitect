// Copyright 2026 Leon Xia. MIT License.

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Insights } from './insights';

describe('Insights', () => {
  let fixture: ComponentFixture<Insights>;
  let http: HttpTestingController;
  let reducedMotionQuery: EventTarget;

  beforeEach(async () => {
    reducedMotionQuery = new EventTarget();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi
        .fn()
        .mockImplementation((query: string) =>
          Object.assign(
            query === '(prefers-reduced-motion: reduce)'
              ? reducedMotionQuery
              : new EventTarget(),
            { matches: false, media: query }
          )
        ),
    });

    await TestBed.configureTestingModule({
      imports: [Insights],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Insights);
    http = TestBed.inject(HttpTestingController);
    TestBed.tick();
  });

  afterEach(() => {
    http.verify();
  });

  it('renders an empty state when there are no cases', async () => {
    http.expectOne('content/insights/index.json').flush([]);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('No insights yet.');
  });

  it('keeps the case list empty until the content loads', () => {
    const request = http.expectOne('content/insights/index.json');
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelectorAll('article')).toHaveLength(0);
    expect(host.querySelector('.nav-indicator')).toBeNull();
    request.flush([]);
    expect(fixture.nativeElement.textContent).toContain('Loading insights.');
  });

  it('links to each standalone article and prioritizes the first photograph', async () => {
    http.expectOne('content/insights/index.json').flush(
      ['first', 'second'].map((slug) => ({
        slug,
        title: slug,
        description: 'Example',
        subtitle: 'Case',
        imagePath: 'images/solutions/ai-work-agent.avif',
      }))
    );
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('h1')?.textContent).toBe('Insights');
    const images = host.querySelectorAll<HTMLImageElement>('article img');
    expect(images[0]?.getAttribute('fetchpriority')).toBe('high');
    expect(images[1]?.getAttribute('fetchpriority')).toBe('auto');
    expect(images[1]?.getAttribute('loading')).toBe('eager');
    const links = host.querySelectorAll('article a');
    expect(Array.from(links, (link) => link.getAttribute('href'))).toEqual([
      '/insights/first',
      '/insights/second',
    ]);
    expect(links[0]?.getAttribute('aria-label')).toBe('Read More — first');
    expect(links[1]?.closest('article')?.hasAttribute('inert')).toBe(true);
  });

  it('hands focus and clicks to the same case as the indicator across half a viewport', async () => {
    try {
      vi.stubGlobal('innerHeight', 2000);
      vi.stubGlobal('scrollY', 1000);
      http.expectOne('content/insights/index.json').flush(
        ['first', 'second'].map((slug) => ({
          slug,
          title: slug,
          description: 'Case',
          subtitle: 'Example',
          imagePath: 'images/solutions/ai-customer-service.avif',
        }))
      );
      await fixture.whenStable();
      const host: HTMLElement = fixture.nativeElement;
      const current = (): string | null | undefined =>
        host.querySelector('.nav-indicator__current')?.textContent;
      const interactive = (): string | null | undefined =>
        host.querySelector('article:not([inert]) h2')?.textContent;
      await vi.waitFor(() =>
        expect(host.querySelector('article')?.style.transform).toContain(
          'scale(0.975)'
        )
      );
      expect(current()).toBe('1');
      expect(interactive()).toBe('first');
      vi.stubGlobal('scrollY', 1001);
      window.dispatchEvent(new Event('scroll'));
      await vi.waitFor(() => expect(current()).toBe('2'));
      expect(interactive()).toBe('second');
      expect(host.querySelector('article')?.style.pointerEvents).toBe('none');
      expect(host.querySelectorAll('article:not([inert])')).toHaveLength(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('switches to the reading layout when reduced motion is enabled on desktop', async () => {
    http.expectOne('content/insights/index.json').flush([
      {
        slug: 'first',
        title: 'First',
        subtitle: 'A short introduction',
        description: 'First insight description',
        imagePath: 'images/solutions/ai-work-agent.avif',
      },
    ]);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.insight-slide')).toBeTruthy();
    expect(host.textContent).toContain('A short introduction');
    expect(host.textContent).not.toContain('First insight description');
    reducedMotionQuery.dispatchEvent(
      Object.assign(new Event('change'), { matches: true })
    );
    await fixture.whenStable();

    expect(host.querySelector('.insight-slide')).toBeNull();
    expect(host.textContent).toContain('A short introduction');
    expect(host.textContent).toContain('First insight description');
    expect(host.querySelector('#insight-first a')?.getAttribute('href')).toBe(
      '/insights/first'
    );
  });
});
