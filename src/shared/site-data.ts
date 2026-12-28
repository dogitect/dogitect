// Copyright 2026 Leon Xia. MIT License.

import type {
  ImageCandidate,
  ImageSize,
  ResponsiveImageManifest,
} from './images';
import {
  isContentSlug,
  isContentSummary,
  type ContentSummary,
} from './content';

/** Build-time image and insight data embedded in the document shell. */
export interface SiteData {
  readonly images: ResponsiveImageManifest;
  readonly sizes: Readonly<Record<string, ImageSize>>;
  readonly insights: readonly ContentSummary[];
  /** Locally generated downloads must never fall back to a public edition. */
  readonly localPdfs?: readonly string[];
}

function isImageSize(value: unknown): value is ImageSize {
  return (
    !!value &&
    typeof value === 'object' &&
    'width' in value &&
    typeof value.width === 'number' &&
    'height' in value &&
    typeof value.height === 'number'
  );
}

function isCandidate(value: unknown): value is ImageCandidate {
  return (
    !!value &&
    typeof value === 'object' &&
    'width' in value &&
    typeof value.width === 'number' &&
    'path' in value &&
    typeof value.path === 'string'
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isSiteData(value: unknown): value is SiteData {
  return (
    isRecord(value) &&
    isRecord(value['images']) &&
    Object.values(value['images']).every(
      (items) => Array.isArray(items) && items.every(isCandidate)
    ) &&
    isRecord(value['sizes']) &&
    Object.values(value['sizes']).every(isImageSize) &&
    (value['localPdfs'] === undefined ||
      (Array.isArray(value['localPdfs']) &&
        value['localPdfs'].every(isContentSlug))) &&
    Array.isArray(value['insights']) &&
    value['insights'].every(isContentSummary)
  );
}

/** Rejects invalid shell data before it reaches Angular or the Worker. */
export function readSiteData(json: string): SiteData {
  const data: unknown = JSON.parse(json);
  if (!isSiteData(data)) {
    throw new Error('Invalid site data');
  }
  return data;
}
