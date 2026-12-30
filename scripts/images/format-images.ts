#!/usr/bin/env bun
// Copyright 2026 Leon Xia. MIT License.
// Usage: bun run images:format <source-directory>

import { mkdir, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative } from 'node:path';
import sharp from 'sharp';
import { SOCIAL_PREVIEW_PATH } from '../../src/shared/images';
import { MAX_IMAGE_BYTES, SOURCE_EXTENSIONS, walkFiles } from './image-library';

async function encodeMaster(input: string, longEdge: number): Promise<Buffer> {
  const image = sharp(input);
  const { pages } = await image.metadata();
  if (pages && pages > 1) {
    throw new Error(`Expected a still image: ${input}`);
  }
  image.autoOrient().resize({
    width: longEdge,
    height: longEdge,
    fit: 'inside',
    withoutEnlargement: true,
  });

  // Retry from the original pixels to avoid compounding lossy compression.
  for (const quality of [65, 55, 45, 35, 25]) {
    const avif = await image
      .clone()
      .avif({ quality, lossless: false })
      .toBuffer();
    if (avif.length <= MAX_IMAGE_BYTES) {
      return avif;
    }
  }
  throw new Error(`Unable to fit ${input} within the 2 MB limit`);
}

/** Converts stills into size-limited AVIF masters while preserving subdirectories. */
export async function formatImages(
  source: string,
  destination = 'public/images'
): Promise<void> {
  const masters = new Map<string, string>();
  for (const file of await walkFiles(source)) {
    const extension = extname(file);
    if (!SOURCE_EXTENSIONS.has(extension.toLowerCase())) {
      continue;
    }
    const name = relative(source, file).slice(0, -extension.length) + '.avif';
    if (masters.has(name)) {
      throw new Error(
        `Multiple sources for ${name}: ${masters.get(name)}, ${file}`
      );
    }
    masters.set(name, file);
  }

  for (const [name, file] of masters) {
    const longEdge = name === basename(SOCIAL_PREVIEW_PATH) ? 1280 : 2560;
    const avif = await encodeMaster(file, longEdge);
    const target = join(destination, name);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, avif);
    console.log(`${target} (${avif.length} bytes)`);
  }
}

if (import.meta.main) {
  const [source, ...extra] = process.argv.slice(2);
  if (!source || extra.length) {
    throw new Error('Usage: bun run images:format <source-directory>');
  }
  await formatImages(source);
}
