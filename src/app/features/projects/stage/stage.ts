// Copyright 2026 Leon Xia. MIT License.

import { NgOptimizedImage } from '@angular/common';
import {
  afterNextRender,
  Component,
  DestroyRef,
  type ElementRef,
  inject,
  output,
  type OutputEmitterRef,
  viewChild,
} from '@angular/core';
import projects from '../../../../../content/projects/projects.json';
import { Signature } from './signature';

@Component({
  selector: 'app-stage',
  imports: [NgOptimizedImage, Signature],
  templateUrl: './stage.html',
  styleUrl: './stage.scss',
})
export class Stage {
  private readonly theatre =
    viewChild.required<ElementRef<HTMLDialogElement>>('theatre');
  readonly dismissed: OutputEmitterRef<void> = output<void>();
  protected readonly acts: readonly string[] = ['I', 'II', 'III', 'IV', 'V'];
  protected readonly cast: readonly { title: string; mark: string }[] =
    projects.filter((item) => item.mark);

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const dialog = this.theatre().nativeElement;
      // The scrollable performance receives focus and the page becomes inert.
      dialog.showModal();

      // The static version has no fade-out animation to signal the end.
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      let timer: number | undefined;
      const scheduleStaticEnd = (): void => {
        window.clearTimeout(timer);
        if (reduced.matches) {
          timer = window.setTimeout(() => dialog.close(), 15_000);
        }
      };
      scheduleStaticEnd();
      reduced.addEventListener('change', scheduleStaticEnd);
      destroy.onDestroy(() => {
        reduced.removeEventListener('change', scheduleStaticEnd);
        window.clearTimeout(timer);
        dialog.close();
      });
    });
  }

  protected finish(event: AnimationEvent): void {
    // Descendant animations (including individual pen strokes) bubble too.
    if (event.target === event.currentTarget) {
      this.theatre().nativeElement.close();
    }
  }
}
