#!/usr/bin/env bun
// Copyright 2026 Leon Xia. MIT License.

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { readBlogSource } from './blog-source';
import type { BlogDocument } from './blog-document';
import type { BlogCard } from '../../src/shared/blog';
import { buildImages } from '../images/build-images';
import {
  SITE_ORIGIN,
  STATIC_PAGES,
  NAVIGATION_PAGES,
  staticMeta,
} from '../../src/shared/seo';
import {
  jsonScript,
  applyDocumentMeta,
} from '../../src/shared/seo/document-meta';
import { stampIndexHtml } from '../../src/shared/images';
import type { SiteData } from '../../src/shared/site-data';

const OUTPUT = '.angular/site';

async function build(): Promise<void> {
  const includeDrafts = process.argv.includes('--drafts');
  const local = includeDrafts || process.argv.includes('--local');
  const posts = await readBlogSource(includeDrafts);
  await rm(OUTPUT, { recursive: true, force: true });
  const data: SiteData = await buildImages(posts);
  await writeJson('blog/index.json', posts.map(toCard));
  for (const post of posts) {
    await writeDiagrams('blog/' + post.slug, post.diagrams);
    await writeJson(`blog/${post.slug}.json`, {
      ...toCard(post),
      blocks: post.blocks,
    });
  }
  await writeSitemap(posts);
  const template = await readFile('src/index.html', 'utf8');
  for (const marker of [
    'page-schemas',
    'site-data',
    'hero-preload',
    'hero-lcp',
  ]) {
    if (!template.includes(`<!-- ${marker} -->`)) {
      throw new Error(`Missing ${marker} marker in src/index.html`);
    }
  }
  const home = staticMeta('home');
  const schemas = {
    'navigation-jsonld': {
      '@context': 'https://schema.org',
      '@type': 'SiteNavigationElement',
      name: 'Main Navigation',
      hasPart: NAVIGATION_PAGES.map(({ title, description, path }) => ({
        '@type': 'SiteNavigationElement',
        name: title,
        description,
        url: SITE_ORIGIN + path,
      })),
    },
  };
  const html = template
    .replace('<!-- page-schemas -->', () =>
      Object.entries(schemas)
        .map(([id, schema]) => jsonScript(id, schema))
        .join('\n')
    )
    .replace('<!-- site-data -->', () =>
      jsonScript('site-data', data, 'application/json')
    );
  const index = applyDocumentMeta(html, home, data.sizes);
  await writeFile(
    '.angular/index.html',
    local ? index : stampIndexHtml(index, data.images)
  );
  console.log(
    `Blog posts: ${posts.length}, responsive image sets: ${Object.keys(data.images).length}.`
  );
}

async function writeContent(path: string, text: string): Promise<void> {
  const file = join(OUTPUT, 'content', path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, text);
}

async function writeJson(path: string, value: unknown): Promise<void> {
  await writeContent(path, JSON.stringify(value) + '\n');
}

async function writeDiagrams(
  folder: string,
  diagrams: ReadonlyMap<number, string>
): Promise<void> {
  for (const [index, svg] of diagrams) {
    await writeContent(join(folder, 'diagram-' + index + '.svg'), svg);
  }
}

function toCard(post: BlogDocument): BlogCard {
  const { slug, title, description, date, categories, draft, cover } = post;
  return { slug, title, description, date, categories, draft, cover };
}

async function writeSitemap(posts: readonly BlogDocument[]): Promise<void> {
  const blogEntries = posts
    .filter((post) => !post.draft)
    .map(
      ({ slug, date }) => `  <url>
    <loc>${SITE_ORIGIN}${STATIC_PAGES.blog.path}/${slug}</loc>
    <lastmod>${date}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`
    );
  const xml = await readFile('src/sitemap.xml', 'utf8');
  if (!xml.includes('<!-- blog:posts -->')) {
    throw new Error('Missing dynamic URL section in src/sitemap.xml');
  }
  const sitemap = xml.replace(/[ \t]*<!-- blog:posts -->/, () =>
    blogEntries.join('\n')
  );
  await writeFile(join(OUTPUT, 'sitemap.xml'), sitemap);
}

await build();
