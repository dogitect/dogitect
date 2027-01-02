// Copyright 2026 Leon Xia. MIT License.

import {
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
  viewChild,
  viewChildren,
  type ElementRef,
  type WritableSignal,
} from '@angular/core';
import projects from '../../../../content/projects/projects.json';
import { STATIC_PAGES } from '../../../shared/seo';
import { Seo } from '../../core/seo';
import { OptimizedImage } from '../../shared/optimized-image/optimized-image';
import { Stage } from './stage/stage';

const TRIGGER = 'shakespeare';

type StagePhase = 'idle' | 'loading' | 'playing' | 'failed';

interface Project {
  readonly title: string;
  readonly status: string;
  readonly description: string;
  readonly url: string;
  readonly brandColor: string;
  readonly artwork: string;
}

/** The project catalogue loads with the route, keeping the opening page small. */
@Component({
  selector: 'app-projects',
  imports: [OptimizedImage, Stage],
  templateUrl: './projects.html',
  styleUrl: './projects.scss',
  host: {
    '(document:keydown)': 'onKey($event)',
    '(document:focusin)': 'matched = 0; cancelHover()',
    '(window:blur)': 'matched = 0; cancelHover()',
    '(window:pagehide)': 'stageRequested.set(false)',
  },
})
export class Projects {
  private readonly triggers =
    viewChildren<ElementRef<HTMLButtonElement>>('trigger');
  private hoverTimer = 0;
  private pending = -1;
  private last?: { x: number; y: number };
  private touchLock = 0;

  protected readonly heading: string = STATIC_PAGES.projects.title;
  protected readonly projects: readonly Project[] = projects;
  protected readonly activeIndex: WritableSignal<number> = signal(0);
  protected readonly stageRequested: WritableSignal<boolean> = signal(false);
  protected matched = 0;

  // Query template references so the Stage class stays in the deferred bundle.
  private readonly stage = viewChild('stage');
  private readonly stageFailed = viewChild('stageFailed');
  private readonly stagePhase = computed((): StagePhase => {
    if (this.stageFailed()) {
      return 'failed';
    }
    if (!this.stageRequested()) {
      return 'idle';
    }
    return this.stage() ? 'playing' : 'loading';
  });

  constructor() {
    inject(Seo).setPageSeo('projects');
    inject(DestroyRef).onDestroy(() => this.cancelHover());
  }

  // Remember only how far through the word we are. Leave typing untouched.
  protected onKey(event: KeyboardEvent): void {
    const phase = this.stagePhase();
    if (phase === 'failed') {
      return;
    }
    if (phase !== 'idle') {
      // Only guard the gap before the modal makes the page inert.
      if (event.key === 'Escape') {
        this.stageRequested.set(false);
      } else if (
        phase === 'loading' &&
        (event.key === 'Enter' || event.key === ' ') &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        event.target instanceof HTMLElement &&
        event.target.closest('button, a[href]')
      ) {
        event.preventDefault();
      }
      return;
    }
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event
        .composedPath()
        .some(
          (node) =>
            node instanceof HTMLElement &&
            (node.isContentEditable ||
              node.matches(
                'input, textarea, select, [contenteditable], [role="textbox"]'
              ))
        )
    ) {
      this.matched = 0;
      return;
    }
    if (event.key === 'Shift' || event.key === 'CapsLock') {
      return;
    }
    const key = event.key.toLowerCase();
    if (key === TRIGGER[this.matched]) {
      this.matched++;
    } else {
      this.matched = key === TRIGGER[0] ? 1 : 0;
    }
    if (this.matched === TRIGGER.length) {
      this.matched = 0;
      this.stageRequested.set(true);
    }
  }

  private select(index: number): void {
    this.cancelHover();
    this.activeIndex.set(index);
  }

  protected activate(event: MouseEvent, index: number): void {
    this.last = { x: event.clientX, y: event.clientY };
    this.select(index);
  }

  protected press(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') {
      this.touchLock = performance.now() + 750;
    }
    this.cancelHover();
  }

  protected cancelHover(): void {
    window.clearTimeout(this.hoverTimer);
    this.pending = -1;
  }

  protected resetPointer(): void {
    this.cancelHover();
    this.last = undefined;
  }

  // Open only after a brief intentional hover. Moving panels cannot select
  // another project under a resting pointer. A fast trip to the link is safe.
  protected onPointerMove(event: PointerEvent, index: number): void {
    if (
      event.pointerType !== 'mouse' ||
      event.buttons ||
      this.touchLock > performance.now()
    ) {
      return;
    }
    if (event.clientX === this.last?.x && event.clientY === this.last.y) {
      return;
    }
    this.last = { x: event.clientX, y: event.clientY };
    if (index === this.activeIndex()) {
      this.cancelHover();
      return;
    }
    if (this.pending === index) {
      return;
    }
    this.cancelHover();
    this.pending = index;
    this.hoverTimer = window.setTimeout(() => this.select(index), 85);
  }

  protected step(event: KeyboardEvent, index: number): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) {
      return;
    }
    const length = this.projects.length;
    const choices: Record<string, number> = {
      ArrowRight: (index + 1) % length,
      ArrowLeft: (index + length - 1) % length,
      ArrowDown: (index + 1) % length,
      ArrowUp: (index + length - 1) % length,
      Home: 0,
      End: length - 1,
    };
    const next = choices[event.key];
    if (typeof next !== 'number') {
      return;
    }
    event.preventDefault();
    this.select(next);
    this.triggers()[next]?.nativeElement.focus();
  }
}
