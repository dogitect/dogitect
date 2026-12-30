// Copyright 2026 Leon Xia. MIT License.

import { requireMainBuild } from '../verification/cloudflare';
import { ASSETS_ORIGIN, buildImageUrl } from '../../src/shared/images';
import { productionMasters, readMaster } from './manifest';
import { publishMasters } from './publish';

requireMainBuild();
const entries = await productionMasters();
await publishMasters(entries, {
  get(key) {
    // A unique query avoids reusing a cached pre-upload 404.
    const url = new URL(buildImageUrl(key, ASSETS_ORIGIN));
    url.searchParams.set('verify', crypto.randomUUID());
    return fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
  },
  async put(entry) {
    const upload = Bun.spawn(
      [
        'bun',
        'x',
        '--no-install',
        'wrangler',
        'r2',
        'object',
        'put',
        'assets/' + entry.key,
        '--remote',
        '--pipe',
        '--content-type',
        'image/avif',
        '--cache-control',
        'public, max-age=31536000, immutable',
      ],
      { stdin: await readMaster(entry), stdout: 'inherit', stderr: 'inherit' }
    );
    if ((await upload.exited) !== 0) {
      throw new Error('Upload failed: ' + entry.key);
    }
  },
});
console.log('Verified ' + entries.length + ' immutable AVIF masters.');
