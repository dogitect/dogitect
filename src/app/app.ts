// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Root component: route-based shell with conditional layout. */

import {
  type Signal,
  afterNextRender,
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  Injector,
  PLATFORM_ID,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser, DOCUMENT } from '@angular/common';
import {
  Router,
  NavigationEnd,
  PRIMARY_OUTLET,
  RouterOutlet,
} from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs/operators';
import { Seo } from './core/seo';
import { Footer } from './layout/footer/footer';
import { HeroBackground } from './layout/hero-background/hero-background';
import { Navigation } from './layout/navigation/navigation';

/** Root application component with route-based conditional layout. */
@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  imports: [RouterOutlet, Navigation, HeroBackground, Footer],
})
export class App {
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly seoService = inject(Seo);
  private readonly mainContent =
    viewChild.required<ElementRef<HTMLElement>>('mainContent');

  /** Current route URL as signal, initialized from browser location. */
  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
      startWith(this.getInitialUrl())
    )
  );

  protected readonly skipLinkHref: Signal<string> = computed(
    () => `${(this.currentUrl() ?? '/').split('#')[0]}#main-content`
  );

  /** Whether to show the hero background (only on home page). */
  protected readonly showHeroBackground: Signal<boolean> = computed(() => {
    const tree = this.router.parseUrl(this.currentUrl() ?? '/');
    return !tree.root.children[PRIMARY_OUTLET];
  });

  /** Whether to show the footer (hide on home page). */
  protected readonly showFooter: Signal<boolean> = computed(
    () => !this.showHeroBackground()
  );

  constructor() {
    let previousPath = this.getInitialUrl().split(/[?#]/)[0];
    effect(() => {
      const url = this.currentUrl();
      if (!url) {
        return;
      }
      const path = url.split(/[?#]/)[0];
      if (path === previousPath) {
        return;
      }
      previousPath = path;
      if (!this.router.parseUrl(url).fragment) {
        afterNextRender(
          {
            write: () =>
              this.mainContent().nativeElement.focus({ preventScroll: true }),
          },
          { injector: this.injector }
        );
      }
    });

    effect(() => {
      if (this.showHeroBackground()) {
        this.seoService.setPageSeo('home');
      } else {
        // The static shell can outlive a pending home image or load on a deep link.
        this.document.getElementById('hero-lcp')?.remove();
      }
    });
  }

  protected skipToMain(event: MouseEvent): void {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    this.mainContent().nativeElement.focus();
  }

  /** Reads the URL before the first NavigationEnd. */
  private getInitialUrl(): string {
    if (isPlatformBrowser(this.platformId)) {
      return this.document.location.pathname + this.document.location.search;
    }
    return this.router.url;
  }
}
