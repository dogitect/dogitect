// Copyright 2026 Leon Xia. MIT License.

import assert from 'node:assert/strict';
import type { Page } from 'playwright-core';
import { checkFocus, checkPage, navigate, tabTo } from './shared.mts';

export async function checkContact(page: Page): Promise<void> {
  await navigate(page, 'Contact');
  const submit = page.getByRole('button', { name: 'Send', exact: true });
  // Measure layout independently of automatic scrolling and the hover transform.
  const submitPosition = (): Promise<{ top: number; height: number }> =>
    submit.evaluate((node) => {
      if (!(node instanceof HTMLButtonElement)) {
        throw new Error('Missing submit button');
      }
      return { top: node.offsetTop, height: node.offsetHeight };
    });
  const original = await submitPosition();
  await submit.click();
  await page.getByText('Enter your name.').waitFor({ state: 'attached' });
  const name = page.getByLabel('Your Name');
  await checkFocus(name);
  await checkPage(page);
  const footer = page.locator('footer');
  const footerBox = await footer.boundingBox();
  const buttonBox = await submit.boundingBox();
  assert.deepEqual(await submitPosition(), original);
  assert.ok(
    footerBox && buttonBox && buttonBox.y + buttonBox.height < footerBox.y
  );
  const fields = page.locator('form [aria-invalid="true"]');
  assert.equal(await fields.count(), 3);
  const descriptions = page.locator('form [id$="-error"]');
  assert.equal(await descriptions.count(), 3);
  for (const description of await descriptions.all()) {
    assert.ok(
      await description.evaluate(
        (node) =>
          node.getBoundingClientRect().height <= 1 &&
          getComputedStyle(node).overflow === 'hidden'
      )
    );
  }
  const email = page.getByLabel('Your Email');
  const message = page.getByLabel('What can I do for you?');
  await name.fill('Example Visitor');
  await tabTo(email);
  await email.fill('visitor@example.com');
  await tabTo(message);
  await message.fill('Browser check');
  await tabTo(submit);
  await submit.click();
  const alert = page.getByRole('alert');
  await alert
    .filter({ hasText: /Too many attempts/ })
    .waitFor({ state: 'attached' });
  assert.ok(
    await alert.evaluate(
      (node) =>
        node.getBoundingClientRect().height <= 1 &&
        getComputedStyle(node).overflow === 'hidden'
    )
  );
  assert.ok(
    await submit.evaluate(
      (node) => getComputedStyle(node, '::after').borderBottomStyle === 'solid'
    )
  );
  assert.equal(await message.inputValue(), 'Browser check');
  await submit.click();
  await page.waitForURL('/contact/thank-you');
  await page
    .getByRole('heading', { name: 'Thank you for getting in touch.' })
    .waitFor();
  await checkPage(page);
}
