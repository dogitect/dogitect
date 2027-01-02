// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Exercises the production app on a loopback Worker in regular Chrome. */

import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import { unstable_dev } from 'wrangler';
import { checkBlog } from './blog.mts';
import { checkContact } from './contact.mts';
import { useLocalNetwork } from './local-network.mts';
import {
  checkHome,
  checkIntroduction,
  checkReducedMotion,
  checkPrivacy,
  checkBot,
  checkMissingPages,
} from './pages.mts';
import { checkProjects } from './projects.mts';

async function verify(page: Page, baseURL: string): Promise<void> {
  page.setDefaultTimeout(10000);
  const network = await useLocalNetwork(page, baseURL);
  await checkHome(page, network.cancelledLayers);
  await checkIntroduction(page);
  await checkBlog(page);
  await checkProjects(page);
  await checkReducedMotion(page);
  await checkPrivacy(page);
  await checkBot(page);
  await checkContact(page);
  assert.equal(await page.locator('app-root > .cabin').count(), 1);
  assert.equal(await page.locator('main canvas').count(), 0);
  await page.emulateMedia({ colorScheme: null });
  assert.equal(network.contactAttempts(), 2);
  await checkMissingPages(page, network.missingPaths);
  assert.deepEqual(network.cancelledLayers, []);
  assert.deepEqual(network.errors, []);
}

async function checkInChrome(baseURL: string): Promise<void> {
  const profile = await mkdtemp(join(tmpdir(), 'dogitect-chrome-'));
  try {
    const context = await chromium.launchPersistentContext(profile, {
      channel: 'chrome',
      headless: true,
      hasTouch: true,
      serviceWorkers: 'block',
      // Preconnect hints bypass request routing.
      args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
      baseURL,
      viewport: { width: 1366, height: 860 },
      reducedMotion: 'no-preference',
    });
    try {
      await verify(await context.newPage(), baseURL);
    } finally {
      await context.close();
    }
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
}

async function run(): Promise<void> {
  const worker = await unstable_dev('workers/dogitect.ts', {
    config: 'wrangler.jsonc',
    ip: '127.0.0.1',
    port: 0,
    local: true,
    persist: false,
    logLevel: 'warn',
    experimental: { forceLocal: true, watch: false, disableDevRegistry: true },
  });
  try {
    await checkInChrome('http://127.0.0.1:' + worker.port);
    console.log('Chrome browser and accessibility checks passed.');
  } finally {
    await worker.stop();
  }
}

await run();
