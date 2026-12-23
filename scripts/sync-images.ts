// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Publishes AVIF originals to the public R2 bucket before deployment. */

import { ASSETS_ORIGIN, buildImageUrl } from '../src/shared/images';

import { postsForBuild } from './insight-document';
import { readInsightsSource } from './insights-source';
import { readSolutionSource } from './solutions-source';
import { imagePaths } from './build-images';

const BUCKET = 'assets';
const ROOT = 'public';
const AVIF = 'image/avif';

async function main(): Promise<void> {
  const { cases, errors } = await readSolutionSource();
  if (errors.length) {
    throw new Error(errors.join('\n'));
  }
  const keys = imagePaths(
    cases,
    postsForBuild(await readInsightsSource(), false)
  );
  if (keys.length === 0) {
    throw new Error('No AVIF originals found under public/images');
  }

  for (const key of keys) {
    const upload = Bun.spawn(
      [
        'bun',
        'x',
        '--no-install',
        'wrangler',
        'r2',
        'object',
        'put',
        `${BUCKET}/${key}`,
        '--remote',
        '--file',
        `${ROOT}/${key}`,
        '--content-type',
        AVIF,
        '--cache-control',
        'public, max-age=0, must-revalidate',
      ],
      { stdout: 'inherit', stderr: 'inherit' }
    );
    if ((await upload.exited) !== 0) {
      throw new Error(`R2 upload failed for ${key}`);
    }
  }

  await Promise.all(
    keys.map(async (key) => {
      const url = buildImageUrl(key, ASSETS_ORIGIN);
      const response = await fetch(url, {
        method: 'HEAD',
        redirect: 'error',
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok || response.headers.get('content-type') !== AVIF) {
        throw new Error(
          `${url} returned HTTP ${response.status}, expected a public AVIF`
        );
      }
    })
  );
  console.log(`Verified ${keys.length} public images at ${ASSETS_ORIGIN}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
