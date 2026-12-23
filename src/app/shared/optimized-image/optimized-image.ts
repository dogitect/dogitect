// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Responsive image that fades in once the bitmap is decoded. */

import {
  IMAGE_LOADER,
  NgOptimizedImage,
  type ImageLoader,
} from '@angular/common';
import type { ElementRef } from '@angular/core';
import {
  type InputSignal,
  type Signal,
  type WritableSignal,
  afterRenderEffect,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { ImageUrls } from '../../core/image-urls';
import { FULL_SIZES } from '../../../shared/images';

interface ImageOptions {
  readonly key: string;
  readonly src: string;
  readonly priority: boolean;
  readonly widths: string | undefined;
  readonly loading: 'eager' | 'lazy' | undefined;
  readonly sizes: string;
}

/**
 * Renders an `<img>` for a logical path under `images/`.
 * The browser receives the stored AVIF file.
 */
@Component({
  selector: 'app-optimized-image',
  templateUrl: './optimized-image.html',
  styleUrl: './optimized-image.scss',
  imports: [NgOptimizedImage],
  providers: [
    {
      provide: IMAGE_LOADER,
      useFactory: (): ImageLoader => {
        const images = inject(ImageUrls);
        return ({ src, width }) => images.src(src, width);
      },
    },
  ],
})
export class OptimizedImage {
  private readonly images = inject(ImageUrls);

  /** Logical path, e.g. "images/solutions/inference-platform.avif". */
  readonly src: InputSignal<string> = input.required<string>();

  readonly alt: InputSignal<string> = input<string>('');

  readonly loading: InputSignal<'eager' | 'lazy'> = input<'eager' | 'lazy'>(
    'lazy'
  );

  readonly priority: InputSignal<boolean> = input(false);

  readonly aspectRatio: InputSignal<string | null> = input<string | null>(null);

  readonly sizes: InputSignal<string> = input<string>(FULL_SIZES);

  /** Fades the bitmap in once. Off when the image should be visible immediately. */
  readonly fadeIn: InputSignal<boolean> = input(true);

  // NgOptimizedImage locks its loading options after initialization. Recreate
  // the image when a case's priority or loading mode changes.
  protected readonly image: Signal<ImageOptions> = computed(() => {
    const src = this.src();
    const priority = this.priority();
    const loading = priority ? undefined : this.loading();
    const sizes = this.sizes();
    return {
      key: JSON.stringify([src, priority, loading, sizes]),
      src,
      priority,
      widths: this.images.widths(src),
      loading,
      sizes,
    };
  });

  /** Resets when `src` changes, then becomes true once the bitmap is decoded. */
  protected readonly loaded: WritableSignal<boolean> = linkedSignal({
    source: this.src,
    computation: () => false,
  });

  protected readonly imgRef: Signal<ElementRef<HTMLImageElement> | undefined> =
    viewChild<ElementRef<HTMLImageElement>>('img');

  constructor() {
    afterRenderEffect(() => {
      this.src();
      this.revealIfDecoded();
    });
  }

  protected reveal(event: Event): void {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || !img.complete) {
      return;
    }
    this.loaded.set(true);
  }

  private revealIfDecoded(): void {
    const img = this.imgRef()?.nativeElement;
    if (img?.complete && img.naturalWidth > 0) {
      this.loaded.set(true);
    }
  }
}
