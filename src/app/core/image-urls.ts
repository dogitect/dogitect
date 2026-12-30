// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Image URL builder for components. */

import { inject, Service } from '@angular/core';
import { environment } from '../../environments/environment';
import {
  buildImageUrl,
  normalizeImagePath,
  publishedImageUrl,
} from '../../shared/images';
import { SITE_DATA } from './site-data';

/** Angular access to image URLs and responsive candidates. */
@Service()
export class ImageUrls {
  private readonly data = inject(SITE_DATA);
  src(path: string, width?: number): string {
    const candidate = this.data.images[normalizeImagePath(path)]?.find(
      (image) => image.width === width
    );
    return publishedImageUrl(
      buildImageUrl(candidate?.path ?? path, environment.imageOrigin),
      this.data.sizes
    );
  }

  widths(path: string): string | undefined {
    return this.data.images[normalizeImagePath(path)]
      ?.map(({ width }) => `${width}w`)
      .join(', ');
  }
}
