// Copyright 2026 Leon Xia. MIT License.
// Generates responsive AVIFs and the manifest used by Angular and the HTML stamp.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import sharp, { type Sharp } from 'sharp';
import type { BlogDocument } from '../content/blog-document';
import { digest, masterEntry, type Master } from './manifest';
import projects from '../../content/projects/projects.json';
import {
  ABOUT_IMAGE_PATH,
  HERO_IMAGE_PATH,
  RESPONSIVE_IMAGE_PREFIX,
  ASSETS_ORIGIN,
  buildImageUrl,
  type ImageCandidate,
  SOCIAL_PREVIEW_PATH,
  type ImageSize,
} from '../../src/shared/images';

const PROJECT_ARTWORK = projects.map((project) => project.artwork);
const PHOTO_WIDTHS = [640, 960, 1600];
const COVER_WIDTHS = [480, 768, 1024];

async function generateCandidates(
  path: string,
  original: string,
  output: string,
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
    const hash = digest(resized).slice(0, 16);
    const variantPath = `${RESPONSIVE_IMAGE_PREFIX}${path.slice('images/'.length, -'.avif'.length)}/${width}-${hash}.avif`;
    const target = join(output, variantPath);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, resized);
    candidates.push({ width, path: variantPath });
  }
  if (candidates.length > 0) {
    candidates.push({ width: originalWidth, path: original });
  }
  return candidates;
}

/** Use the same published originals for the responsive build and R2 upload. */
export function imagePaths(posts: readonly BlogDocument[]): string[] {
  return Array.from(
    new Set([
      HERO_IMAGE_PATH,
      ABOUT_IMAGE_PATH,
      SOCIAL_PREVIEW_PATH,
      'images/logo.avif',
      ...PROJECT_ARTWORK,
      ...posts.flatMap((post) => post.imagePaths),
    ])
  ).sort();
}

/** Generates hashed AVIF variants and records original image dimensions. */
export async function buildImages(
  posts: readonly BlogDocument[],
  directory: string,
  production: boolean,
  publicDir = 'public'
): Promise<{
  masters: Master[];
  images: Record<string, readonly ImageCandidate[]>;
  sizes: Record<string, ImageSize>;
}> {
  const images: Record<string, readonly ImageCandidate[]> = {};
  const sizes: Record<string, ImageSize> = {};
  const masters: Master[] = [];
  const covers = new Set([
    ...PROJECT_ARTWORK,
    ...posts.map((post) => post.cover),
  ]);
  for (const path of imagePaths(posts)) {
    const widths = covers.has(path)
      ? COVER_WIDTHS
      : path === HERO_IMAGE_PATH ||
          path === ABOUT_IMAGE_PATH ||
          path.startsWith('images/blog/')
        ? PHOTO_WIDTHS
        : [];
    const bytes = await readFile(join(publicDir, path));
    const entry = masterEntry(path, bytes);
    masters.push(entry);
    const original = production ? entry.key : path;
    const snapshot = join(directory, 'masters', path);
    await mkdir(dirname(snapshot), { recursive: true });
    await writeFile(snapshot, bytes);
    const source = sharp(bytes);
    const { width, height } = (await source.metadata()).autoOrient;
    sizes[buildImageUrl(path, ASSETS_ORIGIN)] = {
      width,
      height,
      ...(production && { path: original }),
    };
    const candidates = await generateCandidates(
      path,
      original,
      join(directory, 'site'),
      source,
      width,
      widths
    );
    if (candidates.length) {
      images[path] = candidates;
    }
  }
  return { images, sizes, masters };
}
