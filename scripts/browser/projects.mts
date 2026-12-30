// Copyright 2026 Leon Xia. MIT License.

import assert from 'node:assert/strict';
import type { Page } from 'playwright-core';
import {
  checkBlackBackground,
  checkFocus,
  checkPage,
  navigate,
  tabTo,
  MOBILE,
} from './shared.mts';

async function checkTribute(page: Page): Promise<void> {
  // Focus a collapsed card to catch an Enter press leaking through on first load.
  const card = page.getByRole('article').nth(2).getByRole('button');
  await card.focus();
  const stage = page.getByRole('dialog', {
    name: /tribute to William Shakespeare/,
  });
  const performance = stage.getByRole('document');
  await page.keyboard.type('ShAKeSPeaRe');
  await page.keyboard.press('Enter');
  await stage.waitFor();
  assert.equal(await stage.getByRole('button').count(), 0);
  await checkFocus(performance);
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  assert.ok(
    await stage.evaluate(
      (node) => node.getAnimations({ subtree: true }).length > 0
    )
  );
  await stage.waitFor({ state: 'detached', timeout: 20_000 });
  await checkFocus(card);
  assert.equal(await card.getAttribute('aria-expanded'), 'false');

  // Exercise real text entry, including an editable region with nested content.
  for (const tag of ['input', 'textarea', 'div']) {
    await page.evaluate((tag) => {
      const editor = document.createElement(tag);
      editor.id = 'test-editor';
      if (tag === 'div') {
        editor.contentEditable = 'true';
        editor.append(document.createElement('span'));
      }
      document.body.append(editor);
      editor.focus();
    }, tag);
    const editor = page.locator('#test-editor');
    await page.keyboard.type('Shakespeare');
    assert.equal(
      await editor.evaluate((node) =>
        node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement
          ? node.value
          : node.textContent
      ),
      'Shakespeare'
    );
    await editor.evaluate((node) => node.remove());
    assert.equal(await stage.count(), 0);
  }

  await card.focus();
  await page.keyboard.type('shake');
  await page.keyboard.press('Alt+s');
  await page.keyboard.type('peare');
  await page.keyboard.type('shakexspeare');
  assert.equal(await stage.count(), 0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.keyboard.type('SHAKESPEARE');
  await stage.waitFor();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await checkFocus(performance);
  assert.equal(
    await stage.locator('blockquote').innerText(),
    '“All the world’s a stage.”'
  );
  assert.deepEqual(
    await stage
      .locator('li img')
      .evaluateAll((images) =>
        images.map((image) => image.getAttribute('src'))
      ),
    ['arcus', 'krios', 'serio', 'pinax', 'rune'].map(
      (name) => '/marks/' + name + '.svg'
    )
  );
  assert.equal(
    await stage.evaluate(
      (node) => node.getAnimations({ subtree: true }).length
    ),
    0
  );
  await checkPage(page);
  await page.keyboard.press('Escape');
  await stage.waitFor({ state: 'detached' });
  await checkFocus(card);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
}

export async function checkProjects(page: Page): Promise<void> {
  await navigate(page, 'Projects');
  await page.getByRole('heading', { name: 'Projects', exact: true }).waitFor();
  assert.equal(await page.title(), 'Projects | DOGITECT');
  assert.equal(
    await page.locator('link[rel="canonical"]').getAttribute('href'),
    'https://dogitect.com/projects'
  );
  const main = page.getByRole('main');
  const cards = main.getByRole('article');
  const buttons = main.getByRole('button');
  const visit = main.getByRole('link', { name: /Visit Project/ });
  assert.equal(await cards.count(), 5);
  assert.equal(await buttons.count(), 5);
  assert.equal(await cards.locator('app-optimized-image img').count(), 5);
  assert.equal(await buttons.locator('img').count(), 0);
  assert.deepEqual(
    await buttons
      .locator('.project__name')
      .evaluateAll((names) =>
        names.map((name) => [name.textContent, getComputedStyle(name).color])
      ),
    [
      ['Arcus', 'rgb(79, 186, 193)'],
      ['Krios', 'rgb(151, 174, 187)'],
      ['Serio', 'rgb(171, 171, 171)'],
      ['Pinax', 'rgb(133, 182, 143)'],
      ['Rune', 'rgb(128, 174, 226)'],
    ]
  );
  await main.evaluate(async (element) => {
    const artwork = element.querySelectorAll('img');
    await Promise.all(Array.from(artwork, (image) => image.decode()));
  });
  await checkBlackBackground(page);
  const firstCard = buttons.first();
  await firstCard.click();
  await page.keyboard.press('a');
  await checkFocus(firstCard);
  await checkTribute(page);

  async function artworkFrame(): Promise<{
    width: number;
    height: number;
    offset: number;
  }> {
    return cards.nth(1).evaluate((panel) => {
      const image = panel.querySelector('app-optimized-image img');
      if (!image) {
        throw new Error('Missing project illustration');
      }
      const { width, height, top } = image.getBoundingClientRect();
      return { width, height, offset: top - panel.getBoundingClientRect().top };
    });
  }

  async function checkActive(index: number): Promise<void> {
    await cards.nth(index).locator('button[aria-expanded="true"]').waitFor();
    await checkPage(page);
    assert.equal(await main.locator('[aria-expanded="true"]').count(), 1);
    assert.equal(await visit.count(), 1);
    assert.ok(await cards.nth(index).getByRole('link').isVisible());
  }

  for (const [width, height, horizontal] of [
    [1440, 900, true],
    [834, 1112, false],
    [390, 844, false],
    [320, 568, false],
  ] as const) {
    await page.setViewportSize({ width, height });
    await checkActive(0);
    const first = await cards.first().boundingBox();
    const next = await cards.nth(1).boundingBox();
    const closed = await artworkFrame();
    assert.ok(first && next);
    assert.equal(first.x, 0);
    assert.equal(first.y, 0);
    if (horizontal) {
      assert.equal(first.height, height);
      assert.ok(first.width > next.width && next.x > first.x);
      await cards.nth(1).hover();
    } else {
      assert.equal(first.width, width);
      assert.ok(first.height > next.height && next.y > first.y);
      await buttons.nth(1).click();
    }
    await checkActive(1);
    const open = await artworkFrame();
    assert.ok(Math.abs(open.width - closed.width) < 1, 'Artwork width changed');
    assert.ok(
      Math.abs(open.height - closed.height) < 1,
      'Artwork height changed'
    );
    assert.ok(
      Math.abs(open.offset - closed.offset) < 1,
      'Artwork moved vertically'
    );
    await buttons.first().press('Enter');
    await checkActive(0);
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await buttons.last().press('Space');
  await checkActive(4);
  assert.equal(
    await main.evaluate(
      (element) => element.getAnimations({ subtree: true }).length
    ),
    0
  );
  await buttons.first().press('Enter');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await checkActive(0);

  // Check every new tab without depending on the project sites being live.
  const context = page.context();
  for (const [index, button] of (await buttons.all()).entries()) {
    await button.press('Enter');
    await checkActive(index);
    await checkFocus(button);
    await tabTo(visit);
    const site = await visit.evaluate((link: HTMLAnchorElement) => link.href);
    assert.match(site, /^https:\/\/[a-z0-9-]+\.dogitect\.com\/$/);
    await context.route(site, (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: '<title>Project</title>',
      })
    );
    const [popup] = await Promise.all([
      page.waitForEvent('popup'),
      visit.press('Enter'),
    ]);
    try {
      await popup.waitForURL(site);
      assert.equal(new URL(page.url()).pathname, '/projects');
    } finally {
      await popup.close();
      await context.unroute(site);
    }
  }
  await page.setViewportSize(MOBILE);
}
