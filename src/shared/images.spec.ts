// Copyright 2026 Leon Xia. MIT License.

import { describe, expect, it } from 'vitest';
import { ASSETS_ORIGIN, buildImageUrl, buildSrcset } from './images';

describe('buildImageUrl', () => {
  it('serves images from the site root', () => {
    expect(buildImageUrl('images/projects/pinax.avif')).toBe(
      '/images/projects/pinax.avif'
    );
    expect(buildImageUrl('/images/projects/pinax.avif')).toBe(
      '/images/projects/pinax.avif'
    );
  });

  it('serves production originals from R2 at their public paths', () => {
    expect(buildImageUrl('images/projects/pinax.avif', ASSETS_ORIGIN)).toBe(
      'https://assets.dogitect.com/images/projects/pinax.avif'
    );
  });

  it('returns an empty string for an empty path', () => {
    expect(buildImageUrl('')).toBe('');
  });
});

describe('buildSrcset', () => {
  it('returns no candidates for a single stored file', () => {
    expect(buildSrcset()).toBe('');
  });

  it('combines a Worker variant with the R2 original', () => {
    expect(
      buildSrcset(
        [
          {
            path: 'images-responsive/projects/arcus/640-test.avif',
            width: 640,
          },
          { path: 'images/projects/arcus.avif', width: 2560 },
        ],
        ASSETS_ORIGIN
      )
    ).toBe(
      '/images-responsive/projects/arcus/640-test.avif 640w, https://assets.dogitect.com/images/projects/arcus.avif 2560w'
    );
  });
});
