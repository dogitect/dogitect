// Copyright 2026 Leon Xia. MIT License.

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

/** Workers Builds supplies the push branch even for a detached checkout. */
export function requireMainBuild(
  env: Readonly<Record<string, string | undefined>> = process.env,
  head: () => string | undefined = checkoutHead
): void {
  const revision = env['WORKERS_CI_COMMIT_SHA'];
  if (
    env['WORKERS_CI'] !== '1' ||
    env['WORKERS_CI_BRANCH'] !== 'main' ||
    !revision ||
    !/^[a-f0-9]{40}$/.test(revision)
  ) {
    throw new Error('Only the Cloudflare main build can publish this site');
  }
  const current = head();
  if (current && revision !== current) {
    throw new Error('Checkout differs from the Cloudflare build revision');
  }
}

function checkoutHead(): string | undefined {
  if (!existsSync('.git')) {
    return undefined;
  }
  return execFileSync('git', ['rev-parse', 'HEAD'], {
    encoding: 'utf8',
  }).trim();
}

/** Validate this build before any writes. Keep the Worker switch last. */
export async function publishBuild(
  run: (args: string[]) => Promise<void>
): Promise<void> {
  await run(['scripts/verification/smoke-production.ts']);
  await run(['wrangler', 'deploy', '--dry-run']);
  await run(['images:sync']);
  await run(['wrangler', 'deploy']);
}
