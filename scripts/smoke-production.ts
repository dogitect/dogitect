// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Checks Worker document routing against the production build. */

import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import sharp from 'sharp';
import projects from '../content/projects/projects.json';
import { imagePaths } from './build-images';
import { join } from 'node:path';
import { isInsightCase } from '../src/shared/content';
import worker from '../workers/dogitect';
import { ASSETS_ORIGIN } from '../src/shared/images';
import { isInsightFile } from '../src/shared/insight-article';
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
  const html = await response.text();
  assert.equal(
    html.match(/"@type":\s*"BreadcrumbList"/g)?.length ?? 0,
    path === '/' || status === 404 ? 0 : 1,
    path
  );
  assert.doesNotMatch(html, /"@type":\s*"FAQPage"/);
  if (path !== '/insights') {
    assert.doesNotMatch(html, /"@type":\s*"ItemList"/);
  }
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
  assert.ok(image, path);
  const { width, height } = (
    await sharp(join('public', new URL(image).pathname)).metadata()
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
const { cases, errors } = await readInsightSource();
assert.deepEqual(errors, []);
const insightUrls = cases.map(({ slug }) => `${ORIGIN}/insights/${slug}`);
const sitemap = await Bun.file(join(DIST, 'sitemap.xml')).text();
assert.doesNotMatch(
  sitemap,
  /<loc>https:\/\/dogitect\.com\/(?:projects\/|blog\b)/
);
for (const [path, name] of [
  ['/insights', 'Insights'],
  ['/projects', 'Projects'],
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
for (const path of [
  '/solutions/attemor',
  '/solutions/hermit',
  '/solutions/hermit/',
  '/solutions/oceanmerce',
  '/projects/hermit',
  '/projects/hermit/',
  '/blog',
  '/blog/hello-world',
  '/blog/',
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
assert.equal(navigation.hasPart[1].name, 'Projects');
assert.equal(navigation.hasPart[1].url, ORIGIN + '/projects');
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
  assert.equal(entry.item.creator.jobTitle, jobTitle);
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

for (const insight of cases) {
  const path = `/insights/${insight.slug}`;
  const html = await document(path, 200);
  assert.ok(html.includes(`<title>${insight.title} | DOGITECT</title>`), path);
  assert.ok(html.includes(`rel="canonical" href="${ORIGIN}${path}"`), path);
  assert.ok(
    html.includes(
      `property="og:image" content="${ASSETS_ORIGIN}/${insight.imagePath}"`
    ),
    path
  );
  assert.ok(await Bun.file(join('public', insight.imagePath)).exists());
  const article: unknown = await Bun.file(
    join(DIST, 'content/insights', insight.slug, 'article.json')
  ).json();
  assert.ok(isInsightFile(article, insight.slug), path);
  assert.equal(article.title, insight.title);
  assert.equal(article.imagePath, insight.imagePath);
  const metadata = schemaBlocks(html)
    .map((text) => JSON.parse(text))
    .find((item) => item['@type'] === 'Article');
  assert.equal(metadata.headline, article.title);
  assert.equal(metadata.dateModified, article.updated);
  assert.ok(html.includes('property="og:url" content="' + ORIGIN + path + '"'));
  assert.ok(!html.includes('id="hero-lcp"'));
  assert.notEqual(metadata.isAccessibleForFree, false);
  assert.ok(article.blocks.some((block) => block.type === 'html'));
  assert.doesNotMatch(JSON.stringify(article), /\.pdf\b/i);
  assert.equal(metadata.author.url, ORIGIN + '/about');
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
    if (block.type === 'mermaid') {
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
const uploads = imagePaths(cases);
for (const project of projects) {
  assert.ok(!sitemap.includes(`https://github.com/${project.repository}`));
  assert.ok(uploads.includes(project.artwork));
  const variants = project.artwork
    .replace('images/', 'images-responsive/')
    .replace('.avif', '/*.avif');
  assert.ok(Array.from(new Bun.Glob(variants).scanSync(DIST)).length > 0);
}
for (const draft of sources.filter((post) => post.draft)) {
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
