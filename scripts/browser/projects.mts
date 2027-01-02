// Copyright 2026 Leon Xia. MIT License.

import assert from 'node:assert/strict';
import type { Locator, Page } from 'playwright-core';
import {
  decodeImage,
  checkFocus,
  checkPage,
  MOBILE,
  navigate,
  tabTo,
} from './shared.mts';

async function checkTribute(page: Page): Promise<void> {
  // The first Enter must not open a project while the stage is loading.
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
  assert.equal(new URL(page.url()).pathname, '/projects');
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

const catalogue = [
  ['Arcus', 'https://arcus.dogitect.com'],
  ['Krios', 'https://krios.dogitect.com'],
  ['Serio', 'https://serio.dogitect.com'],
  ['Pinax', 'https://pinax.dogitect.com'],
  ['Rune', 'https://rune.dogitect.com'],
  ['Etra', 'https://github.com/dogitect/etra'],
  ['Astro Hermit', 'https://github.com/dogitect/astro-hermit'],
  ['Skills', 'https://github.com/dogitect/skills'],
];

// Keep new tabs on a local fixture, including links to public repositories.
async function checkVisit(link: Locator, url: string): Promise<void> {
  const page = link.page();
  const context = page.context();
  const site = new URL(url).href;
  const source = page.url();
  assert.equal(
    await link.evaluate((node: HTMLAnchorElement) => node.href),
    site
  );
  await context.route(site, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<title>Project</title>',
    })
  );
  try {
    const [popup] = await Promise.all([
      page.waitForEvent('popup'),
      link.press('Enter'),
    ]);
    try {
      await popup.waitForURL(site);
      assert.equal(page.url(), source);
      assert.equal(await popup.evaluate(() => window.opener === null), true);
    } finally {
      await popup.close();
    }
  } finally {
    await context.unroute(site);
  }
}

async function checkDetails(page: Page): Promise<void> {
  const main = page.getByRole('main');
  const expected = ['Etra', 'Arcus', 'Krios', 'Serio', 'Pinax', 'Rune'];
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height] of [
    [1440, 900],
    [834, 1112],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    const response = await page.goto('/projects/etra');
    assert.equal(response?.status(), 200);
    await decodeImage(main.locator('.scene img'));
    await checkPage(page);
    await main.getByRole('link', { name: /Back to projects/i }).press('Enter');
    await page.waitForURL('/projects');
    await main.locator('article.selected').waitFor();
    await Promise.all(
      (await main.locator('article img').all()).map(decodeImage)
    );
    await page.goBack();
    await main.locator('.scene img').waitFor();
  }
  for (const [index, name] of expected.entries()) {
    const slug = name.toLowerCase();
    const path = '/projects/' + slug;
    await page.waitForURL(path);
    await main.getByRole('heading', { name, exact: true }).waitFor();
    await checkPage(page);
    assert.equal(await page.title(), name + ' | DOGITECT');
    assert.equal(
      await page.locator('link[rel="canonical"]').getAttribute('href'),
      'https://dogitect.com' + path
    );
    assert.equal(await main.locator('h2').count(), 2);
    assert.equal(
      await main.locator('.return a').getAttribute('href'),
      '/projects'
    );
    assert.equal(
      await main.locator('.next').getAttribute('href'),
      '/projects/' + expected[(index + 1) % expected.length].toLowerCase()
    );
    await decodeImage(main.locator('.scene img'));
    assert.equal(
      await main.evaluate(
        (element) => element.getAnimations({ subtree: true }).length
      ),
      0
    );
    const visit = main.locator('a[target="_blank"]');
    if (name === 'Etra') {
      assert.equal(await visit.count(), 0);
    } else {
      await checkVisit(visit, 'https://' + slug + '.dogitect.com/');
    }
    await main.locator('.next').press('Enter');
  }
  await page.waitForURL('/projects/etra');
  await navigate(page, 'Projects');
  await main.locator('article.selected').waitFor();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
}

export async function checkProjects(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 });
  const response = await page.goto('/projects');
  assert.equal(response?.status(), 200);
  const main = page.getByRole('main');
  const panels = main.getByRole('article');
  const buttons = panels.getByRole('button');
  const visit = panels.locator('.details:not([inert])').getByRole('link');
  const names = buttons.locator('.project__name');
  const titles = catalogue.map(([title]) => title);
  await main.getByRole('heading', { name: 'Projects', exact: true }).waitFor();
  assert.equal(await page.title(), 'Projects | DOGITECT');
  assert.equal(
    await page.locator('link[rel="canonical"]').getAttribute('href'),
    'https://dogitect.com/projects'
  );
  assert.equal(await panels.count(), 8);
  assert.equal(await buttons.count(), 8);
  assert.equal(await buttons.locator('img').count(), 0);
  for (const [index, [title]] of catalogue.entries()) {
    const image = panels.nth(index).locator('app-optimized-image img');
    await decodeImage(image);
    const slug = title.toLowerCase().replace(' ', '-');
    assert.ok(
      (await image.getAttribute('src'))?.endsWith('/projects/' + slug + '.avif')
    );
  }

  async function checkActive(index: number): Promise<void> {
    const panel = panels.nth(index);
    await panel.locator('button[aria-expanded="true"]').waitFor();
    await checkPage(page);
    assert.deepEqual(await names.allTextContents(), titles);
    assert.equal(await panels.locator('[aria-expanded="true"]').count(), 1);
    assert.equal(await visit.count(), 1);
    assert.equal(await panels.locator('.details[inert] a').count(), 7);
    assert.ok(
      await panels.locator('.details[inert] a').evaluateAll((links) =>
        links.every((link) => {
          if (!(link instanceof HTMLAnchorElement)) {
            return false;
          }
          link.focus({ preventScroll: true });
          return document.activeElement !== link;
        })
      )
    );
    assert.equal(
      await panel.getByRole('link').getAttribute('href'),
      catalogue[index][1]
    );
    assert.equal(
      await panel.locator('.details').evaluate((node) => {
        const details = node.getBoundingClientRect();
        const card = node.parentElement?.getBoundingClientRect();
        return (
          card &&
          details.left >= card.left &&
          details.right <= card.right &&
          details.bottom <= card.bottom
        );
      }),
      true,
      'Expanded panel must contain its title, description and link'
    );
  }

  await checkActive(0);
  await main.focus();
  await tabTo(buttons.first(), names.first());
  await checkTribute(page);
  for (const [width, height, horizontal] of [
    [1440, 900, true],
    [834, 1112, true],
    [390, 844, false],
    [320, 568, false],
  ] as const) {
    await page.setViewportSize({ width, height });
    await checkActive(0);
    const first = await panels.first().boundingBox();
    const second = await panels.nth(1).boundingBox();
    assert.ok(first && second);
    assert.equal(first.x, 0);
    if (horizontal) {
      assert.equal(first.y, 0);
      assert.equal(first.height, height);
      assert.ok(first.width > second.width && second.width >= 44);
      assert.ok(Math.abs(second.x - first.width) < 1);
      await panels.nth(1).hover();
    } else {
      assert.equal(
        first.width,
        await page.evaluate(() => document.documentElement.clientWidth)
      );
      assert.ok(first.height > second.height && second.height >= 44);
      assert.ok(Math.abs(second.y - first.y - first.height) < 1);
      await buttons.nth(1).tap();
    }
    await checkActive(1);
    const open = await panels.nth(1).boundingBox();
    assert.ok(open);
    assert.ok(
      horizontal ? open.width > second.width : open.height > second.height
    );
    await buttons.nth(1).press('Home');
    await checkActive(0);
    await checkFocus(buttons.first());
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await buttons.first().press('ArrowLeft');
  await checkActive(catalogue.length - 1);
  await checkFocus(buttons.last());
  assert.equal(
    await main.evaluate(
      (element) => element.getAnimations({ subtree: true }).length
    ),
    0
  );
  await page.setViewportSize(MOBILE);
  for (const [index, [, url]] of catalogue.entries()) {
    const button = buttons.nth(index);
    await button.press(index % 2 ? 'Space' : 'Enter');
    await checkActive(index);
    await checkFocus(button);
    await tabTo(visit);
    await checkVisit(visit, url);
  }
  await checkDetails(page);
  await page.setViewportSize(MOBILE);
}
