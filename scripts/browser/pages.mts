// Copyright 2026 Leon Xia. MIT License.

import assert from 'node:assert/strict';
import type { Page } from 'playwright-core';
import {
  checkPage,
  checkFocus,
  checkBlackBackground,
  checkReadingColumn,
  navigate,
  tabTo,
} from './shared.mts';

const INTRO = "Hi, I'm Leon Xia";

export async function checkHome(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('heading', { name: 'Hi', exact: true }).waitFor();
  await checkPage(page);
  const toggle = page.getByRole('button', { name: 'Toggle navigation menu' });
  await page.keyboard.press('Tab');
  await checkFocus(page.getByRole('link', { name: 'Skip to content' }));
  await page.keyboard.press('Enter');
  await checkFocus(page.getByRole('main'));
  await page.keyboard.press('Shift+Tab');
  await checkFocus(toggle);
  await toggle.press('Enter');
  await page.getByRole('navigation').waitFor();
  await checkPage(page);
  await tabTo(
    page.getByRole('navigation').getByRole('link', { name: 'Overview' })
  );
  await page.keyboard.press('Escape');
  await page.getByRole('navigation').waitFor({ state: 'hidden' });
  await checkFocus(toggle);
}

export async function checkIntroduction(page: Page): Promise<void> {
  await navigate(page, 'About');
  const title = page.getByRole('heading', { name: INTRO });
  await title.waitFor();
  const letters = title.locator('.about__letter');
  await page.waitForFunction(() => {
    const letters = document.querySelectorAll('.about__letter');
    return (
      letters.length &&
      getComputedStyle(letters[0]).opacity === '1' &&
      getComputedStyle(letters[letters.length - 1]).opacity === '0'
    );
  });
  await checkPage(page);
  assert.equal(await title.innerText(), INTRO);
  assert.ok(
    await letters.evaluateAll((items) =>
      items.every((item) => getComputedStyle(item).opacity === '1')
    )
  );
}

export async function checkReducedMotion(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    document.addEventListener('animationstart', (event) => {
      if (event.pseudoElement.startsWith('::view-transition')) {
        document.documentElement.dataset['transitionStarted'] = 'true';
      }
    });
  });
  await navigate(page, 'About');
  const heading = page.getByRole('heading', { name: INTRO });
  assert.equal(await heading.innerText(), INTRO);
  await page.keyboard.type('Shakespeare');
  assert.equal(await page.getByRole('dialog').count(), 0);
  assert.ok(
    await heading.evaluate(
      (element) => element.getAnimations({ subtree: true }).length === 0
    )
  );
  await checkPage(page);
  assert.equal(
    await page.locator('html').getAttribute('data-transition-started'),
    null
  );
}

export async function checkPrivacy(page: Page): Promise<void> {
  await page.setViewportSize({ width: 320, height: 568 });
  const privacy = await page.goto('/privacy');
  assert.equal(privacy?.status(), 200);
  assert.equal(privacy?.request().redirectedFrom(), null);
  await page.getByRole('heading', { name: 'Privacy', level: 1 }).waitFor();
  assert.equal(await page.title(), 'Privacy | DOGITECT');
  assert.match(
    (await page.locator('meta[name="robots"]').getAttribute('content')) ?? '',
    /noindex/
  );
  await page.getByText('Cloudflare Observability', { exact: true }).waitFor();
  await page.getByText(/Google Analytics helps/).waitFor();
  await checkBlackBackground(page);
  await checkReadingColumn(page);
  await checkPage(page);
}

export async function checkBot(page: Page): Promise<void> {
  for (const mobile of [false, true]) {
    await page.setViewportSize(
      mobile ? { width: 320, height: 568 } : { width: 1366, height: 860 }
    );
    await page.emulateMedia({ colorScheme: mobile ? 'dark' : 'light' });
    const response = mobile ? await page.reload() : await page.goto('/bot');
    assert.equal(response?.status(), 200);
    assert.equal(response?.request().redirectedFrom(), null);
    await page
      .getByRole('heading', { name: 'DOGITECTBot', level: 1 })
      .waitFor();
    assert.equal(await page.title(), 'DOGITECTBot | DOGITECT');
    assert.equal(
      await page.locator('link[rel="canonical"]').getAttribute('href'),
      'https://dogitect.com/bot'
    );
    await checkBlackBackground(page);
    assert.equal(
      await page.locator('app-hero-background, article img').count(),
      0
    );
    assert.deepEqual(await page.locator('article code').allTextContents(), [
      'DOGITECTBot/1.0 (+https://dogitect.com/bot)',
      'robots.txt',
    ]);
    const email = page.getByRole('link', { name: 'admin@dogitect.com' });
    assert.equal(await email.getAttribute('href'), 'mailto:admin@dogitect.com');
    await checkReadingColumn(page);
    await checkPage(page);
  }
}

export async function checkMissingPages(
  page: Page,
  paths: readonly string[]
): Promise<void> {
  for (const path of paths) {
    const target =
      path === '/insights/hello-world' ? path + '?ref=archive#hello' : path;
    const expected = new URL(target, page.url());
    const response = await page.goto(target);
    assert.equal(response?.status(), 404);
    assert.equal(response?.request().redirectedFrom(), null);
    assert.equal(
      response?.url(),
      expected.origin + expected.pathname + expected.search
    );
    await page.getByText('Page Not Found').waitFor();
    // Angular normalises a trailing slash when it initialises the router.
    const normalised = new URL(expected);
    normalised.pathname = normalised.pathname.replace(/\/$/, '');
    assert.ok(
      page.url() === expected.href || page.url() === normalised.href,
      page.url()
    );
    assert.match(
      (await page.locator('meta[name="robots"]').getAttribute('content')) ?? '',
      /noindex/
    );
  }
}
