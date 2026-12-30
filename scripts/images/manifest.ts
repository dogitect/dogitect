// Copyright 2026 Leon Xia. MIT License.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { MAX_IMAGE_BYTES } from './image-library';

const AVIF_PATH = /^images\/(?:[\w-]+\/)*[\w-]+\.avif$/;

export interface Master {
  readonly path: string;
  readonly key: string;
  readonly bytes: number;
  readonly sha256: string;
}

export function digest(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

export function masterEntry(path: string, data: Uint8Array): Master {
  if (
    !AVIF_PATH.test(path) ||
    !data.byteLength ||
    data.byteLength > MAX_IMAGE_BYTES
  ) {
    throw new Error('Invalid AVIF master: ' + path);
  }
  const sha256 = digest(data);
  return {
    path,
    key: 'images/' + sha256 + '/' + path.slice('images/'.length),
    bytes: data.byteLength,
    sha256,
  };
}

export const PRODUCTION = '.angular/generated/production';

export async function readMaster(entry: Master): Promise<Buffer> {
  const data = await readFile(join(PRODUCTION, 'masters', entry.path));
  assert.deepEqual(
    masterEntry(entry.path, data),
    entry,
    'Image changed after the build: ' + entry.path
  );
  return data;
}

/** Validate the entire manifest and every frozen byte before the first write. */
export async function productionMasters(): Promise<Master[]> {
  const entries: unknown = JSON.parse(
    await readFile(join(PRODUCTION, 'masters.json'), 'utf8')
  );
  assert.ok(
    Array.isArray(entries) && entries.length > 0,
    'Missing production masters'
  );
  const paths = new Set<string>();
  const masters: Master[] = [];
  for (const item of entries) {
    const entry: unknown = item;
    assert.ok(
      entry &&
        typeof entry === 'object' &&
        'path' in entry &&
        typeof entry.path === 'string' &&
        AVIF_PATH.test(entry.path)
    );
    assert.ok(!paths.has(entry.path), 'Duplicate image ' + entry.path);
    paths.add(entry.path);
    const bytes = await readFile(join(PRODUCTION, 'masters', entry.path));
    const master = masterEntry(entry.path, bytes);
    assert.deepEqual(
      entry,
      master,
      'Inconsistent image manifest: ' + entry.path
    );
    masters.push(master);
  }
  return masters;
}
