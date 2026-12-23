// Copyright 2026 Leon Xia. MIT License.

import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { formatImages } from './format-images';

describe('formatImages', () => {
  let root: string;
  let source: string;
  let output: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'dogitect-images-'));
    source = join(root, 'originals');
    output = join(root, 'images');
    await mkdir(source);
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('orients photos and limits the long edge for each master', async () => {
    const photo = await sharp({
      create: { width: 3000, height: 300, channels: 3, background: 'red' },
    })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    await writeFile(join(source, 'bg.JPG'), photo);
    await writeFile(join(source, 'social-preview.jpg'), photo);

    await formatImages(source, output);

    for (const [name, width, height] of [
      ['bg.avif', 256, 2560],
      ['social-preview.avif', 128, 1280],
    ] as const) {
      const master = await readFile(join(output, name));
      expect(master.length).toBeLessThanOrEqual(2 * 1024 * 1024);
      expect(await sharp(master).metadata()).toMatchObject({
        compression: 'av1',
        width,
        height,
      });
    }
    expect(await readFile(join(source, 'bg.JPG'))).toEqual(photo);
  });

  it('keeps nested paths and never upscales a small cover', async () => {
    const dir = join('insights', 'hello-world');
    await mkdir(join(source, dir), { recursive: true });
    await sharp({
      create: { width: 90, height: 60, channels: 3, background: 'blue' },
    })
      .png()
      .toFile(join(source, dir, 'cover.png'));

    await formatImages(source, output);

    expect(
      await sharp(join(output, dir, 'cover.avif')).metadata()
    ).toMatchObject({
      width: 90,
      height: 60,
    });
  });

  it('rejects competing sources before writing any masters', async () => {
    await writeFile(join(source, 'bg.jpg'), '');
    await writeFile(join(source, 'bg.png'), '');

    await expect(formatImages(source, output)).rejects.toThrow(
      'Multiple sources for bg.avif'
    );
    await expect(readFile(join(output, 'bg.avif'))).rejects.toMatchObject({
      code: 'ENOENT',
    });
  });
});
