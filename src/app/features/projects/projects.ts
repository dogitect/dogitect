// Copyright 2026 Leon Xia. MIT License.

import { Component, inject, signal, type WritableSignal } from '@angular/core';
import projects from '../../../../content/projects/projects.json';
import { STATIC_PAGES } from '../../../shared/seo';
import { ImageUrls } from '../../core/image-urls';
import { Seo } from '../../core/seo';
import { OptimizedImage } from '../../shared/optimized-image/optimized-image';

interface Project {
  readonly title: string;
  readonly status: string;
  readonly description: string;
  readonly repository: string;
  readonly artwork: string;
  readonly closeUp: string;
}

/** The project catalog loads with the route, keeping the opening page small. */
@Component({
  selector: 'app-projects',
  imports: [OptimizedImage],
  templateUrl: './projects.html',
  styleUrl: './projects.scss',
})
export class Projects {
  private readonly images = inject(ImageUrls);

  protected readonly heading: string = STATIC_PAGES.projects.title;
  protected readonly projects: readonly Project[] = projects.map((project) => ({
    ...project,
    closeUp: this.images.src(project.artwork, 480),
  }));
  protected readonly activeIndex: WritableSignal<number> = signal(0);

  constructor() {
    inject(Seo).setPageSeo('projects');
  }

  // A stationary pointer after a route change should not override the first card.
  protected onPointerMove(event: PointerEvent, index: number): void {
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      this.activeIndex.set(index);
    }
  }
}
