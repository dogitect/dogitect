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
  await page.getByRole('button', { name: 'Toggle navigation menu' }).click();
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name, exact: true })
    .click();
  await page.waitForURL('/' + name.toLowerCase());
}

export async function decodeImage(image: Locator): Promise<void> {
  await image.evaluate((node) => {
    if (!(node instanceof HTMLImageElement)) {
      throw new Error('Expected an image');
    }
    return node.decode();
  });
}

export async function checkBlackBackground(page: Page): Promise<void> {
  assert.equal(await page.locator('#hero-lcp, app-hero-background').count(), 0);
  assert.deepEqual(
    await page.evaluate(() => {
      const body = getComputedStyle(document.body);
      return [body.backgroundColor, body.backgroundImage];
    }),
    ['rgb(0, 0, 0)', 'none']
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

/** Compare focus-only styles without mistaking validation or hover for keyboard feedback. */
export async function tabTo(target: Locator): Promise<void> {
  const appearance = (): Promise<string[]> =>
    target.evaluate(async (node) => {
      await Promise.allSettled(
        node.getAnimations().map((animation) => animation.finished)
      );
      const style = getComputedStyle(node);
      return [
        style.color,
        style.backgroundColor,
        style.borderBottomColor,
        style.borderBottomStyle,
        style.textDecorationLine,
      ];
    });
  const before = await appearance();
  await target.page().keyboard.press('Tab');
  await checkFocus(target);
  assert.deepEqual(await appearance(), before, target.toString());
}
