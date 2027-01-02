// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Shared URL and responsive image helpers for Angular and the HTML stamp. */

/** Public origin of full-size AVIF masters. */
export const ASSETS_ORIGIN = 'https://assets.dogitect.com';

/** Responsive hint for media that spans the viewport. */
export const FULL_SIZES = '100vw';

/** Default social card for shared links. */
export const SOCIAL_PREVIEW_PATH = 'images/social-preview.avif';

/** URL prefix for hashed variants served with the application. */
export const RESPONSIVE_IMAGE_PREFIX = 'images-responsive/';

/** One available source and its intrinsic width in pixels. */
export interface ImageCandidate {
  readonly width: number;
  readonly path: string;
}

/** Candidate lists keyed by the logical path of each original. */
export type ResponsiveImageManifest = Readonly<
  Record<string, readonly ImageCandidate[]>
>;

/** Intrinsic pixel dimensions after accounting for image orientation. */
export interface ImageSize {
  /** Immutable object key, omitted for locally served masters. */
  readonly path?: string;
  readonly width: number;
  readonly height: number;
}

/** Map a logical master URL to the immutable object selected at build time. */
export function publishedImageUrl(
  url: string,
  sizes?: Readonly<Record<string, ImageSize>>
): string {
  const path = sizes?.[url]?.path;
  return path ? buildImageUrl(path, ASSETS_ORIGIN) : url;
}

/** Strips a leading slash so logical paths stay `images/...`. */
export function normalizeImagePath(path: string): string {
  return path.replace(/^\/+/, '');
}

/** Generated responsive variants ship with the Worker. */
export function buildImageUrl(path: string, origin = ''): string {
  const normalized = normalizeImagePath(path);
  if (!normalized) {
    return '';
  }
  const host = normalized.startsWith(RESPONSIVE_IMAGE_PREFIX) ? '' : origin;
  return `${host}/${normalized}`;
}

/** Creates width descriptors using the same origins as the Angular loader. */
export function buildSrcset(
  candidates: readonly ImageCandidate[] = [],
  origin = ''
): string {
  return candidates
    .map(({ path, width }) => `${buildImageUrl(path, origin)} ${width}w`)
    .join(', ');
}
