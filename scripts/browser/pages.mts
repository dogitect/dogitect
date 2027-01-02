// Copyright 2026 Leon Xia. MIT License.

import assert from 'node:assert/strict';
import type { Page } from 'playwright-core';
import {
  checkPage,
  decodeImage,
  checkFocus,
  checkPaperBackground,
  checkReadingColumn,
  navigate,
  tabTo,
} from './shared.mts';

const INTRO = 'Leon Xia';

// Establish which rendering path finished before leaving the scene. The
// renderer deliberately aborts outstanding requests on navigation.
async function checkHalloweenLayers(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const loaded = (path: string): boolean =>
      performance.getEntriesByName(new URL(path, location.href).href).length >
      0;
    if (!loaded('/porch/lanterns.webp')) {
      return false;
    }
    return (
      !!document.querySelector('.porch-fallback span') ||
      (!!document.querySelector('canvas.visible') &&
        loaded('/stars/hyg-v41-v6.json'))
    );
  });
}

// Resizing or leaving the route aborts unfinished layers. Let Angular apply
// the selection and the renderer start its requests before checking the
// next composition. Deliberate rapid season changes are tested separately.
async function finishSceneRequests(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
  );
  const layers = (await page.requests()).filter(
    (request) =>
      /^\/(masters|porch|opening|stars)\//.test(
        new URL(request.url()).pathname
      ) && !request.failure()
  );
  await Promise.all(
    layers.map(async (request) => {
      const response = await request.response();
      assert.ok(response && response.ok(), request.url());
      assert.equal(await response.finished(), null, request.url());
    })
  );
}

async function checkTimeline(page: Page): Promise<void> {
  const slider = page.getByRole('slider', {
    name: 'Preview time in Hong Kong',
  });
  for (const [width, height, rows] of [
    [1440, 900, 1],
    [1181, 820, 1],
    [1180, 820, 2],
    [761, 375, 2],
    [760, 375, 3],
    [667, 375, 3],
    [568, 320, 3],
  ]) {
    await page.setViewportSize({ width, height });
    const size = await slider.boundingBox();
    assert.ok(
      size &&
        size.height === 44 &&
        Math.abs(size.x + size.width / 2 - width / 2) <= 1 / 64
    );
    assert.equal(
      await page.locator('.strip').evaluate((strip) => {
        const children = Array.from(strip.children, (child) =>
          child.getBoundingClientRect()
        );
        return strip.clientWidth >= strip.scrollWidth &&
          children.every((rect) => rect.top >= 0 && rect.bottom <= innerHeight)
          ? new Set(children.map((rect) => Math.round(rect.top))).size
          : 0;
      }),
      rows
    );
  }
  await slider.fill('719');
  await slider.press('ArrowRight');
  await page.getByText('12:00 HKT', { exact: true }).waitFor();
  await checkFocus(slider);
  assert.equal(await slider.inputValue(), '720');
  assert.equal(await slider.getAttribute('aria-valuetext'), '12:00 HKT');
  await slider.press('ArrowLeft');
  assert.equal(await slider.inputValue(), '719');
}

export async function checkHome(
  page: Page,
  cancelledLayers: string[]
): Promise<void> {
  const open = await page.goto('/');
  assert.equal(open?.status(), 200);
  const root = page.locator('app-hero-background');
  const photo = root.locator('picture img');
  const preview = root.getByRole('region', { name: 'Scene preview' });
  const weather = root.getByRole('button', {
    name: /Hong Kong weather details/,
  });
  const menu = page.getByRole('navigation', { name: 'Main navigation' });
  const toggle = page.getByRole('button', { name: 'Toggle navigation menu' });
  await root.getByRole('heading', { name: 'Hi', exact: true }).waitFor();
  await decodeImage(photo);
  const initial = await photo.getAttribute('src');
  assert.match(
    initial ?? '',
    /^\/opening\/(spring|summer|autumn|winter)-[a-z]+\.webp$/
  );
  assert.equal(
    await page.locator('app-scene-preview,main a[href="/projects"]').count(),
    0
  );
  assert.equal(await root.locator('canvas').count(), 1);
  assert.equal(await page.locator('#hero-lcp').count(), 0);
  assert.equal(
    await photo.evaluate((node) => getComputedStyle(node).opacity),
    '1'
  );
  await checkPage(page);
  await tabTo(page.getByRole('link', { name: 'Skip to content' }));
  await page.keyboard.press('Enter');
  await checkFocus(page.getByRole('main'));
  const details = root.locator('#observations');
  const checkHidden = async (): Promise<void> => {
    assert.equal(
      await root
        .locator('.weather, app-weather-icon, #observations, app-scene-preview')
        .count(),
      0
    );
  };
  await checkHidden();
  await page.keyboard.press('x');
  const closePreview = preview.getByRole('button', { name: 'Close preview' });
  await closePreview.waitFor();
  await tabTo(weather);
  await weather.press('Enter');
  await details.getByText(/King's Park/).waitFor();
  await details.getByText('0 mm').waitFor();
  await details.getByText('3 km/h', { exact: true }).waitFor();
  await details.getByText('8 km/h', { exact: true }).waitFor();
  assert.doesNotMatch(
    await details.innerText(),
    /Limited data|Sky unavailable/
  );
  await checkPage(page);
  await page.keyboard.press('Escape');
  await details.waitFor({ state: 'hidden' });
  await checkFocus(weather);
  assert.ok(await closePreview.isVisible());
  await weather.press('Enter');
  await details.waitFor();
  await page.keyboard.press('x');
  await details.waitFor({ state: 'detached' });
  await checkHidden();
  await checkFocus(page.getByRole('main'));
  await toggle.press('Enter');
  await menu.waitFor();
  await tabTo(menu.getByRole('link', { name: 'Overview' }));
  assert.deepEqual(await menu.locator('li a').allInnerTexts(), [
    'Overview',
    'Projects',
    'Insights',
    'Blog',
    'About',
    'Contact',
  ]);
  assert.equal(await menu.getByRole('link', { name: /GitHub/ }).count(), 1);
  await checkPage(page);
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'hidden' });
  await checkFocus(toggle);
  await page.keyboard.press('x');
  await weather.waitFor();
  assert.ok(await details.isHidden());
  await preview.getByRole('button', { name: 'Halloween' }).waitFor();
  await preview.getByRole('button', { name: 'Weather', exact: true }).click();
  await preview.getByRole('button', { name: 'Thunderstorm' }).click();
  await preview.getByRole('button', { name: 'Halloween' }).click();
  await preview.getByText('19:30 HKT', { exact: true }).waitFor();
  await checkHalloweenLayers(page);
  await finishSceneRequests(page);
  await decodeImage(photo);
  const rendered = (await root.locator('canvas.visible').count()) === 1;
  assert.equal(
    await photo.getAttribute('src'),
    rendered ? initial : '/opening/autumn-night.webp'
  );
  await weather.click();
  await details.getByText(/Thunderstorm .*10-31 .*19:30 HKT/).waitFor();
  await details.getByText('Live weather').waitFor();
  await page.keyboard.press('Escape');
  await details.waitFor({ state: 'hidden' });
  await preview.getByRole('button', { name: /^Sunset/ }).click();
  assert.equal(
    await preview
      .getByRole('button', { name: 'Halloween' })
      .getAttribute('aria-pressed'),
    'true'
  );
  assert.deepEqual(cancelledLayers, []);
  for (const season of ['Winter', 'Spring', 'Summer']) {
    await preview.getByRole('button', { name: season }).click();
    await preview
      .getByRole('button', { name: season, pressed: true })
      .waitFor();
    await preview
      .getByRole('button', { name: 'Halloween', pressed: false })
      .waitFor();
    if (rendered) {
      assert.equal(await photo.getAttribute('src'), initial);
    } else {
      await root
        .locator('img[src^="/opening/' + season.toLowerCase() + '-"]')
        .waitFor();
      await decodeImage(photo);
    }
  }
  if (rendered) {
    assert.equal(
      await page.evaluate(
        () =>
          performance
            .getEntriesByType('resource')
            .filter((entry) =>
              new URL(entry.name).pathname.startsWith('/opening/')
            ).length
      ),
      1
    );
  }
  await checkPage(page);
  for (const path of cancelledLayers.splice(0)) {
    assert.match(path, /^\/masters\/(autumn|winter|spring)\.webp$/);
  }
  await checkTimeline(page);
  await page.keyboard.press('x');
  await preview.waitFor({ state: 'detached' });
  await checkHidden();
  await checkFocus(toggle);
  assert.equal(await photo.getAttribute('src'), initial);
  await decodeImage(photo);
  await finishSceneRequests(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await root.locator('.plate.tall').waitFor();
  await finishSceneRequests(page);
  assert.match((await photo.getAttribute('src')) ?? '', /-portrait\.webp$/);
  await page.keyboard.press('x');
  await weather.tap();
  await details.getByText('Live weather').waitFor();
  const tools = await preview.locator('.tools').boundingBox();
  const panel = await details.boundingBox();
  assert.ok(tools && panel && tools.y + tools.height <= panel.y);
  assert.ok(panel.y + panel.height <= 844);
  await page.keyboard.press('Escape');
  await details.waitFor({ state: 'hidden' });
  await closePreview.tap();
  await preview.waitFor({ state: 'detached' });
  await checkHidden();
  await page.keyboard.press('x');
  await preview.getByRole('button', { name: 'Halloween' }).tap();
  await preview.getByText('19:30 HKT', { exact: true }).waitFor();
  await checkHalloweenLayers(page);
  await finishSceneRequests(page);
  await decodeImage(photo);
  await checkPage(page);
  await page.keyboard.press('Escape');
  await preview.waitFor({ state: 'detached' });
  await checkHidden();
  await decodeImage(photo);
  await finishSceneRequests(page);
  await page.setViewportSize({ width: 1366, height: 860 });
  await root.locator('.plate:not(.tall)').waitFor();
  await finishSceneRequests(page);
}

export async function checkIntroduction(page: Page): Promise<void> {
  await navigate(page, 'About');
  const title = page.getByRole('heading', { name: INTRO });
  await title.waitFor();
  await checkPage(page);
  assert.equal(await title.innerText(), INTRO);
  assert.equal(await page.locator('main canvas').count(), 0);
  assert.equal(await page.locator('main a, a[href="/services"]').count(), 0);
  await page.goto('/services');
  await page.waitForURL('/services');
  await page.getByRole('heading', { name: 'Services', level: 1 }).waitFor();
  await checkPage(page);
  await page.goBack();
  await title.waitFor();
}

export async function checkReducedMotion(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('heading', { name: 'Hi', exact: true }).waitFor();
  await decodeImage(page.locator('.plate img'));
  await page.keyboard.press('x');
  const preview = page.getByRole('region', { name: 'Scene preview' });
  await preview.getByRole('button', { name: 'Halloween' }).waitFor();
  assert.equal(
    await preview.getByRole('button', { name: 'Meteor' }).isDisabled(),
    true
  );
  await finishSceneRequests(page);
  await preview.getByRole('button', { name: 'Halloween' }).click();
  await preview.getByText('19:30 HKT', { exact: true }).waitFor();
  await checkHalloweenLayers(page);
  await finishSceneRequests(page);
  await decodeImage(page.locator('.plate img'));
  await checkPage(page);
  await preview.getByRole('button', { name: 'Close preview' }).click();
  await preview.waitFor({ state: 'detached' });
  await decodeImage(page.locator('.plate img'));
  await finishSceneRequests(page);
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
  assert.equal(
    await page.locator('app-hero-background,main canvas').count(),
    0
  );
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
  await checkPaperBackground(page);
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
    await checkPaperBackground(page);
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
    await page.evaluate(() => document.fonts.ready);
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
