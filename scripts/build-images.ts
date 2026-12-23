// Copyright 2026 Leon Xia. MIT License.
// Generates responsive AVIFs and the manifest used by Angular and the HTML stamp.

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import sharp, { type Sharp } from 'sharp';
import projects from '../content/projects/projects.json';
import {
  ABOUT_IMAGE_PATH,
  HERO_IMAGE_PATH,
  RESPONSIVE_IMAGE_PREFIX,
  ASSETS_ORIGIN,
  buildImageUrl,
  type ImageCandidate,
  DEFAULT_INSIGHT_COVER,
  SOCIAL_PREVIEW_PATH,
  type ImageSize,
} from '../src/shared/images';

import type { InsightDocument } from './insight-document';
import type { SolutionCase } from '../src/shared/content';

const PROJECT_ARTWORK = projects.map((project) => project.artwork);
const PHOTO_WIDTHS = [640, 960, 1600];
const COVER_WIDTHS = [480, 768, 1024];

async function generateCandidates(
  path: string,
  source: Sharp,
  originalWidth: number,
  widths: readonly number[]
): Promise<readonly ImageCandidate[]> {
  const candidates: ImageCandidate[] = [];
  for (const width of widths) {
    if (width >= originalWidth) {
      break;
    }
    const resized = await source
      .clone()
      .autoOrient()
      .resize({ width })
      .avif({ quality: 52 })
      .toBuffer();
    const hash = createHash('sha256')
      .update(resized)
      .digest('hex')
      .slice(0, 16);
    const variantPath = `${RESPONSIVE_IMAGE_PREFIX}${path.slice('images/'.length, -'.avif'.length)}/${width}-${hash}.avif`;
    const target = join('.angular/site', variantPath);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, resized);
    candidates.push({ width, path: variantPath });
  }
  if (candidates.length > 0) {
    candidates.push({ width: originalWidth, path });
  }
  return candidates;
}

/** Use the same published originals for the responsive build and R2 upload. */
export function imagePaths(
  cases: readonly SolutionCase[],
  posts: readonly InsightDocument[]
): string[] {
  return Array.from(
    new Set([
      HERO_IMAGE_PATH,
      ABOUT_IMAGE_PATH,
      SOCIAL_PREVIEW_PATH,
      'images/logo.avif',
      DEFAULT_INSIGHT_COVER,
      ...cases.map((item) => item.imagePath),
      ...PROJECT_ARTWORK,
      ...posts.flatMap((post) => post.imagePaths),
    ])
  ).sort();
}

/** Generates hashed AVIF variants and records original image dimensions. */
export async function buildImages(
  cases: readonly SolutionCase[],
  posts: readonly InsightDocument[]
): Promise<{
  images: Record<string, readonly ImageCandidate[]>;
  sizes: Record<string, ImageSize>;
}> {
  const images: Record<string, readonly ImageCandidate[]> = {};
  const sizes: Record<string, ImageSize> = {};
  const covers = new Set([
    DEFAULT_INSIGHT_COVER,
    ...PROJECT_ARTWORK,
    ...posts.map((post) => post.cover),
  ]);
  for (const path of imagePaths(cases, posts)) {
    const widths = covers.has(path)
      ? COVER_WIDTHS
      : path === HERO_IMAGE_PATH ||
          path === ABOUT_IMAGE_PATH ||
          path.startsWith('images/solutions/')
        ? PHOTO_WIDTHS
        : [];
    if (!widths.length && path !== SOCIAL_PREVIEW_PATH) {
      continue;
    }
    const source = sharp(await readFile(join('public', path)));
    const { width, height } = (await source.metadata()).autoOrient;
    sizes[buildImageUrl(path, ASSETS_ORIGIN)] = { width, height };
    const candidates = await generateCandidates(path, source, width, widths);
    if (candidates.length) {
      images[path] = candidates;
    }
  }
  return { images, sizes };
}
