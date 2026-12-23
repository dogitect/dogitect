#!/usr/bin/env bun
// Copyright 2026 Leon Xia. MIT License.

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readSolutionSource } from './solutions-source';
import { readInsightsSource } from './insights-source';
import { postsForBuild, type InsightDocument } from './insight-document';
import { buildImages } from './build-images';
import type { InsightCard, InsightFile } from '../src/shared/content';
import {
  SITE_ORIGIN,
  STATIC_PAGES,
  NAVIGATION_PAGES,
  staticMeta,
} from '../src/shared/seo';
import { jsonScript, applyDocumentMeta } from '../src/shared/document-meta';
import { stampIndexHtml } from '../src/shared/images';
import type { SolutionDocument } from './solution-document';
import type { SiteData } from '../src/shared/site-data';

const OUTPUT = '.angular/site';

async function build(): Promise<void> {
  const includeDrafts = process.argv.includes('--drafts');
  const [source, documents] = await Promise.all([
    readSolutionSource(),
    readInsightsSource(),
  ]);
  if (source.errors.length || !source.solutions) {
    throw new Error(source.errors.join('\n') || 'Missing solution list');
  }
  const posts = postsForBuild(documents, includeDrafts);
  await rm(OUTPUT, { recursive: true, force: true });
  await mkdir(join(OUTPUT, 'content/solutions'), { recursive: true });
  await mkdir(join(OUTPUT, 'content/insights'), { recursive: true });
  const data: SiteData = {
    ...(await buildImages(source.cases, posts)),
    solutions: source.cases.map(
      ({ slug, title, description, updated, imageAlt }) => ({
        slug,
        title,
        description,
        updated,
        imageAlt,
      })
    ),
  };
  await writeJson('solutions/cases.json', source.cases);
  for (const { article, diagrams } of source.articles) {
    await mkdir(join(OUTPUT, 'content/solutions', article.slug), {
      recursive: true,
    });
    for (const [index, svg] of diagrams) {
      await writeFile(
        join(
          OUTPUT,
          'content/solutions',
          article.slug,
          'diagram-' + index + '.svg'
        ),
        svg
      );
    }
    await writeJson(`solutions/${article.slug}/article.json`, article);
  }
  await writeJson('insights/index.json', posts.map(toCard));
  for (const post of posts) {
    await writeJson(`insights/${post.slug}.json`, toPostFile(post));
  }
  await writeSitemap(posts, source.articles);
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
  const local = includeDrafts || process.argv.includes('--local');
  await writeFile(
    '.angular/index.html',
    local ? index : stampIndexHtml(index, data.images)
  );
  console.log(
    `Solutions: ${source.cases.length}, insights: ${posts.length}, responsive image sets: ${Object.keys(data.images).length}.`
  );
}

async function writeJson(path: string, value: unknown): Promise<void> {
  await writeFile(join(OUTPUT, 'content', path), JSON.stringify(value) + '\n');
}

function toPostFile(document: InsightDocument): InsightFile {
  return {
    ...toCard(document),
    blocks: document.blocks,
  };
}

function toCard(document: InsightDocument): InsightCard {
  return {
    slug: document.slug,
    title: document.title,
    description: document.description,
    date: document.date,
    categories: document.categories,
    draft: document.draft,
    cover: document.cover,
  };
}

async function writeSitemap(
  posts: readonly InsightDocument[],
  solutions: readonly SolutionDocument[]
): Promise<void> {
  const insightEntries = posts
    .filter((post) => !post.draft)
    .map(
      (post) => `  <url>
    <loc>${SITE_ORIGIN}${STATIC_PAGES.insights.path}/${post.slug}</loc>
    <lastmod>${post.date}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`
    );
  const solutionEntries = solutions.map(
    ({ article: { slug, updated } }) => `  <url>
    <loc>${SITE_ORIGIN}${STATIC_PAGES.solutions.path}/${slug}</loc>
    <lastmod>${updated}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`
  );
  const xml = await readFile('src/sitemap.xml', 'utf8');
  if (
    !xml.includes('<!-- insights:posts -->') ||
    !xml.includes('<!-- solutions:cases -->')
  ) {
    throw new Error('Missing dynamic URL section in src/sitemap.xml');
  }
  const sitemap = xml
    .replace(/[ \t]*<!-- insights:posts -->/, () => insightEntries.join('\n'))
    .replace(/[ \t]*<!-- solutions:cases -->/, () =>
      solutionEntries.join('\n')
    );
  await writeFile(join(OUTPUT, 'sitemap.xml'), sitemap);
}

await build();
