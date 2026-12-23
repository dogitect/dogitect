// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview About page with a full-viewport photograph. */

import { Component, inject } from '@angular/core';
import { ABOUT_IMAGE_PATH } from '../../../shared/images';
import { Seo } from '../../core/seo';
import { OptimizedImage } from '../../shared/optimized-image/optimized-image';

/** Present the full introduction to assistive technology from the first frame. */
@Component({
  selector: 'app-about',
  templateUrl: './about.html',
  styleUrl: './about.scss',
  imports: [OptimizedImage],
})
export class About {
  private readonly seo = inject(Seo);

  protected readonly introduction = "Hi, I'm Leon Xia";
  protected readonly imagePath: string = ABOUT_IMAGE_PATH;

  // A 1672 × 941 image covering a tall viewport is wider than the visible crop.
  protected readonly imageSizes = 'max(100vw, 177.7dvh)';

  constructor() {
    this.seo.setPageSeo('about');
  }
}
