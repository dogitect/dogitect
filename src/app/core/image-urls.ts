// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Image URL builder for components. */

import { inject, Service } from '@angular/core';
import { environment } from '../../environments/environment';
import { buildImageUrl, normalizeImagePath } from '../../shared/images';
import { SITE_DATA } from './site-data';

/** Angular access to image URLs and responsive candidates. */
@Service()
export class ImageUrls {
  private readonly images = inject(SITE_DATA).images;
  src(path: string, width?: number): string {
    const candidate = this.images[normalizeImagePath(path)]?.find(
      (image) => image.width === width
    );
    return buildImageUrl(candidate?.path ?? path, environment.imageOrigin);
  }

  widths(path: string): string | undefined {
    return this.images[normalizeImagePath(path)]
      ?.map(({ width }) => `${width}w`)
      .join(', ');
  }
}
