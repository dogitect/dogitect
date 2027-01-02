// Copyright 2027 Leon Xia. MIT License.

import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  signal,
  untracked,
  viewChild,
  type ElementRef,
  type InputSignal,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, Scroll } from '@angular/router';
import { filter } from 'rxjs';
import type { ArticleHeading } from '../../../shared/blog';
import type { Insight } from '../../../shared/insights';

/** Subscribe in the routed component, before a slow article request resolves. */
export function readerScroll(): Signal<Scroll | undefined> {
  return toSignal(
    inject(Router).events.pipe(filter((event) => event instanceof Scroll))
  );
}

/** Keep the route and its query when the document has a root base URL. */
export function readerPath(path: () => string): Signal<string> {
  const router = inject(Router);
  const query = toSignal(inject(ActivatedRoute).queryParams, {
    requireSync: true,
  });
  return computed(() =>
    router.serializeUrl(
      router.createUrlTree([path()], { queryParams: query() })
    )
  );
}

@Component({
  selector: 'app-reader-outline',
  imports: [NgTemplateOutlet],
  templateUrl: './reader-outline.html',
  styleUrl: './reader-outline.scss',
})
export class ReaderOutline {
  readonly headings: InputSignal<readonly ArticleHeading[]> =
    input.required<readonly ArticleHeading[]>();
  readonly content: InputSignal<HTMLElement> = input.required<HTMLElement>();
  readonly path: InputSignal<string> = input.required<string>();
  readonly scroll: InputSignal<Scroll | undefined> = input<Scroll>();
  readonly report: InputSignal<Insight | undefined> = input<Insight>();
  protected readonly links: Signal<
    readonly (ArticleHeading & { href: string })[]
  > = computed(() =>
    this.headings().map((item) => ({
      ...item,
      href: this.path() + '#' + encodeURIComponent(item.id),
    }))
  );
  protected readonly current: WritableSignal<string> = signal('');
  private readonly router = inject(Router);
  private readonly lifetime = inject(DestroyRef);
  private readonly sheet = viewChild<ElementRef<HTMLDialogElement>>('sheet');
  private readonly trigger =
    viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly rail = viewChild<ElementRef<HTMLElement>>('rail');
  private readonly desktop =
    typeof matchMedia === 'function'
      ? matchMedia('(min-width: 1200px)')
      : undefined;
  protected readonly compact: WritableSignal<boolean> = signal(
    this.desktop?.matches === false
  );
  private frame = 0;
  private intent = 0;
  private pinnedAt?: number;
  private targets: HTMLElement[] = [];
  private readonly header = document.querySelector(
    'app-navigation header.navigation'
  );

  constructor() {
    const resize = (): void => {
      this.sheet()?.nativeElement.close();
      this.compact.set(this.desktop?.matches === false);
      this.schedule();
    };
    this.desktop?.addEventListener('change', resize);
    window.addEventListener('scroll', this.schedule, { passive: true });
    window.addEventListener('resize', this.schedule);
    window.visualViewport?.addEventListener('resize', this.schedule);
    this.lifetime.onDestroy(() => {
      this.desktop?.removeEventListener('change', resize);
      window.removeEventListener('scroll', this.schedule);
      window.removeEventListener('resize', this.schedule);
      window.visualViewport?.removeEventListener('resize', this.schedule);
      if (this.frame) {
        cancelAnimationFrame(this.frame);
      }
    });

    afterRenderEffect((cleanup) => {
      const body = this.content();
      const entries = this.headings();
      this.path();
      this.intent++;
      this.pinnedAt = undefined;
      this.targets = entries.flatMap(({ id }) => {
        const target = this.find(id);
        return target ? [target] : [];
      });
      this.current.set(entries[0]?.id ?? '');
      const sizes =
        typeof ResizeObserver !== 'undefined'
          ? new ResizeObserver(this.schedule)
          : undefined;
      sizes?.observe(body);
      if (this.header) {
        sizes?.observe(this.header);
      }
      body.addEventListener('click', this.followNote);
      this.schedule();
      cleanup(() => {
        sizes?.disconnect();
        body.removeEventListener('click', this.followNote);
      });
    });
    afterRenderEffect(() => {
      const event = this.scroll();
      const path = this.path();
      if (
        !event ||
        event.scrollBehavior === 'manual' ||
        this.router.url.split('#')[0].replace(/\/(?=\?|$)/, '') !== path ||
        event.routerEvent.id !== this.router.lastSuccessfulNavigation()?.id
      ) {
        return;
      }
      untracked(() => {
        this.pinnedAt = undefined;
        if (event.position) {
          // The router may have tried to restore before the article had any height.
          if (Math.abs(scrollY - event.position[1]) > 1) {
            window.scrollTo({ top: event.position[1], behavior: 'instant' });
          }
        } else if (event.anchor) {
          this.jump(event.anchor, false);
        }
        this.schedule();
      });
    });
    afterRenderEffect(() => {
      this.current();
      this.rail();
      this.keepVisible();
    });
  }

  private find(id: string): HTMLElement | undefined {
    const target = document.getElementById(id);
    return target && this.content().contains(target) ? target : undefined;
  }
  private get headerBottom(): number {
    return Math.max(0, this.header?.getBoundingClientRect().bottom ?? 0);
  }
  private readonly schedule = (): void => {
    if (
      this.frame ||
      this.lifetime.destroyed ||
      typeof requestAnimationFrame !== 'function'
    ) {
      return;
    }
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      const view = window.visualViewport;
      const bottom = view
        ? Math.min(innerHeight, view.offsetTop + view.height)
        : innerHeight;
      const middle = (this.headerBottom + bottom) / 2;
      const limit = Math.max(
        0,
        document.documentElement.scrollHeight - innerHeight
      );
      if (
        this.pinnedAt !== undefined &&
        Math.abs(Math.min(limit, this.pinnedAt) - scrollY) < 1
      ) {
        this.keepVisible();
        return;
      }
      this.pinnedAt = undefined;
      let active = this.targets[0];
      if (scrollY > 0) {
        for (const target of this.targets) {
          if (!target.getClientRects().length) {
            continue;
          }
          if (target.getBoundingClientRect().top > middle) {
            break;
          }
          active = target;
        }
      }
      if (active) {
        this.current.set(active.id);
      }
      this.keepVisible();
    });
  };
  private keepVisible(): void {
    const rail = this.rail()?.nativeElement;
    const current = rail?.querySelector('a[aria-current="location"]');
    if (!rail || !current || rail.scrollHeight <= rail.clientHeight) {
      return;
    }
    const bounds = rail.getBoundingClientRect();
    const item = current.getBoundingClientRect();
    if (item.top < bounds.top) {
      rail.scrollTop += item.top - bounds.top;
    } else if (item.bottom > bounds.bottom) {
      rail.scrollTop += item.bottom - bounds.bottom;
    }
  }

  protected open(): void {
    const dialog = this.sheet()?.nativeElement;
    dialog?.showModal();
    dialog?.querySelector('button')?.focus({ preventScroll: true });
    this.keepVisible();
  }
  protected close(): void {
    this.sheet()?.nativeElement.close();
    this.trigger()?.nativeElement.focus({ preventScroll: true });
  }

  private readonly followNote = (event: MouseEvent): void => {
    const link =
      event.target instanceof Element ? event.target.closest('a') : null;
    const href = link?.getAttribute('href');
    if (href?.startsWith(this.path() + '#')) {
      const id = this.router.parseUrl(href).fragment;
      if (id && this.find(id)) {
        void this.activate(event, id, href);
      }
    }
  };

  protected async activate(
    event: MouseEvent,
    id: string,
    href: string
  ): Promise<void> {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return;
    }
    event.preventDefault();
    const ticket = ++this.intent;
    this.sheet()?.nativeElement.close();
    if (
      this.router.url !== href &&
      !(await this.router.navigateByUrl(href, { scroll: 'manual' }))
    ) {
      return;
    }
    if (!this.lifetime.destroyed && ticket === this.intent) {
      this.jump(id, event.detail === 0);
    }
  }
  private jump(id: string, keyboard: boolean): void {
    const target = this.find(id);
    if (!target) {
      return;
    }
    for (
      let parent = target.parentElement;
      parent;
      parent = parent.parentElement
    ) {
      if (parent instanceof HTMLDetailsElement) {
        parent.open = true;
      }
    }
    if (keyboard) {
      if (!target.hasAttribute('tabindex')) {
        target.tabIndex = -1;
        target.addEventListener(
          'blur',
          () => target.removeAttribute('tabindex'),
          { once: true }
        );
      }
      target.focus({ preventScroll: true });
    }
    window.scrollTo({
      top:
        window.scrollY +
        target.getBoundingClientRect().top -
        this.headerBottom -
        24,
      behavior: 'instant',
    });
    if (this.targets.includes(target)) {
      this.current.set(id);
      this.pinnedAt = window.scrollY;
    } else {
      this.pinnedAt = undefined;
      this.schedule();
    }
  }
}
