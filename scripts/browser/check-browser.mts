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
  await page.getByText('Welcome to Insights.', { exact: true }).waitFor();
  assert.equal(await contact.getAttribute('href'), '/contact');
  assert.equal(
    await page.locator('article time').getAttribute('datetime'),
    '2026-12-01'
  );
  assert.equal(await page.locator('article time').innerText(), 'Dec 1, 2026');
  assert.equal(
    await page.locator('meta[property="og:image"]').getAttribute('content'),
    'https://assets.dogitect.com/images/insights/hello-world/cover.avif'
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
  await checkReadingColumn(page, 'blog');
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
  const suffix = '?ref=archive#hello';
  const legacy = await page.goto('/insights/hello-world' + suffix);
  assert.equal(legacy?.status(), 200);
  await page.waitForURL(path + suffix);
  await title.waitFor();
  assert.equal(
    await page.locator('link[rel="canonical"]').getAttribute('href'),
    canonical
  );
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

const insights = {
  'ai-work-agent': {
    name: 'When does an AI agent become a digital worker?',
    title: 'AI employees and the cost of reliable work | DOGITECT',
    sections: 10,
    exhibits: 11,
    notes: 15,
  },
  'ai-customer-service': {
    name: 'AI customer service and the cost of closing a case too soon',
    title: 'AI customer service and the cost of closing a case too soon',
    sections: 13,
    exhibits: 12,
    notes: 19,
  },
  'google-cloud-compute-platform': {
    name: 'Architecting the AI-Native Cloud: From Prototype to Production',
    title: 'Architecting the AI-Native Cloud | DOGITECT Insights',
    sections: 12,
    exhibits: 12,
    notes: 27,
  },
};

// Finish decoding the requested covers before a resize or navigation can
// replace them. The reading layout loads each image as it comes into view.
async function checkCovers(page: Page): Promise<void> {
  const covers = page.locator('article[data-insight] img');
  await covers.first().waitFor({ state: 'attached' });
  assert.equal(await covers.count(), Object.keys(insights).length);
  const reading = (await page.locator('.reading-case').count()) > 0;
  for (const cover of await covers.all()) {
    if (reading) {
      await cover.scrollIntoViewIfNeeded();
    } else {
      const fillsSlide = await cover.evaluate((image) => {
        const slide = image.closest('article');
        if (!slide) {
          return false;
        }
        const bounds = slide.getBoundingClientRect();
        const photo = image.getBoundingClientRect();
        return (['left', 'right', 'top', 'bottom'] as const).every(
          (edge) => Math.abs(bounds[edge] - photo[edge]) < 1
        );
      });
      assert.ok(fillsSlide, 'A stacked Insights photo must fill its slide');
    }
    await cover.evaluate(async (image) => {
      if (!(image instanceof HTMLImageElement && image.alt.trim())) {
        throw new Error('Expected cover art with a text alternative');
      }
      await image.decode();
    });
  }
}

async function checkInsights(page: Page): Promise<void> {
  await navigate(page, 'Insights');
  const region = page.getByRole('region', { name: 'Insight cards' });
  await region.waitFor();
  assert.equal(
    await page.locator('meta[property="article:published_time"]').count(),
    0
  );
  assert.equal(await page.locator('main a[href^="/blog/"]').count(), 0);
  assert.equal(await page.locator('a[href^="/api/"]').count(), 0);
  assert.deepEqual(
    await region.locator('h2').allTextContents(),
    Object.values(insights).map(({ name }) => name)
  );
  assert.deepEqual(await region.locator('article a').allTextContents(), [
    'Read More',
    'Read More',
    'Read More',
  ]);
  await checkPage(page);
  const copy = region.locator('article h2, article p');
  assert.ok(
    await copy.evaluateAll((elements) =>
      elements.every(
        (element) =>
          element.getBoundingClientRect().right <= innerWidth * 0.618 + 1
      )
    ),
    'Stacked card text must stay within the left 61.8% of the viewport'
  );
  const unhandled = await page.evaluate(() => {
    const key = new KeyboardEvent('keydown', {
      key: 'j',
      bubbles: true,
      cancelable: true,
    });
    return document.body.dispatchEvent(key);
  });
  assert.ok(unhandled, 'Letter shortcuts require focus');
  await region.press('j');
  await page.waitForFunction(() => Math.abs(scrollY - innerHeight) <= 1);
  const active = region.locator('article:not([inert])');
  assert.equal(await active.count(), 1);
  assert.ok(
    await region
      .locator('article')
      .nth(1)
      .evaluate((article) => article instanceof HTMLElement && !article.inert)
  );
  assert.ok(
    await region
      .locator('article')
      .first()
      .evaluate((article) => article instanceof HTMLElement && article.inert)
  );
  await checkCovers(page);
  await active
    .getByRole('link', {
      name: 'Read More — ' + insights['ai-customer-service'].name,
    })
    .press('Enter');
  await page.waitForURL('/insights/ai-customer-service');
  await checkArticle(page, 'ai-customer-service');
  await navigate(page, 'Insights');
  await region.waitFor();
  await checkCovers(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('.reading-case').first().waitFor();
  assert.equal(await region.count(), 0);
  await checkCovers(page);
  await page.goto('/insights?slug=missing');
  await page.getByRole('heading', { name: 'Insights', exact: true }).waitFor();
  await checkCovers(page);
  await checkPage(page);
  await page.setViewportSize({ width: 768, height: 320 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('.reading-case').first().waitFor();
  const lastLink = page.getByRole('link', {
    name: 'Read More — ' + insights['google-cloud-compute-platform'].name,
  });
  await lastLink.scrollIntoViewIfNeeded();
  const action = await lastLink.boundingBox();
  const signature = await page.locator('.footer__copyright').boundingBox();
  assert.ok(action && signature && action.x + action.width <= signature.x);
  await checkPage(page);
  await page.setViewportSize(MOBILE);
  await checkCovers(page);
  await page
    .getByRole('link', {
      name: 'Read More — ' + insights['ai-work-agent'].name,
    })
    .click();
  await page.waitForURL('/insights/ai-work-agent');
  await checkArticle(page, 'ai-work-agent');
  await page.setViewportSize({ width: 320, height: 568 });
  const direct = await page.goto('/insights/google-cloud-compute-platform');
  assert.equal(direct?.status(), 200);
  assert.equal(direct?.request().redirectedFrom(), null);
  await checkArticle(page, 'google-cloud-compute-platform');
  await navigate(page, 'Insights');
  await checkCovers(page);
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

async function checkReadingColumn(
  page: Page,
  view: 'insight' | 'privacy' | 'bot' | 'blog'
): Promise<void> {
  const title = await page.locator('article h1').boundingBox();
  const text = await page
    .locator('article .article-prose p')
    .first()
    .boundingBox();
  assert.ok(title && text);
  assert.equal(text.x, title.x);
  assert.equal(text.width, title.width);
  if (view !== 'insight') {
    return;
  }

  assert.equal(await page.locator('article > app-optimized-image').count(), 0);
  const exhibits = page.locator('article figure img, article figcaption');
  assert.ok(
    await exhibits.evaluateAll(
      (elements, column) =>
        elements.every((element) => {
          const { x, width } = element.getBoundingClientRect();
          return x === column.x && width === column.width;
        }),
      text
    ),
    'Align both edges of exhibits and captions with the prose'
  );
  const download = await page
    .locator('article > footer a[download]')
    .boundingBox();
  assert.ok(
    download && download.x === text.x,
    'Left-align the PDF link with the prose'
  );
}

async function checkArticle(
  page: Page,
  slug: keyof typeof insights
): Promise<void> {
  const { name, title, sections, exhibits, notes } = insights[slug];
  await page.getByRole('heading', { name, level: 1, exact: true }).waitFor();
  await page.locator('article .footnotes').waitFor();
  const update = page.locator('article time');
  assert.match(
    (await update.getAttribute('datetime')) ?? '',
    /^\d{4}-\d{2}-\d{2}$/
  );
  assert.ok(await update.isVisible());
  assert.equal(await page.locator('article h1 + p time').count(), 1);
  assert.equal(await page.locator('article nav').count(), 0);
  assert.equal(
    await page.getByText('On this page', { exact: true }).count(),
    0
  );
  const progress = page.getByRole('progressbar', { name: 'Reading progress' });
  await progress.waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  for (const position of [0, 0.5, 1, 0]) {
    await page.evaluate((fraction) => {
      const root = document.documentElement;
      scrollTo({
        top: (root.scrollHeight - root.clientHeight) * fraction,
        behavior: 'instant',
      });
    }, position);
    await page.waitForFunction((fraction) => {
      const bar = document.querySelector('article progress');
      return (
        bar instanceof HTMLProgressElement &&
        Math.abs(bar.position - fraction) < 0.001
      );
    }, position);
    assert.ok(
      await progress.evaluate((bar) => {
        const bounds = bar.getBoundingClientRect();
        return (
          bounds.top === 0 &&
          bounds.left === 0 &&
          bounds.width === document.documentElement.clientWidth &&
          bounds.height > 0
        );
      })
    );
  }
  const subheading = page.locator('article > app-article-prose h3[id]').first();
  const target = await subheading.getAttribute('id');
  assert.ok(target);
  await page.goto('/insights/' + slug + '#' + target);
  await page.waitForFunction(
    (id) =>
      location.hash === '#' + id &&
      Math.abs(
        (document.getElementById(id)?.getBoundingClientRect().top ?? 0) - 80
      ) < 2,
    target
  );
  const sizes = await page.evaluate(() =>
    [
      'article h1',
      'article .article-prose h2',
      'article .article-prose h3',
      'article .article-prose p',
    ].map((selector) => {
      const element = document.querySelector(selector);
      if (!element) {
        throw new Error('Missing article element: ' + selector);
      }
      return parseFloat(getComputedStyle(element).fontSize);
    })
  );
  assert.ok(sizes[0] > sizes[1] && sizes[1] > sizes[2] && sizes[2] > sizes[3]);
  const diagrams = page.locator('article figure img');
  assert.equal(await diagrams.count(), exhibits);
  assert.equal(
    await page
      .locator('article > app-article-prose .article-prose > h2')
      .count(),
    sections
  );
  assert.equal(await page.locator('article .footnotes li').count(), notes);
  for (const [index, diagram] of (await diagrams.all()).entries()) {
    await diagram.scrollIntoViewIfNeeded();
    const valid = await diagram.evaluate(async (image) => {
      if (!(image instanceof HTMLImageElement)) {
        return false;
      }
      await image.decode();
      const { width, height } = image.getBoundingClientRect();
      return (
        image.alt.length > 0 &&
        width > 0 &&
        Math.abs((width * image.naturalHeight) / image.naturalWidth - height) <
          1 &&
        image.currentSrc.endsWith('-mobile.svg') ===
          matchMedia('(max-width:820px)').matches
      );
    });
    assert.ok(valid, slug + ' exhibit ' + (index + 1));
    assert.ok(
      (
        await page.locator('article figure figcaption').nth(index).innerText()
      ).startsWith('Exhibit ' + (index + 1) + '. ')
    );
  }
  const enlarge = page.locator('article figure button').first();
  await enlarge.press('Enter');
  const viewer = page.getByRole('dialog', { name: 'Exhibit 1', exact: true });
  await viewer.locator('img').evaluate(async (image) => {
    if (!(image instanceof HTMLImageElement)) {
      throw new Error('Expected a full-size exhibit');
    }
    await image.decode();
  });
  await page.keyboard.press('Escape');
  await viewer.waitFor({ state: 'hidden' });
  assert.ok(
    await enlarge.evaluate((button) => button === document.activeElement)
  );
  if (slug === 'ai-customer-service') {
    assert.equal(await page.locator('#model tbody tr').count(), 4);
    await page.getByRole('radio', { name: '40%' }).check();
    await page
      .locator('app-support-model dl')
      .filter({ hasText: '155,472' })
      .waitFor();
    assert.ok(
      (await page.locator('app-support-model dl').innerText()).includes(
        '$13.38'
      )
    );
    await page.getByText('Methods and assumptions', { exact: true }).click();
    await page
      .getByRole('heading', { name: 'What if the rota does not change?' })
      .waitFor();
  }
  if (slug === 'google-cloud-compute-platform') {
    const result = page.locator('app-cloud-cost [role=status]');
    assert.deepEqual(await result.locator('strong').allTextContents(), [
      '$7.19',
      '$11.34',
    ]);
    const machines = page.getByLabel('VMs running continuously');
    await machines.fill('2');
    await result.filter({ hasText: '20.32 million' }).waitFor();
    await machines.fill('0');
    await result.filter({ hasText: 'must be between' }).waitFor();
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await result.filter({ hasText: '11.75 million' }).waitFor();
    assert.equal(await machines.inputValue(), '1');
    await page
      .getByText('Assumptions and calculation', { exact: true })
      .click();
    await page.locator('app-cloud-cost details a').first().waitFor();
  }
  const toggle = page.getByRole('button', { name: 'Toggle navigation menu' });
  assert.ok(await toggle.isVisible(), page.url());
  assert.equal(
    await page.locator('article header, article a[href="/insights"]').count(),
    0
  );
  assert.equal(
    await page.locator('article > footer:last-child a[download]').count(),
    1
  );
  await checkBlackBackground(page);
  await checkReadingColumn(page, 'insight');
  assert.equal(await page.locator('.cards-viewport').count(), 0);
  assert.equal(await page.title(), title);
  assert.equal(
    await page.locator('link[rel="canonical"]').getAttribute('href'),
    'https://dogitect.com/insights/' + slug
  );
  const download = page.getByRole('link', { name: 'Download PDF — ' + name });
  const downloadUrl = new URL((await download.getAttribute('href')) ?? '');
  assert.equal(
    downloadUrl.origin + downloadUrl.pathname,
    'https://assets.dogitect.com/solutions/' + slug + '.pdf'
  );
  assert.match(downloadUrl.search, /^\?v=[a-f0-9]{64}$/);
  await checkPage(page);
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
    assert.equal(
      await page
        .locator('body')
        .evaluate((body) => getComputedStyle(body).backgroundColor),
      'rgb(255, 255, 255)'
    );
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
    await checkReadingColumn(page, 'bot');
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
  await checkInsights(page);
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
  await checkReadingColumn(page, 'privacy');
  await checkPage(page);
  await checkBot(page);
  await checkContact(page);
  await checkBlackBackground(page);
  await page.emulateMedia({ colorScheme: null });
  assert.equal(attempts, 2);
  for (const path of RETIRED_PATHS) {
    const response = await page.goto(path);
    assert.equal(response?.status(), 404);
    assert.equal(response?.request().redirectedFrom(), null);
    await page.getByText('Page Not Found').waitFor();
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
