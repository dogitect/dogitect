// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Checks Worker document routing against the production build. */

import { checkDrafts } from './check-drafts';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import sharp from 'sharp';
import { PROJECTS } from '../../src/shared/project-details';
import { EXCERPTS } from '../../src/shared/excerpts';
import { escapeHtml } from '../../src/shared/seo/document-meta';
import { INSIGHTS } from '../../src/shared/insights';
import projects from '../../content/projects/projects.json';
import { productionMasters, masterEntry } from '../images/manifest';
import { readSiteData } from '../../src/shared/site-data';
import { imagePaths } from '../images/build-images';
import { join } from 'node:path';
import worker from '../../workers/dogitect';
import thumbnails from '../../workers/opening-inline.json';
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
  assert.match(policy, /style-src 'self' 'nonce-[^']+';/);
  assert.ok(policy.includes("font-src 'self';"));
  assert.ok(policy.includes("worker-src 'self';"));
  assert.doesNotMatch(policy, /fonts\.(googleapis|gstatic)\.com/);
  assert.ok(policy.includes("frame-src 'none'"));
  const html = await response.text();
  if (new URL(path, ORIGIN).pathname === '/') {
    const nonce = policy.match(/style-src 'self' 'nonce-([^']+)'/)?.[1];
    assert.ok(
      nonce && html.includes('<style nonce="' + nonce + '" id="cabin-opening">')
    );
    assert.match(policy, /img-src 'self' data: /);
    assert.equal(html.match(/data:image\/webp;base64,/g)?.length, 2);
    assert.ok(
      html.indexOf('name="viewport"') < html.indexOf('rel="preload" as="image"')
    );
    assert.match(html, /id="hero-lcp" data-instant="\d+"/);
    assert.ok(html.indexOf('id="hero-lcp"') < html.indexOf('rel="stylesheet"'));
  } else {
    assert.doesNotMatch(policy, /data:/);
    assert.doesNotMatch(
      html,
      /id="(?:hero-lcp|cabin-opening)"|\/opening\/|data:image\/webp/
    );
  }
  assert.match(html, /name="color-scheme" content="dark"/);
  assert.match(html, /name="theme-color" content="#0c1012"/i);
  assert.match(html, /<noscript id="directory"><main [^>]*background:#0c1012/);
  assert.equal(
    html.match(/"@type":\s*"BreadcrumbList"/g)?.length ?? 0,
    new URL(path, ORIGIN).pathname === '/' || status === 404 ? 0 : 1,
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
for (const query of ['?utm_source=example', '?season=spring&time=night']) {
  const selection = await document('/' + query, 200);
  assert.ok(selection.includes('rel="canonical" href="' + ORIGIN + '/"'));
  assert.deepEqual(
    selection.match(/<link rel="preload" as="image"[^>]+>/g),
    home.match(/<link rel="preload" as="image"[^>]+>/g)
  );
  assert.ok(selection.includes('property="og:url" content="' + ORIGIN + '/"'));
}
assert.ok(home.includes('property="og:site_name" content="DOGITECT"'));
assert.ok(
  home.includes(
    'property="og:image" content="' +
      paths.get('images/social-preview.avif') +
      '"'
  )
);
assert.doesNotMatch(home, /roboto|fonts\.googleapis\.com/i);
assert.match(
  home,
  /<link[^>]*rel="preload"[^>]*href="\/inter\.woff2"[^>]*as="font"/
);
for (const file of ['inter.woff2', 'mono.woff2']) {
  const font = await Bun.file(join(DIST, file)).bytes();
  assert.equal(new TextDecoder().decode(font.slice(0, 4)), 'wOF2');
}
for (const file of [
  'inter-license.txt',
  'ibm-plex-mono-LICENSE.txt',
  'stars/hyg-v41-v6.json',
  'stars/ATTRIBUTION.txt',
]) {
  assert.ok(await Bun.file(join(DIST, file)).exists(), file);
}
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
assert.match(home, /href="\/insights"/);
assert.match(home, /<noscript id="directory">/);
assert.ok(home.includes('"' + paths.get('images/logo.avif') + '"'));
const sitemap = await Bun.file(join(DIST, 'sitemap.xml')).text();
const sitemapPaths = Array.from(
  sitemap.matchAll(/<loc>([^<]+)<\/loc>/g),
  (match) => new URL(match[1]).pathname
);
for (const root of ['/privacy', '/bot', '/solutions']) {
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
for (const item of [...PROJECTS, ...INSIGHTS]) {
  const project = 'name' in item;
  const path = (project ? '/projects/' : '/insights/') + item.slug;
  assert.ok(sitemapPaths.includes(path));
  const html = await document(path, 200);
  assert.ok(html.includes('rel="canonical" href="' + ORIGIN + path + '"'));
  assert.ok(
    html.includes(
      '<title>' +
        escapeHtml(project ? item.name : item.title) +
        ' | DOGITECT</title>'
    )
  );
  assert.doesNotMatch(html, /rel="preload" as="image"/);
  if (project) {
    assert.ok(home.includes('href="' + path + '"'));
    const artwork = paths.get(item.artwork);
    assert.ok(artwork);
    assert.ok(html.includes('src="' + artwork + '"'));
    assert.ok(html.includes('href="/projects">Back to projects'));
    const website =
      item.slug === 'etra'
        ? undefined
        : projects.find((entry) => entry.title === item.name)?.url;
    if (website) {
      assert.ok(html.includes('href="' + website + '"'));
    } else {
      assert.equal(item.slug, 'etra');
      assert.ok(html.includes('href="/contact">Contact Leon</a>'));
      assert.doesNotMatch(html, /https:\/\/etra\./);
    }
    assert.ok(html.includes('property="og:image" content="' + artwork + '"'));
  } else {
    assert.ok(html.includes('href="' + path + '.pdf"'));
    const excerpt = EXCERPTS[item.slug];
    assert.ok(html.includes('href="' + path + '.pdf" download'));
    const linked = await document(path + '?ref=reader&part=2', 200);
    const ids = [
      'introduction',
      'executive-summary',
      ...(excerpt.note ? ['source-note'] : []),
    ];
    for (const id of ids) {
      assert.ok(linked.includes(`href="${path}?ref=reader&amp;part=2#${id}"`));
      assert.equal(linked.split(`id="${id}"`).length, 2);
    }
    assert.equal(linked.includes('id="source-note"'), !!excerpt.note);
    assert.equal(linked.match(/<h1\b/g)?.length, 1);

    for (const text of [
      ...excerpt.introduction,
      ...excerpt.summary,
      excerpt.note,
    ]) {
      if (text) {
        assert.ok(html.includes(escapeHtml(text)), path);
      }
    }
    const pdf = await worker.fetch(new Request(ORIGIN + path + '.pdf'), {
      ASSETS: assets,
    });
    assert.equal(pdf.status, 200);
    assert.equal(pdf.headers.get('content-type'), 'application/pdf');
    const pdfBytes = await pdf.bytes();
    const documentBytes = Buffer.from(pdfBytes).toString('latin1');
    assert.ok(documentBytes.startsWith('%PDF-'));
    // These three editions use uncompressed page dictionaries.
    assert.equal(documentBytes.match(/\/Type\s*\/Page\b/g)?.length, item.pages);
    assert.deepEqual(
      pdfBytes,
      await Bun.file(join('public', path + '.pdf')).bytes()
    );
    assert.ok(
      html.includes(
        'property="article:published_time" content="' + item.date + '"'
      )
    );
  }
}
for (const [path, name] of [
  ['/projects', 'Projects'],
  ['/blog', 'Blog'],
  ['/about', 'About'],
  ['/insights', 'Insights'],
  ['/services', 'Services'],
  ['/contact', 'Contact'],
]) {
  const html = await document(path, 200);
  assert.ok(html.includes(`<title>${name} | DOGITECT</title>`));
  assert.ok(html.includes(`rel="canonical" href="${ORIGIN}${path}"`));
  assert.ok(sitemap.includes(`<loc>${ORIGIN}${path}</loc>`));
}
const about = await document('/about/', 200);
assert.ok(!about.includes('href="/services"'));
const contact = await document('/contact', 200);
assert.ok(!contact.includes('href="https://github.com/dogitect"'));
const insightIndex = await document('/insights', 200);
for (const report of INSIGHTS) {
  assert.ok(insightIndex.includes(escapeHtml(report.summary)));
}
assert.ok(!about.includes('routerLink'));
const privacy = await document('/privacy', 200);
assert.ok(privacy.includes('mailto:leonxia@dogitect.com'));
assert.ok(privacy.includes('<title>Privacy | DOGITECT</title>'));
assert.ok(privacy.includes('rel="canonical" href="' + ORIGIN + '/privacy"'));
assert.match(privacy, /name="robots" content="noindex, nofollow"/);
for (const path of ['/bot', '/bot/']) {
  const bot = await document(path, 200);
  assert.ok(bot.includes('<title>DOGITECTBot | DOGITECT</title>'));
  assert.ok(bot.includes(`rel="canonical" href="${ORIGIN}/bot"`));
  assert.match(bot, /name="robots" content="noindex, nofollow"/);
  assert.doesNotMatch(bot, /id="hero-lcp"/);
  assert.ok(bot.includes('DOGITECTBot/1.0'));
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
    ['Overview', ORIGIN + '/'],
    ['Projects', ORIGIN + '/projects'],
    ['Insights', ORIGIN + '/insights'],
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
assert.equal(home.match(/rel="preload" as="image"/g)?.length, 2);
assert.doesNotMatch(home, /href="\/(masters|porch|seasons)\//);
assert.equal(home.match(/href="\/opening\/[\w-]+\.webp"/g)?.length, 2);
assert.match(
  home,
  /<source media="\(max-aspect-ratio: 111\/100\)" srcset="\/opening\/[\w-]+-portrait\.webp"/
);
const frames = Array.from(new Bun.Glob('opening/*.webp').scanSync(DIST)).sort();
assert.equal(frames.length, 80);
assert.deepEqual(
  frames.map((path) => '/' + path),
  Object.keys(thumbnails).sort()
);
for (const [path, encoded] of Object.entries(thumbnails)) {
  assert.match(
    path,
    /^\/opening\/(spring|summer|autumn|winter)-(night|first|last|dawn|dusk|early|late|am|pm|noon)(-portrait)?\.webp$/
  );
  const wide = !path.endsWith('-portrait.webp');
  const image = await sharp(join(DIST, path)).metadata();
  assert.equal(image.format, 'webp');
  assert.deepEqual(
    [image.width, image.height],
    wide ? [2304, 1296] : [1170, 2080],
    path
  );
  assert.match(encoded, /^[a-zA-Z0-9+/]+=*$/);
  const tiny = await sharp(Buffer.from(encoded, 'base64')).metadata();
  assert.equal(tiny.format, 'webp');
  assert.equal(tiny.width > tiny.height, wide);
}
assert.doesNotMatch(thanks, /rel="preload" as="image"/);
for (const name of ['winter', 'spring', 'summer', 'autumn', 'timber', 'lock']) {
  for (const variant of ['', '-portrait']) {
    const path = join(DIST, 'masters', name + variant + '.webp');
    const metadata = await sharp(path).metadata();
    assert.equal(metadata.format, 'webp');
    if (name === 'timber' || name === 'lock') {
      continue;
    }
    assert.deepEqual(
      [metadata.width, metadata.height],
      variant ? [3456, 6144] : [7680, 4320]
    );
    const extension = name === 'summer' && !variant ? '.avif' : '.webp';
    const still = await sharp(
      join(DIST, 'seasons', name + variant + extension)
    ).metadata();
    assert.equal(still.width > still.height, !variant);
  }
}
for (const layer of ['boards', 'room', 'lanterns']) {
  const data = await sharp(join(DIST, 'porch', layer + '.webp')).metadata();
  assert.equal(data.format, 'webp');
  if (layer === 'lanterns') {
    assert.ok(data.hasAlpha);
  }
}
const catalogue = await document('/projects', 200);
for (const project of projects) {
  assert.ok(catalogue.includes('href="' + project.url + '"'));
}
assert.deepEqual(
  Array.from(new Bun.Glob('**/*.pdf').scanSync(DIST)).sort(),
  INSIGHTS.map((item) => 'insights/' + item.slug + '.pdf').sort()
);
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
    if (
      prefix === '/insights' &&
      (suffix === '' || suffix === '/ai-customer-service')
    ) {
      continue;
    }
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
const blogIndex = await document('/blog/', 200);
for (const post of blog) {
  assert.ok(blogIndex.includes(escapeHtml(post.summary)));
}
const blogList = schemaBlocks(blogIndex)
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
  const fallback =
    html.match(/<noscript id="directory">([\s\S]*?)<\/noscript>/)?.[1] ?? '';
  assert.equal(fallback.match(/<h1\b/g)?.length, 1, path);
  for (const block of article.blocks) {
    if (block.type === 'html') {
      const prose = block.html.replace(
        /href="(#user-content-(?:section|fn(?:ref)?)-)/g,
        'href="' + path + '$1'
      );
      assert.ok(fallback.includes(prose), path);
    }
  }
  assert.deepEqual(article.blocks, post.blocks);
  assert.deepEqual(article.headings, post.headings);
  assert.equal(article.summary, post.summary);
  assert.equal(
    fallback.includes('aria-label="On this page"'),
    article.headings.length > 0
  );
  for (const heading of article.headings) {
    assert.ok(fallback.includes(`href="${path}#${heading.id}"`));
    assert.equal(fallback.split(`id="${heading.id}"`).length, 2);
  }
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
  const missing = await document('/blog/' + post.slug, 404);
  assert.ok(!missing.includes(escapeHtml(post.title)));
  assert.ok(!missing.includes(escapeHtml(post.description)));
  assert.ok(!missing.includes(escapeHtml(post.summary)));
  assert.ok(!blogIndex.includes(escapeHtml(post.summary)));
  assert.match(missing, /name="robots" content="noindex, nofollow"/);
  for (const path of new Bun.Glob('**/*.{html,js,json,xml,svg}').scanSync(
    DIST
  )) {
    const text = await Bun.file(join(DIST, path)).text();
    assert.ok(!text.includes(post.slug), path + ' must not reference a draft');
    assert.ok(!text.includes(post.summary), path + ' contains a draft summary');
  }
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
