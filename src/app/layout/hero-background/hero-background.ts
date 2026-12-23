// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Fixed full-viewport hero photograph. */

import { afterNextRender, Component, DestroyRef, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { HERO_IMAGE_PATH } from '../../../shared/images';
import { OptimizedImage } from '../../shared/optimized-image/optimized-image';

/** Full-screen hero background. */
@Component({
  selector: 'app-hero-background',
  imports: [OptimizedImage],
  templateUrl: './hero-background.html',
  styleUrl: './hero-background.scss',
})
export class HeroBackground {
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);

  protected readonly slogan = 'Hi';

  protected readonly heroImagePath: string = HERO_IMAGE_PATH;

  constructor() {
    afterNextRender(() => {
      this.dismissShellWhenReady();
    });
  }

  /** Drops the pre-bootstrap hero once this image can cover it. */
  private dismissShellWhenReady(): void {
    const shell = this.document.getElementById('hero-lcp');
    if (!shell) {
      return;
    }
    const image = this.document.querySelector('app-hero-background img');
    const dismiss = (): void => {
      shell.remove();
    };
    if (
      image instanceof HTMLImageElement &&
      image.complete &&
      image.naturalWidth > 0
    ) {
      dismiss();
      return;
    }
    image?.addEventListener('load', dismiss, { once: true });
    this.destroyRef.onDestroy(() =>
      image?.removeEventListener('load', dismiss)
    );
  }
}
