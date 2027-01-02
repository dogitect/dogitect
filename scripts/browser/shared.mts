// Copyright 2026 Leon Xia. MIT License.

import assert from 'node:assert/strict';
import axe from 'axe-core';
import type { Locator, Page } from 'playwright-core';

export const MOBILE: { width: number; height: number } = {
  width: 390,
  height: 844,
};

export async function checkPage(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled(
      document.getAnimations().map((item) => item.finished)
    );
  });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    ),
    page.url()
  );
  assert.equal(await page.locator('a[href="/privacy"]').count(), 0);
  assert.equal(await page.locator('a[href="/bot"]').count(), 0);
  await page.evaluate(axe.source);
  const violations = await page.evaluate(async () => {
    const results = await axe.run(document);
    return results.violations.map(({ id, nodes }) => ({
      id,
      nodes: nodes.map(({ target, failureSummary }) => ({
        target,
        failureSummary,
      })),
    }));
  });
  assert.deepEqual(violations, [], page.url());
}

export async function navigate(page: Page, name: string): Promise<void> {
  const toggle = page.getByRole('button', { name: 'Toggle navigation menu' });
  await toggle.click();
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name, exact: true })
    .click();
  await page.waitForURL(name === 'Overview' ? '/' : '/' + name.toLowerCase());
}

export async function decodeImage(image: Locator): Promise<void> {
  await image.evaluate((node) => {
    if (!(node instanceof HTMLImageElement)) {
      throw new Error('Expected an image');
    }
    return node.decode();
  });
}

export async function checkPaperBackground(page: Page): Promise<void> {
  assert.equal(
    await page.locator('app-hero-background, main canvas').count(),
    0
  );
  assert.deepEqual(
    await page.locator('app-root > .paper').evaluate((element) => {
      const paper = getComputedStyle(element);
      return [paper.backgroundColor, paper.backgroundImage];
    }),
    ['rgb(12, 16, 18)', 'none']
  );
}

export async function checkReadingColumn(page: Page): Promise<void> {
  const title = await page.locator('article h1').boundingBox();
  const text = await page
    .locator('article .article-prose p')
    .first()
    .boundingBox();
  assert.ok(title && text);
  assert.equal(text.x, title.x);
  assert.equal(text.width, title.width);
}

/** Check the focus target as well as any ring on the control or its pseudo-elements. */
export async function checkFocus(target: Locator): Promise<void> {
  const state = await target.evaluate((node) => ({
    active: node === document.activeElement,
    rings: [null, '::before', '::after'].filter((pseudo) => {
      const style = getComputedStyle(node, pseudo);
      return style.outlineStyle !== 'none' || style.boxShadow !== 'none';
    }),
  }));
  assert.deepEqual(state, { active: true, rings: [] }, target.toString());
}

/** Tabbing must preserve control dimensions and label colour. */
export async function tabTo(
  target: Locator,
  label: Locator = target
): Promise<void> {
  const appearance = async (): Promise<{ size: number[]; colour: string }> => ({
    size: await target.evaluate((node) => {
      const box = node.getBoundingClientRect();
      return [box.width, box.height];
    }),
    colour: await label.evaluate((node) => getComputedStyle(node).color),
  });
  const before = await appearance();
  await target.page().keyboard.press('Tab');
  await checkFocus(target);
  assert.deepEqual(await appearance(), before, target.toString());
}
