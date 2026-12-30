// Copyright 2026 Leon Xia. MIT License.

import {
  Component,
  computed,
  inject,
  signal,
  viewChild,
  type WritableSignal,
} from '@angular/core';
import projects from '../../../../content/projects/projects.json';
import { STATIC_PAGES } from '../../../shared/seo';
import { ImageUrls } from '../../core/image-urls';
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
  readonly closeUp: string;
}

/** The project catalog loads with the route, keeping the opening page small. */
@Component({
  selector: 'app-projects',
  imports: [OptimizedImage, Stage],
  templateUrl: './projects.html',
  styleUrl: './projects.scss',
  host: {
    '(document:keydown)': 'onKey($event)',
    '(document:focusin)': 'matched = 0',
    '(window:blur)': 'matched = 0',
    '(window:pagehide)': 'stageRequested.set(false)',
  },
})
export class Projects {
  private readonly images = inject(ImageUrls);

  protected readonly heading: string = STATIC_PAGES.projects.title;
  protected readonly projects: readonly Project[] = projects.map((project) => ({
    ...project,
    closeUp: this.images.src(project.artwork, 480),
  }));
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

  // A stationary pointer after a route change should not override the first card.
  protected onPointerMove(event: PointerEvent, index: number): void {
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      this.activeIndex.set(index);
    }
  }
}
