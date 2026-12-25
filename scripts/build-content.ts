#!/usr/bin/env bun
// Copyright 2026 Leon Xia. MIT License.

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readInsightSource } from './insights-source';
import { buildImages } from './build-images';
import {
  SITE_ORIGIN,
  STATIC_PAGES,
  NAVIGATION_PAGES,
  staticMeta,
} from '../src/shared/seo';
import { jsonScript, applyDocumentMeta } from '../src/shared/document-meta';
import { stampIndexHtml } from '../src/shared/images';
import type { InsightDocument } from './insight-document';
import type { SiteData } from '../src/shared/site-data';

const OUTPUT = '.angular/site';

async function build(): Promise<void> {
  const includeDrafts = process.argv.includes('--drafts');
  const source = await readInsightSource(includeDrafts);
  if (source.errors.length || !source.insights) {
    throw new Error(source.errors.join('\n') || 'Missing insight list');
  }
  await rm(OUTPUT, { recursive: true, force: true });
  await mkdir(join(OUTPUT, 'content/insights'), { recursive: true });
  const data: SiteData = {
    ...(await buildImages(source.cases)),
    insights: source.cases.map(
      ({ slug, title, description, updated, imageAlt, draft }) => ({
        slug,
        title,
        description,
        updated,
        imageAlt,
        draft,
      })
    ),
  };
  await writeJson('insights/index.json', source.cases);
  for (const { article, diagrams } of source.articles) {
    await mkdir(join(OUTPUT, 'content/insights', article.slug), {
      recursive: true,
    });
    for (const [index, svg] of diagrams) {
      await writeFile(
        join(
          OUTPUT,
          'content/insights',
          article.slug,
          'diagram-' + index + '.svg'
        ),
        svg
      );
    }
    await writeJson(`insights/${article.slug}/article.json`, article);
  }
  await writeSitemap(source.articles);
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
    `Insights: ${source.cases.length}, responsive image sets: ${Object.keys(data.images).length}.`
  );
}

async function writeJson(path: string, value: unknown): Promise<void> {
  await writeFile(join(OUTPUT, 'content', path), JSON.stringify(value) + '\n');
}

async function writeSitemap(
  insights: readonly InsightDocument[]
): Promise<void> {
  const insightEntries = insights
    .filter(({ article }) => !article.draft)
    .map(
      ({ article: { slug, updated } }) => `  <url>
    <loc>${SITE_ORIGIN}${STATIC_PAGES.insights.path}/${slug}</loc>
    <lastmod>${updated}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`
    );
  const xml = await readFile('src/sitemap.xml', 'utf8');
  if (!xml.includes('<!-- insights:cases -->')) {
    throw new Error('Missing dynamic URL section in src/sitemap.xml');
  }
  const sitemap = xml.replace(/[ \t]*<!-- insights:cases -->/, () =>
    insightEntries.join('\n')
  );
  await writeFile(join(OUTPUT, 'sitemap.xml'), sitemap);
}

await build();
