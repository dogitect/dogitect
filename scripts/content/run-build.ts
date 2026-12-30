// Copyright 2026 Leon Xia. MIT License.

import { mkdir, rmdir } from 'node:fs/promises';
import { join } from 'node:path';
import { requireMainBuild, publishBuild } from '../verification/cloudflare';
import { readBlogSource } from './blog-source';
import { buildContent, type BuildMode } from './build-content';

async function run(args: string[]): Promise<void> {
  const child = Bun.spawn(['bun', 'run', ...args], {
    stdout: 'inherit',
    stderr: 'inherit',
    stdin: 'inherit',
  });
  const status = await child.exited;
  if (status !== 0) {
    throw new Error(args[0] + ' failed (' + status + ')');
  }
}

const args = process.argv.slice(2);
const mode: BuildMode = args.includes('--drafts')
  ? 'preview'
  : args.includes('--local')
    ? 'development'
    : 'production';
const deploy = args.includes('--deploy');
if (deploy) {
  requireMainBuild();
}
if (deploy && (mode !== 'production' || args.length !== 1)) {
  throw new Error('Deployment requires a clean production build');
}
const base = '.angular/generated';
const lock = join(base, mode + '.lock');
await mkdir(base, { recursive: true });
// Keep the writer lock until Angular and any publication have finished reading.
await mkdir(lock);
try {
  const source = await readBlogSource(true);
  await buildContent(join(base, mode), mode, source);
  if (deploy || args.includes('--build')) {
    await run([
      'ng',
      'build',
      '--configuration',
      mode,
      ...args.filter(
        (arg) => !['--local', '--build', '--drafts', '--deploy'].includes(arg)
      ),
    ]);
  }
  if (deploy) {
    await publishBuild(run);
  }
} finally {
  await rmdir(lock);
}
