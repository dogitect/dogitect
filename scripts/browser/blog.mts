// Copyright 2027 Leon Xia. MIT License.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import type { Page, Request } from 'playwright-core';
import { INSIGHTS } from '../../src/shared/insights.ts';
import { localMaster } from './local-network.mts';
import {
  checkPage,
  checkReadingColumn,
  MOBILE,
  navigate,
  tabTo,
} from './shared.mts';

async function checkIndex(page: Page): Promise<void> {
  const cover = page.locator('.publication__cover');
  const first = await page.locator('.publication__link').first().boundingBox();
  const panel = await cover.boundingBox();
  const desktop = (page.viewportSize()?.width ?? 0) > 760;
  assert.ok(first && panel);
  if (desktop) {
    assert.ok(first.x > panel.x + panel.width);
    assert.ok(Math.abs(first.y - panel.y) <= 5);
  } else {
    assert.equal(first.x, panel.x);
    assert.ok(first.y >= panel.y + panel.height);
  }
  await cover.evaluate(async (element) => {
    const image = new Image();
    image.src = location.pathname.startsWith('/insights')
      ? '/seasons/autumn-portrait.webp'
      : '/seasons/spring-portrait.webp';
    await image.decode();
    if (!getComputedStyle(element).backgroundImage.includes(image.src)) {
      throw new Error('The publication cover is missing its seasonal image');
    }
  });
  const items = page.locator('ol.publication__items > li');
  assert.ok((await items.count()) > 0);
  assert.equal(
    await items
      .first()
      .evaluate((element) => getComputedStyle(element).borderTopWidth),
    '0px'
  );
  for (const item of await items.all()) {
    assert.equal(await item.locator('a').count(), 1);
    assert.equal(await item.locator('svg').count(), 0);
    assert.ok((await item.locator('a p').innerText()).trim());
  }
  await checkPage(page);
}

async function checkReader(page: Page): Promise<void> {
  await checkReadingColumn(page);
  const reading = await page
    .locator('article .article-prose p')
    .first()
    .evaluate((paragraph) => {
      const style = getComputedStyle(paragraph);
      return {
        width: paragraph.getBoundingClientRect().width,
        lineHeight: parseFloat(style.lineHeight),
        fontSize: parseFloat(style.fontSize),
        alignment: style.textAlign,
      };
    });
  const phone = (page.viewportSize()?.width ?? 0) < 768;
  assert.ok(reading.width <= 690);
  assert.equal(reading.fontSize, phone ? 17 : 19);
  assert.equal(reading.lineHeight, phone ? 28 : 32);
  assert.equal(await page.locator('main h1').count(), 1);
  if (new URL(page.url()).pathname.startsWith('/blog/hello-world')) {
    assert.equal(
      await page
        .locator('article nav, article aside, article dialog, article button')
        .count(),
      0
    );
  }
  assert.notEqual(reading.alignment, 'justify');
  assert.equal(
    await page
      .locator('article.reader')
      .evaluate(
        (reader) =>
          reader.parentElement &&
          getComputedStyle(reader.parentElement).backgroundColor
      ),
    'rgb(12, 16, 18)'
  );
  assert.equal(await page.locator('main canvas').count(), 0);
  await checkPage(page);
}

async function checkSheet(page: Page, path: string): Promise<void> {
  const open = page.getByRole('button', { name: 'On this page', exact: true });
  const dialog = page.getByRole('dialog', { name: 'On this page' });
  await open.press('Enter');
  const close = dialog.getByRole('button', { name: 'Close', exact: true });
  await close.waitFor();
  assert.ok(await close.evaluate((el) => el === document.activeElement));
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.ok(await open.evaluate((el) => el === document.activeElement));
  await open.click();
  const entries = dialog
    .getByRole('navigation', { name: 'On this page' })
    .locator('.entries a');
  const hasNote = path !== '/insights/ai-native-cloud';
  const lastId = hasNote ? 'source-note' : 'executive-summary';
  assert.deepEqual(
    await entries.allInnerTexts(),
    hasNote
      ? ['Introduction', 'Executive summary', 'Source note']
      : ['Introduction', 'Executive summary']
  );
  assert.equal(await dialog.locator('a[aria-current="location"]').count(), 1);
  assert.equal(await entries.last().getAttribute('href'), path + '#' + lastId);
  await entries.last().press('Enter');
  await page.waitForURL(path + '#' + lastId);
  await dialog.waitFor({ state: 'hidden' });
  await page.locator('#' + lastId + ':focus').waitFor({ state: 'attached' });
  assert.equal(
    await page
      .locator('article a[aria-current="location"]')
      .getAttribute('href'),
    path + '#' + lastId
  );
}

async function checkReports(page: Page): Promise<void> {
  await navigate(page, 'Insights');
  const entries = page.locator('main .publication__link');
  await entries.first().waitFor();
  assert.equal(await entries.count(), INSIGHTS.length);
  await checkIndex(page);
  for (const item of INSIGHTS) {
    const path = '/insights/' + item.slug;
    await page.locator('main a[href="' + path + '"]').click();
    await page.waitForURL(path);
    await page
      .getByRole('heading', { level: 1, name: item.title, exact: true })
      .waitFor();
    await checkReader(page);
    await checkSheet(page, path);
    const pdf = path + '.pdf';
    assert.equal(
      await page.locator('article a[download]').getAttribute('href'),
      pdf
    );
    assert.equal(
      await page.locator('article .full-report').getAttribute('href'),
      pdf
    );
    const response = await page.request.get(pdf);
    assert.equal(response.status(), 200);
    assert.match(response.headers()['content-type'], /^application\/pdf/);
    const data = await response.body();
    assert.equal(data.subarray(0, 5).toString(), '%PDF-');
    assert.ok(
      data.equals(
        await readFile(new URL('../../public' + pdf, import.meta.url))
      )
    );
    assert.equal(
      await page.locator('article a[download]').getAttribute('aria-label'),
      'Download PDF ' + item.pages + ' pages, ' + item.title
    );
    assert.equal(
      await page.locator('link[rel="canonical"]').getAttribute('href'),
      'https://dogitect.com' + path
    );
    await page
      .getByRole('article')
      .getByRole('link', { name: 'Insights', exact: true })
      .click();
    await entries.first().waitFor();
  }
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
  const entry = page.locator('main a[href="/blog/hello-world"]');
  const title = page.getByRole('heading', {
    level: 1,
    name: 'Hello world!',
    exact: true,
  });
  const desktop = page.viewportSize();
  assert.ok(desktop);
  await navigate(page, 'Blog');
  await entry.waitFor();
  assert.equal(await entry.count(), 1);
  assert.equal(await entry.locator('time').textContent(), '01 Dec 2026');
  assert.equal(await entry.locator('h2').innerText(), 'Hello world');
  assert.equal(
    await entry.locator('p').innerText(),
    'A few words to remember passing this way.'
  );
  assert.equal(
    await entry.locator('time').getAttribute('datetime'),
    '2026-12-01'
  );
  assert.equal(await page.locator('main a[href^="/insights/"]').count(), 0);
  assert.equal(
    await page.locator('main').getByText('Draft', { exact: true }).count(),
    0
  );
  assert.equal(await page.title(), 'Blog | DOGITECT');
  await checkIndex(page);
  await page.getByRole('main').focus();
  await tabTo(entry, entry.locator('h2'));
  await entry.press('Enter');
  await page.waitForURL(path);
  await title.waitFor();
  await page
    .getByText(
      "I'd like to leave a few words here, as a quiet reminder that I once passed this way.",
      { exact: true }
    )
    .waitFor();
  const back = page
    .getByRole('article')
    .getByRole('link', { name: 'Blog', exact: true });
  assert.equal(await back.getAttribute('href'), '/blog');
  assert.equal(
    await page.locator('article time:visible').getAttribute('datetime'),
    '2026-12-01'
  );
  assert.equal(
    await page.locator('article time:visible').textContent(),
    '01 Dec 2026'
  );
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
  await checkReader(page);
  await page.getByRole('main').focus();
  await tabTo(back);
  await page.getByRole('button', { name: 'Toggle navigation menu' }).click();
  const active = page
    .getByRole('navigation', { name: 'Main navigation' })
    .locator('a[aria-current="page"]');
  assert.equal(await active.innerText(), 'Blog');
  await page.keyboard.press('Escape');
  await active.waitFor({ state: 'hidden' });
  await page.goBack();
  await entry.waitFor();
  assert.equal(
    await page.locator('meta[property="article:published_time"]').count(),
    0
  );

  await page.setViewportSize({ width: 320, height: 568 });
  const list = await page.goto('/blog/');
  assert.equal(list?.status(), 200);
  await entry.waitFor();
  await checkIndex(page);
  await entry.click();
  await title.waitFor();
  await checkReader(page);
  await page.setViewportSize(MOBILE);
  const direct = await page.goto(path + '/?ref=test');
  assert.equal(direct?.status(), 200);
  assert.equal(direct?.request().redirectedFrom(), null);
  await title.waitFor();
  await checkReader(page);
  const refreshed = await page.reload();
  assert.equal(refreshed?.status(), 200);
  await title.waitFor();
  assert.equal(
    await page.locator('link[rel="canonical"]').getAttribute('href'),
    canonical
  );
  await checkReader(page);
  await navigate(page, 'Contact');
  await page.getByLabel('Your email').waitFor();
  await page.goBack();
  await title.waitFor();
  await checkReader(page);
  await checkReports(page);
  await page.setViewportSize(desktop);
  await checkIndex(page);
  await page.locator('main .publication__link').first().click();
  await page.getByRole('heading', { name: 'Executive summary' }).waitFor();
  await checkReader(page);
  const rail = page.getByRole('navigation', { name: 'On this page' });
  await rail.waitFor();
  assert.equal((await rail.boundingBox())?.width, 268);
  const source = rail.getByRole('link', { name: 'Source note', exact: true });
  await source.click();
  await page.waitForURL('/insights/ai-customer-service#source-note');
  await rail
    .locator('a[aria-current="location"][href$="#source-note"]')
    .waitFor();
  const depth = await page.evaluate(() => history.length);
  await source.click();
  assert.equal(await page.evaluate(() => history.length), depth);
  await page.goto(
    '/insights/ai-customer-service?ref=article#executive-summary'
  );
  await rail
    .locator(
      'a[aria-current="location"][href$="?ref=article#executive-summary"]'
    )
    .waitFor();
  assert.equal(await rail.locator('a[aria-current="location"]').count(), 1);
  page.off('request', trackApi);
  assert.deepEqual(apiRequests, []);
}
