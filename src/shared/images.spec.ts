// Copyright 2026 Leon Xia. MIT License.

import { describe, expect, it } from 'vitest';
import {
  ASSETS_ORIGIN,
  buildImageUrl,
  buildSrcset,
  HERO_IMAGE_PATH,
  solutionStillPath,
  stampIndexHtml,
} from './images';

describe('buildImageUrl', () => {
  it('serves images from the site root', () => {
    expect(buildImageUrl('images/solutions/ai-customer-service.avif')).toBe(
      '/images/solutions/ai-customer-service.avif'
    );
    expect(buildImageUrl('/images/solutions/ai-customer-service.avif')).toBe(
      '/images/solutions/ai-customer-service.avif'
    );
  });

  it('serves production originals from R2 at their public paths', () => {
    expect(
      buildImageUrl('images/solutions/ai-customer-service.avif', ASSETS_ORIGIN)
    ).toBe(
      'https://assets.dogitect.com/images/solutions/ai-customer-service.avif'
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
          { path: 'images-responsive/bg/640-test.avif', width: 640 },
          { path: HERO_IMAGE_PATH, width: 2560 },
        ],
        ASSETS_ORIGIN
      )
    ).toBe(
      '/images-responsive/bg/640-test.avif 640w, https://assets.dogitect.com/images/bg.avif 2560w'
    );
  });
});

describe('solutionStillPath', () => {
  it('addresses the case still under images', () => {
    expect(solutionStillPath('inference-platform')).toBe(
      'images/solutions/inference-platform.avif'
    );
  });
});

describe('stampIndexHtml', () => {
  const html = '<!-- hero-preload -->\n<!-- hero-lcp -->';

  it('adds the hero image and preload', () => {
    const stamped = stampIndexHtml(html);

    expect(stamped).not.toContain('<!-- hero-preload -->');
    expect(stamped).not.toContain('<!-- hero-lcp -->');
    expect(stamped).toContain('id="hero-lcp"');
    expect(stamped).toContain('decoding="sync"');
    expect(stamped).toContain(
      'rel="preload" as="image" href="https://assets.dogitect.com/images/bg.avif"'
    );
    expect(stamped).toContain(
      'src="https://assets.dogitect.com/images/bg.avif"'
    );
  });

  it('uses identical candidates and sizes for the hero preload and image', () => {
    const stamped = stampIndexHtml(html, {
      [HERO_IMAGE_PATH]: [
        { path: 'images-responsive/bg/640-test.avif', width: 640 },
      ],
    });
    expect(stamped).toContain(
      ' imagesrcset="/images-responsive/bg/640-test.avif 640w" imagesizes="100vw"'
    );
    expect(stamped).toContain(
      ' srcset="/images-responsive/bg/640-test.avif 640w" sizes="100vw"'
    );
  });

  it('is idempotent', () => {
    const once = stampIndexHtml(html);
    expect(stampIndexHtml(once)).toBe(once);
  });
});
