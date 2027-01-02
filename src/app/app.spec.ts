// Copyright 2026 Leon Xia. MIT License.

import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import {
  provideRouter,
  Router,
  withComponentInputBinding,
} from '@angular/router';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({}))
    );
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('reduced-motion'),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(
          routes,
          withComponentInputBinding({ queryParams: false })
        ),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders navigation and three reports on the Insights index', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    await TestBed.inject(Router).navigateByUrl('/insights');
    await fixture.whenStable();
    const compiled: HTMLElement = fixture.nativeElement;
    expect(compiled.querySelectorAll('main .publication__link')).toHaveLength(
      3
    );
    expect(compiled.querySelector('app-navigation')).toBeTruthy();
  });

  it.each([
    '/projects/unknown',
    '/insights/ai-work-agent',
    '/insights/hello-world?from=overview#introduction',
  ])('shows a noindex 404 for %s without redirecting', async (url) => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    router.resetConfig(routes);
    await fixture.whenStable();
    await router.navigateByUrl(url);
    await fixture.whenStable();

    const host: HTMLElement = fixture.nativeElement;
    expect(router.url).toBe(url);
    expect(host.querySelector('.detail')).toBeNull();
    expect(host.querySelector('app-navigation')).toBeTruthy();
    expect(host.querySelector('.not-found__code')?.textContent).toBe('404');
    expect(
      document.querySelector('meta[name="robots"]')?.getAttribute('content')
    ).toBe('noindex, nofollow');
  });

  it('keeps the footer on direct access pages only', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    const host: HTMLElement = fixture.nativeElement;
    for (const path of [
      '/privacy',
      '/bot',
      '/about',
      '/services',
      '/contact',
    ]) {
      await router.navigateByUrl(path);
      await fixture.whenStable();
      expect(!!host.querySelector('app-footer')).toBe(
        ['/privacy', '/bot'].includes(path)
      );
      expect(host.querySelector('app-hero-background')).toBeNull();
      expect(host.querySelector('app-navigation')).toBeTruthy();
    }
  });

  it.each(['/', '/?utm_source=example#main-content', '/?project=krios'])(
    'shows only the cabin at %s and releases it on navigation',
    async (url) => {
      const fixture = TestBed.createComponent(App);
      const router = TestBed.inject(Router);
      await router.navigateByUrl(url);
      await fixture.whenStable();
      const host: HTMLElement = fixture.nativeElement;
      expect(
        host.querySelector('main app-hero-background h1')?.textContent
      ).toBe('Hi');
      expect(host.querySelectorAll('.wordmark')).toHaveLength(1);
      expect(host.querySelectorAll('main canvas')).toHaveLength(1);
      expect(host.querySelector('app-footer, app-scene-preview')).toBeNull();
      expect(
        document.querySelector('link[rel="canonical"]')?.getAttribute('href')
      ).toBe('https://dogitect.com/');
      await router.navigateByUrl('/about');
      await fixture.whenStable();
      expect(host.querySelector('app-hero-background, canvas')).toBeNull();
    }
  );

  it('keeps the current path and query when the skip link focuses main', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const router = TestBed.inject(Router);
    router.resetConfig([{ path: 'contact', children: [] }]);
    await router.navigateByUrl('/contact?from=overview');
    await fixture.whenStable();

    const rendered = fixture.nativeElement as HTMLElement;
    const skipLink =
      rendered.querySelector<HTMLAnchorElement>('.skip-to-content');
    expect(skipLink?.getAttribute('href')).toBe(
      '/contact?from=overview#main-content'
    );
    skipLink?.focus();
    skipLink?.click();

    expect(router.url).toBe('/contact?from=overview');
    expect(document.activeElement).toBe(rendered.querySelector('main'));
  });
});
