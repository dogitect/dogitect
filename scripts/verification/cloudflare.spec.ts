// Copyright 2026 Leon Xia. MIT License.

import { describe, it, expect } from 'vitest';
import { requireMainBuild, publishBuild } from './cloudflare';

const main = {
  WORKERS_CI: '1',
  WORKERS_CI_BRANCH: 'main',
  WORKERS_CI_COMMIT_SHA: 'a'.repeat(40),
};

describe('Cloudflare production build', () => {
  it('accepts the current main build independently of GitHub Actions', () => {
    expect(() =>
      requireMainBuild(main, () => main.WORKERS_CI_COMMIT_SHA)
    ).not.toThrow();
    expect(() => requireMainBuild(main, () => undefined)).not.toThrow();
    expect(() => requireMainBuild(main, () => 'b'.repeat(40))).toThrow(
      /revision/
    );
  });
  it.each([
    {},
    { ...main, WORKERS_CI: '0' },
    { ...main, WORKERS_CI_BRANCH: 'preview' },
    { ...main, WORKERS_CI_COMMIT_SHA: '' },
  ])('rejects other build environments', (env) => {
    expect(() => requireMainBuild(env)).toThrow(/Cloudflare main/);
  });

  const commands = [
    'scripts/verification/smoke-production.ts',
    'wrangler deploy --dry-run',
    'images:sync',
    'wrangler deploy',
  ];
  it.each(commands)(
    'stops at a failed %s without retrying remote writes',
    async (failure) => {
      const attempts: string[] = [];
      await expect(
        publishBuild(async (args) => {
          const command = args.join(' ');
          attempts.push(command);
          if (command === failure) {
            throw new Error('Failed ' + command);
          }
        })
      ).rejects.toThrow('Failed ' + failure);
      expect(attempts).toEqual(
        commands.slice(0, commands.indexOf(failure) + 1)
      );
    }
  );
});
