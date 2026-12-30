// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Exercises the production app on a loopback Worker in regular Chrome. */

import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import axe from 'axe-core';
import {
  chromium,
  type Locator,
  type Page,
  type Request,
} from 'playwright-core';
import { unstable_dev } from 'wrangler';

const RETIRED_PATHS = [
  '/insights',
  '/insights/',
  '/insights/hello-world',
  '/insights/ai-work-agent',
  '/insights/ai-customer-service/',
  '/insights/google-cloud-compute-platform',
  '/blog/index',
  '/blog/ai-work-agent',
  '/blog/not-a-real-post/',
  '/projects/hermit',
  '/projects/hermit/',
  '/solutions',
  '/solutions/',
  '/solutions/ai-work-agent',
  '/solutions/ai-customer-service/',
  '/solutions/google-cloud-compute-platform',
  '/solutions/attemor',
  '/solutions/hermit',
  '/solutions/hermit/',
  '/solutions/oceanmerce',
];
const INTRO = "Hi, I'm Leon Xia";
const MOBILE = { width: 390, height: 844 };

async function checkPage(page: Page): Promise<void> {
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

async function navigate(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: 'Toggle navigation menu' }).click();
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name, exact: true })
    .click();
  await page.waitForURL('/' + name.toLowerCase());
}

async function decodeImage(image: Locator): Promise<void> {
  await image.evaluate((node) => {
    if (!(node instanceof HTMLImageElement)) {
      throw new Error('Expected an image');
    }
    return node.decode();
  });
}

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

async function checkBlog(page: Page): Promise<void> {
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
    'https://assets.dogitect.com/images/blog/hello-world/cover.avif'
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
}

async function checkIntroduction(page: Page): Promise<void> {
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

async function checkBlackBackground(page: Page): Promise<void> {
  assert.equal(await page.locator('#hero-lcp, app-hero-background').count(), 0);
  assert.deepEqual(
    await page.evaluate(() => {
      const body = getComputedStyle(document.body);
      return [body.backgroundColor, body.backgroundImage];
    }),
    ['rgb(0, 0, 0)', 'none']
  );
}

async function checkReadingColumn(page: Page): Promise<void> {
  const title = await page.locator('article h1').boundingBox();
  const text = await page
    .locator('article .article-prose p')
    .first()
    .boundingBox();
  assert.ok(title && text);
  assert.equal(text.x, title.x);
  assert.equal(text.width, title.width);
}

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
  assert.ok(
    await performance.evaluate((node) => node === document.activeElement)
  );
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  assert.ok(
    await stage.evaluate(
      (node) => node.getAnimations({ subtree: true }).length > 0
    )
  );
  await stage.waitFor({ state: 'detached', timeout: 20_000 });
  assert.ok(await card.evaluate((button) => button === document.activeElement));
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
  assert.ok(
    await performance.evaluate((node) => node === document.activeElement)
  );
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
  assert.ok(await card.evaluate((button) => button === document.activeElement));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
}

async function checkProjects(page: Page): Promise<void> {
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
  assert.deepEqual(
    await firstCard.evaluate((button) => [
      getComputedStyle(button).outlineStyle,
      getComputedStyle(button, '::after').outlineStyle,
    ]),
    ['none', 'none'],
    'Typing after a click must not outline the project card'
  );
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

async function checkBot(page: Page): Promise<void> {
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

async function checkContact(page: Page): Promise<void> {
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
  assert.ok(
    await name.evaluate((element) => element === document.activeElement)
  );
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
  await name.fill('Example Visitor');
  await page.getByLabel('Your Email').fill('visitor@example.com');
  const message = page.getByLabel('What can I do for you?');
  await message.fill('Browser check');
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

async function verify(page: Page): Promise<void> {
  page.setDefaultTimeout(10000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (
      message.type() === 'error' &&
      !message.text().startsWith('Failed to load resource:')
    ) {
      errors.push(message.text());
    }
  });
  page.on('requestfailed', (request) =>
    errors.push(request.url() + ' ' + request.failure()?.errorText)
  );
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (
      response.status() === 404 &&
      (RETIRED_PATHS.includes(path) ||
        path === '/content/blog/ai-work-agent.json' ||
        path === '/content/blog/not-a-real-post.json')
    ) {
      return;
    }
    if (response.status() === 429 && path === '/api/contact') {
      return;
    }
    if (response.status() >= 400) {
      errors.push(response.status() + ' ' + response.url());
    }
  });
  // Exercise local masters even when Chrome selects the production CDN candidate.
  await page.route('https://assets.dogitect.com/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (!/^\/images\/[\w/-]+\.avif$/.test(path)) {
      await route.abort();
      return;
    }
    await route.fulfill({ path: join('public', path) });
  });
  let attempts = 0;
  await page.route('**/api/contact', async (route) => {
    attempts++;
    await route.fulfill({ status: attempts === 1 ? 429 : 204 });
  });
  await page.goto('/');
  await page.getByRole('heading', { name: 'Hi', exact: true }).waitFor();
  await checkPage(page);
  const toggle = page.getByRole('button', { name: 'Toggle navigation menu' });
  await toggle.press('Enter');
  await page.getByRole('navigation').waitFor();
  await checkPage(page);
  await page.keyboard.press('Escape');
  await page.getByRole('navigation').waitFor({ state: 'hidden' });
  assert.ok(
    await toggle.evaluate((button) => button === document.activeElement)
  );
  await checkIntroduction(page);
  const apiRequests: string[] = [];
  const trackApi = (request: Request): void => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/api/')) {
      apiRequests.push(path);
    }
  };
  page.on('request', trackApi);
  await checkBlog(page);
  page.off('request', trackApi);
  assert.deepEqual(apiRequests, []);
  await checkProjects(page);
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
  await checkBot(page);
  await checkContact(page);
  await checkBlackBackground(page);
  await page.emulateMedia({ colorScheme: null });
  assert.equal(attempts, 2);
  for (const path of RETIRED_PATHS) {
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
  assert.deepEqual(errors, []);
}

async function checkInChrome(baseURL: string): Promise<void> {
  const profile = await mkdtemp(join(tmpdir(), 'dogitect-chrome-'));
  try {
    const context = await chromium.launchPersistentContext(profile, {
      channel: 'chrome',
      headless: true,
      baseURL,
      viewport: { width: 1366, height: 860 },
      reducedMotion: 'no-preference',
    });
    try {
      await verify(await context.newPage());
    } finally {
      await context.close();
    }
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
}

async function run(): Promise<void> {
  const worker = await unstable_dev('workers/dogitect.ts', {
    config: 'wrangler.jsonc',
    ip: '127.0.0.1',
    port: 0,
    local: true,
    persist: false,
    logLevel: 'warn',
    experimental: { forceLocal: true, watch: false, disableDevRegistry: true },
  });
  try {
    await checkInChrome('http://127.0.0.1:' + worker.port);
    console.log('Chrome browser and accessibility checks passed.');
  } finally {
    await worker.stop();
  }
}

await run();
