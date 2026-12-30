// Copyright 2026 Leon Xia. MIT License.

import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

/** Maximum encoded size of one AVIF master, in bytes. */
export const MAX_IMAGE_BYTES: number = 2 * 1024 * 1024;
/** Still image formats accepted by the master image formatter. */
export const SOURCE_EXTENSIONS: ReadonlySet<string> = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
]);

/** Lists local files recursively for conversion and validation. */
export async function walkFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkFiles(path)));
    } else if (entry.isFile()) {
      files.push(path);
    }
  }
  return files;
}
