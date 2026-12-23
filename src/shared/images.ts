// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Shared URL and responsive image helpers for Angular and the HTML stamp. */

/** Public origin of full-size AVIF masters. */
export const ASSETS_ORIGIN = 'https://assets.dogitect.com';

/** Responsive hint for media that spans the viewport. */
export const FULL_SIZES = '100vw';

/** Fallback for articles published without a cover. */
export const DEFAULT_INSIGHT_COVER = 'images/insights/default-cover.avif';

/** Source shared by the HTML preload and Angular home view. */
export const HERO_IMAGE_PATH = 'images/bg.avif';

/** Master photograph for the introduction. */
export const ABOUT_IMAGE_PATH = 'images/about.avif';

/** Default social card when a route supplies no image. */
export const SOCIAL_PREVIEW_PATH = 'images/social-preview.avif';

/** URL prefix for hashed variants served with the application. */
export const RESPONSIVE_IMAGE_PREFIX = 'images-responsive/';

const HERO_PRELOAD_TAG = /<link rel="preload" as="image"[^>]*>/;
const HERO_LCP_TAG = /<img\b[^>]*\bid="hero-lcp"[^>]*>/;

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
  readonly width: number;
  readonly height: number;
}

/** Strips a leading slash so logical paths stay `images/...`. */
export function normalizeImagePath(path: string): string {
  return path.replace(/^\/+/, '');
}

const ASSET_SLUG = /^[a-zA-Z0-9_-]+$/;

function assertAssetSlug(slug: string): void {
  if (!ASSET_SLUG.test(slug)) {
    throw new Error(`Refusing asset slug: ${slug}`);
  }
}

/** One still for a case. */
export function solutionStillPath(caseSlug: string): string {
  assertAssetSlug(caseSlug);
  return `images/solutions/${caseSlug}.avif`;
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

function heroPreloadTag(src: string, srcset: string): string {
  const source = srcset
    ? `imagesrcset="${srcset}" imagesizes="${FULL_SIZES}"`
    : `href="${src}"`;
  return `<link rel="preload" as="image" ${source} fetchpriority="high" />`;
}

/** Pre-bootstrap image replaced after the Angular hero loads. */
function heroLcpTag(src: string, srcset: string): string {
  const responsive = srcset ? ` srcset="${srcset}" sizes="${FULL_SIZES}"` : '';
  return `<img id="hero-lcp" alt="" src="${src}"${responsive} fetchpriority="high" decoding="sync" style="position:fixed;top:calc((100% - var(--home-hero-photo-height,100%))/2);left:0;width:100%;height:var(--home-hero-photo-height,100%);object-fit:cover;object-position:var(--optimized-image-position,center);mask-image:var(--home-hero-photo-mask,none);z-index:-1;pointer-events:none" />`;
}

/** Inserts the hero preload and pre-bootstrap image. */
export function stampIndexHtml(
  html: string,
  responsive: ResponsiveImageManifest = {}
): string {
  const src = buildImageUrl(HERO_IMAGE_PATH, ASSETS_ORIGIN);
  const srcset = buildSrcset(responsive[HERO_IMAGE_PATH], ASSETS_ORIGIN);
  return stampHero(html, heroPreloadTag(src, srcset), heroLcpTag(src, srcset));
}

function stampHero(html: string, preload: string, lcp: string): string {
  let next = html;
  if (next.includes('<!-- hero-preload -->')) {
    next = next.replace('<!-- hero-preload -->', preload);
  } else if (HERO_PRELOAD_TAG.test(next)) {
    next = next.replace(HERO_PRELOAD_TAG, preload);
  }
  if (next.includes('<!-- hero-lcp -->')) {
    next = next.replace('<!-- hero-lcp -->', lcp);
  } else if (HERO_LCP_TAG.test(next)) {
    next = next.replace(HERO_LCP_TAG, lcp);
  }
  return next;
}
