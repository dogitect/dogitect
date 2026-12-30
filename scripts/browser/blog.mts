// Copyright 2026 Leon Xia. MIT License.

import assert from 'node:assert/strict';
import type { Page, Request } from 'playwright-core';
import { localMaster } from './local-network.mts';
import {
  checkPage,
  checkReadingColumn,
  checkBlackBackground,
  decodeImage,
  navigate,
  tabTo,
  MOBILE,
} from './shared.mts';

async function checkBlogStart(page: Page): Promise<void> {
  const start = await page.locator('.blog').evaluate((section) => {
    const { left, top } = section.getBoundingClientRect();
    const { paddingLeft, paddingTop } = getComputedStyle(section);
    return [left + parseFloat(paddingLeft), top + parseFloat(paddingTop)];
  });
  const first = await page.locator('.blog-card').first().boundingBox();
  assert.ok(first);
  assert.deepEqual([first.x, first.y], start);
}

export async function checkBlog(page: Page): Promise<void> {
  const apiRequests: string[] = [];
  const trackApi = (request: Request): void => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/api/')) {
      apiRequests.push(path);
    }
  };
  page.on('request', trackApi);
  const path = '/blog/hello-world';
  const canonical = 'https://dogitect.com' + path;
  const card = page.locator('a[href="/blog/hello-world"]');
  const title = page.getByRole('heading', {
    level: 1,
    name: 'Hello world!',
    exact: true,
  });
  const contact = page
    .getByRole('article')
    .getByRole('link', { name: 'Contact' });
  const menu = page.getByRole('button', { name: 'Toggle navigation menu' });
  const desktop = page.viewportSize();
  assert.ok(desktop);
  await navigate(page, 'Blog');
  await card.waitFor();
  assert.equal(await card.count(), 1);
  assert.equal(await card.locator('time').innerText(), 'Dec 2026');
  assert.equal(await card.locator('h2').innerText(), 'Hello world');
  assert.equal(
    await card.locator('time').getAttribute('datetime'),
    '2026-12-01'
  );
  assert.equal(await page.locator('main a[href^="/insights/"]').count(), 0);
  assert.equal(await page.title(), 'Blog | DOGITECT');
  await decodeImage(card.locator('img'));
  await checkPage(page);
  await checkBlogStart(page);
  await tabTo(page.locator('.blog-card').first());
  await card.press('Enter');
  await page.waitForURL(path);
  await title.waitFor();
  await page.getByText('Welcome to the Blog.', { exact: true }).waitFor();
  assert.equal(await contact.getAttribute('href'), '/contact');
  assert.equal(
    await page.locator('article time').getAttribute('datetime'),
    '2026-12-01'
  );
  assert.equal(await page.locator('article time').innerText(), 'Dec 1, 2026');
  assert.equal(
    await page.locator('meta[property="og:image"]').getAttribute('content'),
    (await localMaster('blog/hello-world/cover.avif')).url
  );
  assert.equal(await page.title(), 'Hello world | DOGITECT');
  assert.equal(
    await page.locator('link[rel="canonical"]').getAttribute('href'),
    canonical
  );
  assert.equal(
    await page
      .locator('meta[property="article:published_time"]')
      .getAttribute('content'),
    '2026-12-01'
  );
  assert.equal(
    await page.locator('article iframe, article a[download]').count(),
    0
  );
  await checkReadingColumn(page);
  await checkBlackBackground(page);
  await checkPage(page);
  await tabTo(page.getByRole('article').getByRole('link').first());
  await menu.click();
  const active = page.getByRole('navigation').locator('a[aria-current="page"]');
  assert.equal(await active.innerText(), 'Blog');
  await page.keyboard.press('Escape');
  await page.goBack();
  await card.waitFor();
  assert.equal(
    await page.locator('meta[property="article:published_time"]').count(),
    0
  );

  await page.setViewportSize({ width: 320, height: 568 });
  const list = await page.goto('/blog/');
  assert.equal(list?.status(), 200);
  await card.waitFor();
  await decodeImage(card.locator('img'));
  await checkPage(page);
  await checkBlogStart(page);
  await card.click();
  await title.waitFor();
  await checkPage(page);
  await page.setViewportSize(MOBILE);
  const direct = await page.goto(path + '/?ref=test');
  assert.equal(direct?.status(), 200);
  assert.equal(direct?.request().redirectedFrom(), null);
  await title.waitFor();
  const refreshed = await page.reload();
  assert.equal(refreshed?.status(), 200);
  await title.waitFor();
  assert.equal(
    await page.locator('link[rel="canonical"]').getAttribute('href'),
    canonical
  );
  await checkPage(page);
  await contact.click();
  await page.waitForURL('/contact');
  await page.getByLabel('Your Email').waitFor();
  await page.goBack();
  await title.waitFor();
  await page.setViewportSize(desktop);
  page.off('request', trackApi);
  assert.deepEqual(apiRequests, []);
}
