// Copyright 2026 Leon Xia. MIT License.

import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from 'playwright-core';

const ASSETS = 'https://assets.dogitect.com';
const RETIRED_PATHS = [
  '/insights',
  '/insights/',
  '/insights/hello-world',
  '/insights/ai-work-agent',
  '/insights/ai-customer-service/',
  '/insights/google-cloud-compute-platform',
  '/projects/hermit',
  '/projects/hermit/',
  '/solutions',
  '/solutions/',
  '/solutions/ai-work-agent',
  '/solutions/ai-customer-service/',
  '/solutions/google-cloud-compute-platform',
  '/solutions/attemor',
  '/solutions/hermit',
  '/solutions/hermit/',
  '/solutions/oceanmerce',
];

export async function localMaster(
  path: string
): Promise<{ url: string; bytes: Buffer }> {
  const bytes = await readFile(join('public/images', path));
  const hash = createHash('sha256').update(bytes).digest('hex');
  return { url: ASSETS + '/images/' + hash + '/' + path, bytes };
}

export async function useLocalNetwork(
  page: Page,
  baseURL: string
): Promise<{
  missingPaths: string[];
  errors: string[];
  contactAttempts: () => number;
}> {
  const files = new Set(await readdir('dist/dogitect/browser/content/blog'));
  let slug = 'missing-post';
  for (let suffix = 1; files.has(slug + '.json'); suffix++) {
    slug = 'missing-post-' + suffix;
  }
  const missingPaths = [
    ...RETIRED_PATHS,
    '/blog/' + slug,
    '/blog/' + slug + '/',
  ];
  const expected404 = new Set([
    ...missingPaths,
    '/content/blog/' + slug + '.json',
  ]);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (
      message.type() === 'error' &&
      !message.text().startsWith('Failed to load resource:')
    ) {
      errors.push(message.text());
    }
  });
  page.on('requestfailed', (request) =>
    errors.push(request.url() + ' ' + request.failure()?.errorText)
  );
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (response.status() === 404 && expected404.has(path)) {
      return;
    }
    if (response.status() === 429 && path === '/api/contact') {
      return;
    }
    if (response.status() >= 400) {
      errors.push(response.status() + ' ' + response.url());
    }
  });

  let attempts = 0;
  // Cover popups too. Project checks install a temporary route for each expected tab.
  await page.context().route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === baseURL) {
      if (url.pathname === '/api/contact') {
        attempts++;
        await route.fulfill({ status: attempts === 1 ? 429 : 204 });
      } else {
        await route.continue();
      }
      return;
    }
    if (
      url.origin === 'https://fonts.googleapis.com' &&
      url.pathname === '/css2'
    ) {
      await route.fulfill({
        contentType: 'text/css',
        headers: { 'access-control-allow-origin': baseURL },
        body: '/* Use the system fonts in the site font stack. */',
      });
      return;
    }
    // Resolve immutable CDN requests against local originals, checking the digest.
    const image = /^\/images\/[a-f0-9]{64}\/([\w/-]+\.avif)$/.exec(
      url.pathname
    )?.[1];
    if (url.origin === ASSETS && image) {
      const master = await localMaster(image);
      if (url.href === master.url) {
        await route.fulfill({ contentType: 'image/avif', body: master.bytes });
        return;
      }
    }
    errors.push('Unexpected external request: ' + url.origin + url.pathname);
    await route.abort();
  });
  return { missingPaths, errors, contactAttempts: () => attempts };
}
