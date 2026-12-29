// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Checks Worker document routing against the production build. */

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import sharp from 'sharp';
import projects from '../content/projects/projects.json';
import { imagePaths } from './build-images';
import { join } from 'node:path';
import { isInsightCase } from '../src/shared/content';
import worker from '../workers/dogitect';
import { ASSETS_ORIGIN } from '../src/shared/images';
import { isInsightFile } from '../src/shared/insight-article';
import { isBlogCard, isBlogFile } from '../src/shared/blog';
import { readBlogSource } from './blog-source';
import { readInsightSource } from './insights-source';

const DIST = 'dist/dogitect/browser';
const ORIGIN = 'https://dogitect.com';
const shell = Bun.file(join(DIST, 'index.html'));
assert.ok(await shell.exists(), 'Run bun run build before the smoke test');

const assets = {
  async fetch(request: Request | URL): Promise<Response> {
    const url = request instanceof URL ? request : new URL(request.url);
    const file = Bun.file(join(DIST, url.pathname));
    if (await file.exists()) {
      return new Response(file);
    }
    return request instanceof Request
      ? new Response(shell)
      : new Response(null, { status: 404 });
  },
};

async function document(path: string, status: number): Promise<string> {
  const response = await worker.fetch(new Request(new URL(path, ORIGIN).href), {
    ASSETS: assets,
  });
  assert.equal(response.status, status, path);
  assert.equal(response.headers.get('location'), null, path);
  const policy = response.headers.get('content-security-policy') ?? '';
  assert.match(
    policy,
    /style-src [^;]*'nonce-[^']+'[^;]*https:\/\/fonts\.googleapis\.com/
  );
  assert.ok(policy.includes("font-src 'self' https://fonts.gstatic.com"));
  assert.ok(policy.includes("frame-src 'none'"));
  const html = await response.text();
  assert.equal(
    html.match(/"@type":\s*"BreadcrumbList"/g)?.length ?? 0,
    path === '/' || status === 404 ? 0 : 1,
    path
  );
  assert.doesNotMatch(html, /"@type":\s*"FAQPage"/);
  if (path !== '/insights' && !/^\/blog\/?$/.test(path)) {
    assert.doesNotMatch(html, /"@type":\s*"ItemList"/);
  }
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
  assert.ok(image, path);
  const url = new URL(image);
  assert.ok([ORIGIN, ASSETS_ORIGIN].includes(url.origin), path);
  const { width, height } = (
    await sharp(
      join(url.origin === ORIGIN ? DIST : 'public', url.pathname)
    ).metadata()
  ).autoOrient;
  assert.ok(
    html.includes(`property="og:image:width" content="${width}"`),
    path
  );
  assert.ok(
    html.includes(`property="og:image:height" content="${height}"`),
    path
  );
  return html;
}

const home = await document('/', 200);
assert.ok(home.includes('property="og:site_name" content="DOGITECT"'));
assert.ok(home.includes('https://fonts.googleapis.com/css2?family=Inter'));
assert.doesNotMatch(home, /roboto|\.woff2/i);
assert.ok(
  home.includes('<title>DOGITECT — AI &amp; Cloud Solutions Architect</title>')
);
// Measure each linked resource independently, as served over HTTP.
const initialFiles = new Set(
  Array.from(
    home.matchAll(
      /<(?:script|link)\b[^>]*\b(?:src|href)="([\w./-]+\.(?:js|css))"/g
    ),
    ([, file]) => file
  )
);
assert.ok(initialFiles.size > 0, 'Missing initial assets');
let compressedBytes = 0;
for (const asset of initialFiles) {
  compressedBytes += gzipSync(
    await Bun.file(join(DIST, asset)).bytes()
  ).byteLength;
}
console.log(`Initial JavaScript and CSS: ${compressedBytes} bytes gzipped.`);
assert.ok(
  compressedBytes <= 115_000,
  'Initial JavaScript and CSS exceed 115 kB gzipped'
);
const { cases, articles, errors } = await readInsightSource();
assert.deepEqual(errors, []);
assert.doesNotMatch(home, /"localPdfs"/);
const insightUrls = cases.map(({ slug }) => `${ORIGIN}/insights/${slug}`);
const sitemap = await Bun.file(join(DIST, 'sitemap.xml')).text();
assert.doesNotMatch(sitemap, /<loc>https:\/\/dogitect\.com\/projects\//);
for (const [path, name] of [
  ['/insights', 'Insights'],
  ['/projects', 'Projects'],
  ['/blog', 'Blog'],
  ['/about', 'About'],
  ['/contact', 'Contact'],
]) {
  const html = await document(path, 200);
  assert.ok(html.includes(`<title>${name} | DOGITECT</title>`));
  assert.ok(html.includes(`rel="canonical" href="${ORIGIN}${path}"`));
  assert.ok(sitemap.includes(`<loc>${ORIGIN}${path}</loc>`));
}
const privacy = await document('/privacy', 200);
assert.ok(privacy.includes('<title>Privacy | DOGITECT</title>'));
assert.ok(privacy.includes('rel="canonical" href="' + ORIGIN + '/privacy"'));
assert.match(privacy, /name="robots" content="noindex, nofollow"/);
assert.ok(!sitemap.includes('/privacy'));
assert.ok(!sitemap.includes('/bot'));
for (const path of ['/bot', '/bot/']) {
  const bot = await document(path, 200);
  assert.ok(bot.includes('<title>DOGITECTBot | DOGITECT</title>'));
  assert.ok(bot.includes(`rel="canonical" href="${ORIGIN}/bot"`));
  assert.match(bot, /name="robots" content="noindex, nofollow"/);
  assert.match(bot, /name="color-scheme" content="light"/);
  assert.match(bot, /name="theme-color" content="#ffffff"/);
  assert.doesNotMatch(bot, /id="hero-lcp"/);
}
for (const path of [
  '/solutions/attemor',
  '/solutions/hermit',
  '/solutions/hermit/',
  '/solutions/oceanmerce',
  '/projects/hermit',
  '/projects/hermit/',
  '/blog/index',
  '/blog/unknown.json',
  '/blog/hello-world/extra',
  '/blog/ai-work-agent',
  '/blog/not-a-real-post/',
]) {
  const removed = await document(path, 404);
  assert.ok(removed.includes('content="noindex, nofollow"'), path);
}
assert.deepEqual(
  Array.from(
    sitemap.matchAll(/<loc>([^<]+\/insights\/[^<]+)<\/loc>/g),
    (match) => match[1]
  ),
  insightUrls
);
function schemaBlocks(html: string): string[] {
  return Array.from(
    html.matchAll(
      /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g
    ),
    (match) => match[1]
  );
}
const schemas = schemaBlocks(home).map((text) => JSON.parse(text));
const navigation = schemas.find(
  (schema) => schema['@type'] === 'SiteNavigationElement'
);
assert.ok(!JSON.stringify(navigation).includes('/privacy'));
assert.ok(!JSON.stringify(navigation).includes('/bot'));
assert.equal(navigation.hasPart[1].name, 'Projects');
assert.equal(navigation.hasPart[1].url, ORIGIN + '/projects');
assert.equal(navigation.hasPart[2].name, 'Blog');
assert.equal(navigation.hasPart[2].url, ORIGIN + '/blog');
const jobTitle = 'AI & Cloud Solutions Architect';
assert.equal(
  schemas.find((schema) => schema['@type'] === 'Person')?.jobTitle,
  jobTitle
);
assert.equal(
  schemas.find((schema) => schema['@type'] === 'WebSite')?.author.jobTitle,
  jobTitle
);
const lists = schemaBlocks(await document('/insights', 200))
  .map((text) => JSON.parse(text))
  .filter((schema) => schema['@type'] === 'ItemList');
assert.equal(lists.length, 1);
const [list] = lists;
assert.equal(list.name, 'Insights');
assert.equal(list.numberOfItems, cases.length);
assert.equal(list.itemListElement.length, cases.length);
for (const [i, insight] of cases.entries()) {
  const entry = list.itemListElement[i];
  assert.equal(entry.position, i + 1);
  assert.equal(entry.item.url, insightUrls[i]);
  assert.equal(entry.item.creator.name, insight.author ?? 'Leon Xia');
  if (insight.author === 'DOGITECT Insights') {
    assert.equal(entry.item.creator['@type'], 'Organization');
    assert.equal(entry.item.creator.url, ORIGIN);
  } else {
    assert.equal(entry.item.creator['@type'], 'Person');
    assert.equal(entry.item.creator.jobTitle, jobTitle);
    assert.equal(entry.item.creator.url, ORIGIN + '/about');
  }
  assert.equal(entry.item.name, insight.title);
  assert.equal(entry.item.description, insight.description);
}
assert.match(
  home,
  /<link\b(?=[^>]*\brel="stylesheet")(?=[^>]*\bhref="[^" ]+\.css")(?![^>]*\b(?:media|onload)=)[^>]*>/,
  'Production styles use a normal stylesheet link compatible with the Worker CSP'
);
const thanks = await document('/contact/thank-you', 200);
assert.doesNotMatch(thanks, /"@type":\s*"ItemList"/);
assert.ok(thanks.includes('<title>Thank you | DOGITECT</title>'));
assert.match(thanks, /name="googlebot"\s+content="noindex, nofollow"/);
const responsiveHero = home.match(/imagesrcset="([^"]+)"/)?.[1];
assert.ok(responsiveHero, 'The built homepage preloads responsive images');
assert.ok(
  home.includes(` srcset="${responsiveHero}"`),
  'Hero and preload share candidates'
);
for (const candidate of responsiveHero.split(', ')) {
  const [path] = candidate.split(' ');
  const url = new URL(path, ORIGIN);
  if (url.origin === ORIGIN) {
    assert.ok(url.pathname.startsWith('/images-responsive/'), path);
    assert.ok(await Bun.file(join(DIST, url.pathname)).exists(), path);
  } else {
    assert.equal(url.origin, ASSETS_ORIGIN);
    assert.ok(url.pathname.startsWith('/images/'), path);
    assert.ok(await Bun.file(join('public', url.pathname)).exists(), path);
  }
}
assert.ok(responsiveHero.includes(`${ASSETS_ORIGIN}/images/bg.avif `));

for (const [i, insight] of cases.entries()) {
  const path = `/insights/${insight.slug}`;
  const html = await document(path, 200);
  const title = insight.seoTitle ?? insight.title + ' | DOGITECT';
  assert.ok(html.includes('<title>' + title + '</title>'), path);
  assert.ok(html.includes(`rel="canonical" href="${ORIGIN}${path}"`), path);
  const image = insight.social
    ? ORIGIN + '/content/insights/' + insight.slug + '/social.jpg'
    : ASSETS_ORIGIN + '/' + insight.imagePath;
  assert.ok(html.includes('property="og:image" content="' + image + '"'), path);
  assert.ok(
    html.includes(
      'property="og:title" content="' + (insight.social?.title ?? title) + '"'
    ),
    path
  );
  assert.ok(
    html.includes(
      'property="og:description" content="' +
        (insight.social?.description ?? insight.description) +
        '"'
    ),
    path
  );
  assert.ok(
    html.includes(
      'name="author" content="' + (insight.author ?? 'Leon Xia') + '"'
    ),
    path
  );
  assert.ok(html.includes('property="og:locale" content="en_GB"'), path);
  assert.ok(await Bun.file(join('public', insight.imagePath)).exists());
  const article: unknown = await Bun.file(
    join(DIST, 'content/insights', insight.slug, 'article.json')
  ).json();
  assert.ok(isInsightFile(article, insight.slug), path);
  assert.equal(article.title, insight.title);
  assert.equal(article.imagePath, insight.imagePath);
  const pdf = await Bun.file(
    `.angular/insight-pdfs/${insight.slug}.pdf`
  ).bytes();
  assert.equal(Buffer.from(pdf.subarray(0, 5)).toString(), '%PDF-');
  assert.equal(
    createHash('sha256').update(pdf).digest('hex'),
    article.pdfSha256
  );
  assert.ok(!('sections' in article));
  assert.deepEqual(article.blocks, articles[i].article.blocks);
  const metadata = schemaBlocks(html)
    .map((text) => JSON.parse(text))
    .find((item) => item['@type'] === 'Article');
  assert.equal(metadata.headline, article.title);
  assert.equal(metadata.dateModified, article.updated);
  assert.ok(html.includes('property="og:url" content="' + ORIGIN + path + '"'));
  assert.ok(!html.includes('id="hero-lcp"'));
  assert.notEqual(metadata.isAccessibleForFree, false);
  assert.ok(article.blocks.some((block) => block.type === 'html'));
  // References may legitimately cite public PDF reports. No local or release
  // attachment belongs in the article data.
  assert.doesNotMatch(
    JSON.stringify(article),
    /\/solutions\/[^"]+\.pdf|data:application\/pdf|"pdf"\s*:/i
  );
  assert.deepEqual(metadata.author, list.itemListElement[i].item.creator);
  assert.equal(metadata.inLanguage, 'en-GB');
  assert.equal(metadata.image, image);
  assert.ok(
    html.includes(
      'property="article:modified_time" content="' + article.updated + '"'
    )
  );
  assert.ok(
    sitemap.includes(
      '<loc>' +
        ORIGIN +
        path +
        '</loc>\n    <lastmod>' +
        article.updated +
        '</lastmod>'
    )
  );
  for (const [index, block] of article.blocks.entries()) {
    if (block.type === 'exhibit') {
      const base = join(
        DIST,
        'content/insights',
        insight.slug,
        'diagram-' + index
      );
      assert.equal(
        await Bun.file(base + '.svg').text(),
        articles[i].diagrams.get(index)
      );
      assert.equal(
        await Bun.file(base + '-mobile.svg').text(),
        articles[i].mobileDiagrams.get(index)
      );
    } else if (block.type === 'mermaid') {
      const file = join(
        DIST,
        'content/insights',
        insight.slug,
        'diagram-' + index + '.svg'
      );
      const svg = await Bun.file(file).text();
      assert.match(svg, /<svg\b[^>]*data-mermaid-version=/);
      assert.doesNotMatch(svg, /<(script|foreignObject)\b/i);
    }
  }
}

const posts: unknown = await Bun.file(
  join(DIST, 'content/insights/index.json')
).json();
assert.ok(Array.isArray(posts) && posts.every(isInsightCase));
assert.deepEqual(posts, cases);
assert.ok(posts.every((post) => !post.draft));
assert.ok(!sitemap.includes('/solutions'));
assert.deepEqual(Array.from(new Bun.Glob('**/*.pdf').scanSync(DIST)), []);
assert.deepEqual(
  Array.from(new Bun.Glob('content/solutions/**').scanSync(DIST)),
  []
);
assert.ok(!JSON.stringify(navigation).includes('/solutions'));
for (const suffix of ['', ...cases.map((item) => '/' + item.slug)]) {
  await document('/solutions' + suffix, 404);
  await document('/solutions' + suffix + '/?ref=test', 404);
}
const sources = (await readInsightSource(true)).cases;
const blog = await readBlogSource();
const uploads = imagePaths(cases, blog);
const cards: unknown = await Bun.file(
  join(DIST, 'content/blog/index.json')
).json();
assert.ok(Array.isArray(cards) && cards.every(isBlogCard));
assert.ok(cards.every((card) => !card.draft && !('blocks' in card)));
assert.deepEqual(
  cards.map((card) => card.slug),
  blog.map((post) => post.slug)
);
assert.equal(new Set(cards.map((card) => card.slug)).size, cards.length);
const blogUrls = blog.map((post) => ORIGIN + '/blog/' + post.slug);
assert.deepEqual(
  Array.from(
    sitemap.matchAll(/<loc>([^<]+\/blog\/[^<]+)<\/loc>/g),
    (match) => match[1]
  ),
  blogUrls
);
const blogList = schemaBlocks(await document('/blog/', 200))
  .map((text) => JSON.parse(text))
  .find((item) => item['@type'] === 'ItemList');
assert.deepEqual(
  blogList?.itemListElement.map(
    (entry: { item: { url: string } }) => entry.item.url
  ) ?? [],
  blogUrls
);
assert.deepEqual(Array.from(new Bun.Glob('**/*.md').scanSync(DIST)), []);
for (const post of blog) {
  const path = '/blog/' + post.slug;
  const html = await document(path, 200);
  const article: unknown = await Bun.file(
    join(DIST, 'content/blog', post.slug + '.json')
  ).json();
  assert.ok(isBlogFile(article, post.slug));
  assert.deepEqual(article.blocks, post.blocks);
  assert.equal(article.draft, false);
  assert.equal(article.date, post.date);
  assert.ok(html.includes('rel="canonical" href="' + ORIGIN + path + '"'));
  assert.ok(html.includes('property="og:url" content="' + ORIGIN + path + '"'));
  assert.ok(
    html.includes(
      'property="og:image" content="' + ASSETS_ORIGIN + '/' + post.cover + '"'
    )
  );
  assert.ok(
    html.includes(
      'name="twitter:image" content="' + ASSETS_ORIGIN + '/' + post.cover + '"'
    )
  );
  assert.ok(
    html.includes(
      'property="article:published_time" content="' + post.date + '"'
    )
  );
  assert.ok(!html.includes('id="hero-lcp"'));
  const metadata = schemaBlocks(html)
    .map((text) => JSON.parse(text))
    .find((item) => item['@type'] === 'BlogPosting');
  assert.equal(metadata.headline, post.title);
  assert.equal(metadata.datePublished, post.date);
  assert.equal(metadata.url, ORIGIN + path);
  assert.ok(
    sitemap.includes(
      '<loc>' +
        ORIGIN +
        path +
        '</loc>\n    <lastmod>' +
        post.date +
        '</lastmod>'
    )
  );
  for (const image of post.imagePaths) {
    assert.ok(uploads.includes(image));
    assert.ok(await Bun.file(join('public', image)).exists());
  }
  for (const index of post.diagrams.keys()) {
    const svg = await Bun.file(
      join(DIST, 'content/blog', post.slug, 'diagram-' + index + '.svg')
    ).text();
    assert.match(svg, /<svg\b[^>]*data-mermaid-version=/);
    assert.doesNotMatch(svg, /<(script|foreignObject)\b/i);
  }
}
for (const path of ['/blog/hello-world/', '/insights/hello-world']) {
  const html = await document(path, 200);
  assert.ok(
    html.includes('rel="canonical" href="' + ORIGIN + '/blog/hello-world"')
  );
}
for (const post of await readBlogSource(true)) {
  if (!post.draft) {
    continue;
  }
  await document('/blog/' + post.slug, 404);
  assert.ok(!sitemap.includes('/blog/' + post.slug + '</loc>'));
  assert.ok(
    !(await Bun.file(join(DIST, 'content/blog', post.slug + '.json')).exists())
  );
  for (const prefix of ['content/blog/', 'images-responsive/insights/']) {
    const dir = prefix + post.slug + '/';
    assert.ok(!home.includes(dir));
    assert.deepEqual(Array.from(new Bun.Glob(dir + '**').scanSync(DIST)), []);
  }
  assert.ok(
    !uploads.some((path) =>
      path.startsWith('images/insights/' + post.slug + '/')
    )
  );
}
for (const project of projects) {
  assert.ok(!sitemap.includes(project.url));
  assert.ok(uploads.includes(project.artwork));
  const variants = project.artwork
    .replace('images/', 'images-responsive/')
    .replace('.avif', '/*.avif');
  assert.ok(Array.from(new Bun.Glob(variants).scanSync(DIST)).length > 0);
}
for (const draft of sources.filter((post) => post.draft)) {
  assert.ok(
    !(await Bun.file(`.angular/insight-pdfs/${draft.slug}.pdf`).exists())
  );
  assert.deepEqual(
    Array.from(
      new Bun.Glob('content/insights/' + draft.slug + '/**').scanSync(DIST)
    ),
    []
  );
  assert.ok(!uploads.includes(draft.imagePath));
  assert.ok(
    !home.includes(draft.slug) &&
      !sitemap.includes('/insights/' + draft.slug + '</loc>')
  );
  assert.ok(
    !(await Bun.file(
      join(DIST, 'content/insights', draft.slug, 'article.json')
    ).exists())
  );
  assert.equal(
    Array.from(
      new Bun.Glob(
        'images-responsive/solutions/' + draft.slug + '/*.avif'
      ).scanSync(DIST)
    ).length,
    0
  );
}
const slugs = new Set(posts.map(({ slug }) => slug));
let missingSlug = 'production-smoke-missing';
while (slugs.has(missingSlug)) {
  missingSlug += '-missing';
}
const missing = await document(`/insights/${missingSlug}`, 404);
assert.ok(missing.includes('content="noindex, nofollow"'));
console.log('Production Worker smoke checks passed.');
