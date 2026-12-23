// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Header navigation with a light-dismiss popover. */

import {
  type WritableSignal,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NAVIGATION_PAGES } from '../../../shared/seo';

/** Single entry in the top navigation bar. */
interface NavItem {
  readonly label: string;
  readonly href: string;
  /** True when only this exact URL is the current page. */
  readonly exact: boolean;
}

/** Header navigation with hamburger menu. */
@Component({
  selector: 'app-navigation',
  templateUrl: './navigation.html',
  styleUrl: './navigation.scss',
  imports: [RouterLink, RouterLinkActive],
  host: {
    '(document:keydown.escape)': 'dismissFallback()',
    '(document:click)': 'dismissFallbackOutside($event)',
  },
})
export class Navigation {
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly menu = viewChild.required<ElementRef<HTMLElement>>('menu');
  private readonly toggle =
    viewChild.required<ElementRef<HTMLButtonElement>>('toggle');

  protected readonly supportsPopover: boolean =
    typeof this.document.documentElement.showPopover === 'function';
  protected readonly isMenuOpen: WritableSignal<boolean> = signal(false);

  protected readonly navItems: readonly NavItem[] = [
    { label: 'Overview', href: '/', exact: true },
    ...NAVIGATION_PAGES.map(({ title, path }) => ({
      label: title,
      href: path,
      exact: false,
    })),
  ];

  protected toggleFallback(): void {
    if (!this.supportsPopover) {
      this.isMenuOpen.update((open) => !open);
    }
  }

  protected updatePopoverState(event: ToggleEvent): void {
    this.isMenuOpen.set(event.newState === 'open');
  }

  protected dismissFallback(): void {
    if (!this.supportsPopover && this.isMenuOpen()) {
      this.closeMenu();
    }
  }

  protected dismissFallbackOutside(event: MouseEvent): void {
    if (!event.composedPath().includes(this.host.nativeElement)) {
      this.dismissFallback();
    }
  }

  protected closeOnNavigation(event: MouseEvent): void {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    this.closeMenu();
  }

  private closeMenu(): void {
    const menu = this.menu().nativeElement;
    if (menu.contains(this.document.activeElement)) {
      this.toggle().nativeElement.focus({ preventScroll: true });
    }
    if (this.supportsPopover) {
      menu.hidePopover();
    }
    this.isMenuOpen.set(false);
  }
}
