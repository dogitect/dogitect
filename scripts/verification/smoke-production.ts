// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Checks Worker document routing against the production build. */

import { checkDrafts } from './check-drafts';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import sharp from 'sharp';
import projects from '../../content/projects/projects.json';
import { productionMasters, masterEntry } from '../images/manifest';
import { readSiteData } from '../../src/shared/site-data';
import { imagePaths } from '../images/build-images';
import { join } from 'node:path';
import worker from '../../workers/dogitect';
import { ASSETS_ORIGIN } from '../../src/shared/images';
import { isBlogCard, isBlogFile } from '../../src/shared/blog';
import { readBlogSource } from '../content/blog-source';

const DIST = 'dist/dogitect/browser';
const ORIGIN = 'https://dogitect.com';
const shell = Bun.file(join(DIST, 'index.html'));
assert.ok(await shell.exists(), 'Run bun run build before the smoke test');

const masters = await productionMasters();
const originals = new Map(
  masters.map((entry) => ['/' + entry.key, entry.path])
);
const paths = new Map(
  masters.map((entry) => [entry.path, ASSETS_ORIGIN + '/' + entry.key])
);
const siteData = readSiteData(
  (await shell.text()).match(
    /<script type="application\/json" id="site-data">([^<]*)<\/script>/
  )?.[1] ?? ''
);
for (const entry of masters) {
  assert.deepEqual(
    masterEntry(entry.path, await Bun.file(join('public', entry.path)).bytes()),
    entry
  );
  const logicalUrl = ASSETS_ORIGIN + '/' + entry.path;
  assert.equal(siteData.sizes[logicalUrl]?.path, entry.key);
}
function masterPath(url: URL): string {
  const path = originals.get(url.pathname);
  assert.ok(path, 'Missing from immutable upload manifest: ' + url.pathname);
  return join('public', path);
}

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
  if (!/^\/blog\/?$/.test(path)) {
    assert.doesNotMatch(html, /"@type":\s*"ItemList"/);
  }
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
  assert.ok(image, path);
  const url = new URL(image);
  assert.ok([ORIGIN, ASSETS_ORIGIN].includes(url.origin), path);
  const { width, height } = (
    await sharp(
      url.origin === ORIGIN ? join(DIST, url.pathname) : masterPath(url)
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
assert.doesNotMatch(
  home,
  /(?:href|src)="(?:https:\/\/dogitect\.com)?\/insights(?:\/|[?#"])|localPdfs/i
);
assert.ok(home.includes('"' + paths.get('images/logo.avif') + '"'));
const sitemap = await Bun.file(join(DIST, 'sitemap.xml')).text();
const sitemapPaths = Array.from(
  sitemap.matchAll(/<loc>([^<]+)<\/loc>/g),
  (match) => new URL(match[1]).pathname
);
for (const root of ['/insights', '/privacy', '/bot', '/solutions']) {
  assert.ok(
    !sitemapPaths.some((path) => path === root || path.startsWith(root + '/')),
    root
  );
}
const blog = await readBlogSource();
const publishedSlugs = new Set(blog.map((post) => post.slug));
let absent = 'missing-post';
for (let i = 1; publishedSlugs.has(absent); i++) {
  absent = 'missing-post-' + i;
}
assert.doesNotMatch(sitemap, /<loc>https:\/\/dogitect\.com\/projects\//);
for (const [path, name] of [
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
for (const path of ['/bot', '/bot/']) {
  const bot = await document(path, 200);
  assert.ok(bot.includes('<title>DOGITECTBot | DOGITECT</title>'));
  assert.ok(bot.includes(`rel="canonical" href="${ORIGIN}/bot"`));
  assert.match(bot, /name="robots" content="noindex, nofollow"/);
  assert.match(bot, /name="color-scheme" content="dark"/);
  assert.match(bot, /name="theme-color" content="#000000"/);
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
  '/blog/' + absent,
  '/blog/' + absent + '/',
]) {
  const removed = await document(path, 404);
  assert.ok(removed.includes('content="noindex, nofollow"'), path);
}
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
assert.deepEqual(
  navigation.hasPart.map(({ name, url }: { name: string; url: string }) => [
    name,
    url,
  ]),
  [
    ['Projects', ORIGIN + '/projects'],
    ['Blog', ORIGIN + '/blog'],
    ['About', ORIGIN + '/about'],
    ['Contact', ORIGIN + '/contact'],
  ]
);
const jobTitle = 'AI & Cloud Solutions Architect';
assert.equal(
  schemas.find((schema) => schema['@type'] === 'Person')?.jobTitle,
  jobTitle
);
assert.equal(
  schemas.find((schema) => schema['@type'] === 'WebSite')?.author.jobTitle,
  jobTitle
);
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
    assert.ok(await Bun.file(masterPath(url)).exists(), path);
  }
}
assert.ok(responsiveHero.includes(paths.get('images/bg.avif') + ' '));

assert.deepEqual(Array.from(new Bun.Glob('**/*.pdf').scanSync(DIST)), []);
assert.deepEqual(
  Array.from(new Bun.Glob('content/solutions/**').scanSync(DIST)),
  []
);
assert.ok(!JSON.stringify(navigation).includes('/solutions'));
for (const prefix of ['/insights', '/solutions']) {
  for (const suffix of [
    '',
    '/hello-world',
    '/ai-work-agent',
    '/ai-customer-service',
    '/google-cloud-compute-platform',
    '/not-a-real-post',
  ]) {
    for (const end of ['', '/?ref=test']) {
      const retired = await document(prefix + suffix + end, 404);
      assert.match(retired, /name="robots" content="noindex, nofollow"/);
    }
  }
}
for (const pattern of [
  'content/insights/**',
  'images-responsive/insights/**',
  'images-responsive/solutions/**',
]) {
  assert.deepEqual(Array.from(new Bun.Glob(pattern).scanSync(DIST)), []);
}
const uploads = imagePaths(blog);
assert.deepEqual(
  masters.map((entry) => entry.path),
  uploads
);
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
    html.includes('property="og:image" content="' + paths.get(post.cover) + '"')
  );
  assert.ok(
    html.includes(
      'name="twitter:image" content="' + paths.get(post.cover) + '"'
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
  assert.equal(metadata.image, paths.get(post.cover));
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
for (const { slug } of blog) {
  const html = await document('/blog/' + slug + '/', 200);
  assert.ok(
    html.includes('rel="canonical" href="' + ORIGIN + '/blog/' + slug + '"')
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
  for (const prefix of ['content/blog/', 'images-responsive/blog/']) {
    const dir = prefix + post.slug + '/';
    assert.ok(!home.includes(dir));
    assert.deepEqual(Array.from(new Bun.Glob(dir + '**').scanSync(DIST)), []);
  }
  assert.ok(
    !uploads.some((path) => path.startsWith('images/blog/' + post.slug + '/'))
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
await checkDrafts();
console.log('Production Worker smoke checks passed.');
