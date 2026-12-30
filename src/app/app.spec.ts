// Copyright 2026 Leon Xia. MIT License.

import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { describe, it, expect, beforeEach } from 'vitest';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([{ path: '', pathMatch: 'full', children: [] }]),
      ],
    }).compileComponents();
  });

  it('should render navigation component', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-navigation')).toBeTruthy();
  });

  it.each([
    '/insights',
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
    expect(host.querySelector('.not-found__code')?.textContent).toBe('404');
    expect(
      document.querySelector('meta[name="robots"]')?.getAttribute('content')
    ).toBe('noindex, nofollow');
  });

  it('replaces the home hero with the footer on inner pages', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    router.resetConfig([{ path: 'contact', children: [] }]);
    await router.navigateByUrl('/contact');
    await fixture.whenStable();

    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('app-hero-background')).toBeNull();
    expect(host.querySelector('app-footer')).toBeTruthy();
  });

  it('discards the preloaded photo when leaving home before image load', async () => {
    const shell = document.createElement('img');
    shell.id = 'hero-lcp';
    document.body.prepend(shell);
    try {
      const fixture = TestBed.createComponent(App);
      await fixture.whenStable();
      expect(shell.isConnected).toBe(true);
      const router = TestBed.inject(Router);
      router.resetConfig([{ path: 'projects', children: [] }]);
      await router.navigateByUrl('/projects');
      await fixture.whenStable();
      expect(shell.isConnected).toBe(false);
    } finally {
      shell.remove();
    }
  });

  it('renders the hero inside main on the home route', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const main = (fixture.nativeElement as HTMLElement).querySelector(
      'main#main-content'
    );
    expect(main?.querySelector('app-hero-background')).toBeTruthy();
  });

  it('keeps the home layout with query parameters and a fragment', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    await TestBed.inject(Router).navigateByUrl(
      '/?utm_source=example#main-content'
    );
    await fixture.whenStable();

    const rendered = fixture.nativeElement as HTMLElement;
    expect(rendered.querySelector('app-hero-background')).toBeTruthy();
    expect(rendered.querySelector('app-footer')).toBeNull();
  });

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
