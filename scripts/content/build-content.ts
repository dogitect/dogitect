#!/usr/bin/env bun
// Copyright 2026 Leon Xia. MIT License.

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { postsForBuild } from './blog-document';
import type { BlogDocument } from './blog-document';
import { PROJECTS } from '../../src/shared/project-details';
import { INSIGHTS } from '../../src/shared/insights';
import {
  fallbackDocument,
  STATIC_TEMPLATES,
} from '../../src/shared/seo/fallback';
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
import { publishedImageUrl, ASSETS_ORIGIN } from '../../src/shared/images';
import type { SiteData } from '../../src/shared/site-data';

export type BuildMode = 'preview' | 'development' | 'production';

export async function buildContent(
  directory: string,
  mode: BuildMode,
  source: readonly BlogDocument[],
  publicDir = 'public'
): Promise<void> {
  const local = mode !== 'production';
  const posts = postsForBuild(source, mode === 'preview');
  const output = join(directory, 'site');
  await rm(directory, { recursive: true, force: true });
  const { images, sizes, masters } = await buildImages(
    posts,
    directory,
    !local,
    publicDir
  );
  const data: SiteData = { images, sizes };
  if (!local) {
    await writeFile(join(directory, 'masters.json'), JSON.stringify(masters));
  }
  await writeJson(output, 'blog/index.json', posts.map(toCard));
  for (const post of posts) {
    await writeDiagrams(output, 'blog/' + post.slug, post.diagrams);
    await writeJson(output, `blog/${post.slug}.json`, {
      ...toCard(post),
      headings: post.headings,
      blocks: post.blocks,
    });
  }
  // Reuse the authored static pages without shipping their content in every
  // document. Only the Worker requests these fragments, by a known page key.
  for (const [key, file] of Object.entries(STATIC_TEMPLATES)) {
    const template = await readFile(
      'src/app/features/' + file + '.html',
      'utf8'
    );
    const html = template
      .replace(/\brouterLink="/g, 'href="')
      .replace(/\sclass="[^"]*"/g, '');
    if (
      /\{\{|@(if|let|for|switch)\b|[[(]\w+[\])]=|<\/?(?:noscript|script)\b/i.test(
        html
      )
    ) {
      throw new Error('Expected a static reading template in ' + file);
    }
    await writeJson(output, 'pages/' + key + '.json', html);
  }
  await writeSitemap(output, posts);
  const template = await readFile('src/index.html', 'utf8');
  for (const marker of [
    'cabin-opening',
    'page-schemas',
    'site-data',
    'directory',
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
  const logo = ASSETS_ORIGIN + '/images/logo.avif';
  // Keep the first response independent of the Angular bundle. The Worker
  // strips this block on every route except the home page.
  const openingStyles = await Promise.all(
    ['framing', 'opening'].map((name) =>
      readFile('src/app/layout/hero-background/' + name + '.css', 'utf8')
    )
  );
  const html = template
    .replace(
      '<!-- cabin-opening -->',
      () => '<style id="cabin-opening">' + openingStyles.join('\n') + '</style>'
    )
    .replace(logo, publishedImageUrl(logo, sizes))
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
    join(directory, 'index.html'),
    index.replace('<!-- directory -->', () => fallbackDocument(home))
  );
  console.log(
    `Blog posts: ${posts.length}, responsive image sets: ${Object.keys(data.images).length}.`
  );
}

async function writeContent(
  output: string,
  path: string,
  text: string
): Promise<void> {
  const file = join(output, 'content', path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, text);
}

async function writeJson(
  output: string,
  path: string,
  value: unknown
): Promise<void> {
  await writeContent(output, path, JSON.stringify(value) + '\n');
}

async function writeDiagrams(
  output: string,
  folder: string,
  diagrams: ReadonlyMap<number, string>
): Promise<void> {
  for (const [index, svg] of diagrams) {
    await writeContent(output, join(folder, 'diagram-' + index + '.svg'), svg);
  }
}

function toCard(post: BlogDocument): BlogCard {
  const { slug, title, description, summary, date, categories, draft, cover } =
    post;
  return { slug, title, description, summary, date, categories, draft, cover };
}

async function writeSitemap(
  output: string,
  posts: readonly BlogDocument[]
): Promise<void> {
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
  const pages = [
    STATIC_PAGES.services.path,
    STATIC_PAGES.insights.path,
    ...INSIGHTS.map((item) => '/insights/' + item.slug),
    ...PROJECTS.map((item) => '/projects/' + item.slug),
  ].map((path) => `  <url><loc>${SITE_ORIGIN}${path}</loc></url>`);
  const sitemap = xml.replace(/[ \t]*<!-- blog:posts -->/, () =>
    [...pages, ...blogEntries].join('\n')
  );
  await writeFile(join(output, 'sitemap.xml'), sitemap);
}
