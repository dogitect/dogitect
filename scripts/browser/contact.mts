// Copyright 2026 Leon Xia. MIT License.

import assert from 'node:assert/strict';
import type { Page } from 'playwright-core';
import { checkFocus, checkPage, navigate, tabTo } from './shared.mts';

export async function checkContact(page: Page): Promise<void> {
  await navigate(page, 'Contact');
  const submit = page.getByRole('button', { name: 'Send', exact: true });
  await page.getByRole('heading', { level: 1, name: 'Contact' }).waitFor();
  assert.equal(await page.locator('form a').count(), 0);
  const originalHeight = await submit.evaluate(
    (node) => node.getBoundingClientRect().height
  );
  assert.ok(originalHeight >= 44);
  await submit.click();
  await page.getByText('Enter your name.').waitFor({ state: 'attached' });
  const name = page.getByLabel('Your name');
  await checkFocus(name);
  await name.click();
  await checkFocus(name);
  await checkPage(page);
  assert.equal(
    await submit.evaluate((node) => node.getBoundingClientRect().height),
    originalHeight
  );
  const fields = page.locator('form [aria-invalid="true"]');
  assert.equal(await fields.count(), 3);
  const descriptions = page.locator('form [id$="-error"]');
  assert.equal(await descriptions.count(), 3);
  for (const description of await descriptions.all()) {
    assert.ok(await description.isVisible());
    assert.ok(
      await description.evaluate(
        (node) => node.getBoundingClientRect().height > 1
      )
    );
    const id = await description.getAttribute('id');
    assert.ok(id);
    assert.equal(
      await fields.and(page.locator('[aria-describedby="' + id + '"]')).count(),
      1
    );
  }
  const email = page.getByLabel('Your email');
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
    .waitFor({ state: 'visible' });
  assert.ok(
    await alert.evaluate((node) => node.getBoundingClientRect().height > 1)
  );
  assert.equal(await name.inputValue(), 'Example Visitor');
  assert.equal(await email.inputValue(), 'visitor@example.com');
  assert.equal(await message.inputValue(), 'Browser check');
  await submit.click();
  await page.waitForURL('/contact/thank-you');
  await page
    .getByRole('heading', { name: 'Thank you for getting in touch.' })
    .waitFor();
  await checkPage(page);
}
