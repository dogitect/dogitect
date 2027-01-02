// Copyright 2026 Leon Xia. MIT License.

import {
  ASSETS_ORIGIN,
  SOCIAL_PREVIEW_PATH,
  buildImageUrl,
  publishedImageUrl,
  type ImageSize,
} from '../images';
import { CREATOR, SITE_ORIGIN } from './pages';

/** Canonical document fields shared by the HTML response and client navigation. */
export interface DocumentMeta {
  readonly title: string;
  readonly description: string;
  readonly canonicalPath: string;
  readonly robots?: string;
  readonly googlebot?: string;
  readonly keywords?: readonly string[];
  readonly ogType?: 'website' | 'article';
  readonly ogImage?: string;
  readonly ogImageAlt?: string;
  readonly locale?: 'en_GB' | 'en_US';
  readonly published?: string;
  readonly breadcrumbs?: readonly { name: string; path: string }[];
  readonly schema?: object;
}

/** Returns the logical master URL used as the image manifest key. */
export function ogImageUrl(path: string): string {
  return buildImageUrl(path, ASSETS_ORIGIN);
}

/** Converts ordered breadcrumbs to a JSON-LD list with absolute URLs. */
export function breadcrumbSchema(
  crumbs: DocumentMeta['breadcrumbs']
): object | undefined {
  if (!crumbs || crumbs.length < 2) {
    return undefined;
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map(({ name, path }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: SITE_ORIGIN + path,
    })),
  };
}

/** Produces named and Open Graph tags with known image dimensions. */
export function metaTags(
  meta: DocumentMeta,
  sizes: Readonly<Record<string, ImageSize>>
): readonly ['name' | 'property', string, string | undefined][] {
  const logical = meta.ogImage ?? ogImageUrl(SOCIAL_PREVIEW_PATH);
  const size = sizes[logical];
  const image = publishedImageUrl(logical, sizes);
  const alt = meta.ogImage
    ? (meta.ogImageAlt ?? meta.title)
    : 'A hiker with a backpack and wooden staff overlooks a mountain lake.';
  return [
    ['name', 'author', CREATOR.name],
    ['name', 'description', meta.description],
    [
      'name',
      'robots',
      meta.robots ?? 'index, follow, max-snippet:-1, max-image-preview:large',
    ],
    [
      'name',
      'googlebot',
      meta.googlebot ??
        'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
    ],
    ['name', 'keywords', meta.keywords?.join(', ')],
    ['property', 'og:locale', meta.locale ?? 'en_GB'],
    ['property', 'og:title', meta.title],
    ['property', 'og:description', meta.description],
    ['property', 'og:url', SITE_ORIGIN + meta.canonicalPath],
    ['property', 'og:image', image],
    ['property', 'og:image:alt', alt],
    ['property', 'og:image:width', size?.width.toString()],
    ['property', 'og:image:height', size?.height.toString()],
    ['property', 'og:type', meta.ogType ?? 'website'],
    ['name', 'twitter:title', meta.title],
    ['name', 'twitter:description', meta.description],
    ['name', 'twitter:image', image],
    ['name', 'twitter:image:alt', alt],
    ['property', 'article:published_time', meta.published],
    // Clear legacy metadata when navigating from an older document shell.
    ['property', 'article:modified_time', undefined],
  ];
}
