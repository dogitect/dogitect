#!/usr/bin/env bun
// Copyright 2026 Leon Xia. MIT License.

import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { readBlogSource } from './blog-source';
import type { BlogDocument } from './blog-document';
import type { BlogCard } from '../src/shared/blog';
import { readInsightSource } from './insights-source';
import { buildImages } from './build-images';
import {
  SITE_ORIGIN,
  STATIC_PAGES,
  NAVIGATION_PAGES,
  insightSocialUrl,
  staticMeta,
} from '../src/shared/seo';
import { jsonScript, applyDocumentMeta } from '../src/shared/document-meta';
import { stampIndexHtml } from '../src/shared/images';
import type { InsightDocument } from './insight-document';
import { buildInsightPdfs } from './insight-pdf';
import type { SiteData } from '../src/shared/site-data';

const OUTPUT = '.angular/site';

async function build(): Promise<void> {
  const includeDrafts = process.argv.includes('--drafts');
  const local = includeDrafts || process.argv.includes('--local');
  const [source, posts] = await Promise.all([
    readInsightSource(includeDrafts),
    readBlogSource(includeDrafts),
  ]);
  if (source.errors.length || !source.insights) {
    throw new Error(source.errors.join('\n') || 'Missing insight list');
  }
  await rm(OUTPUT, { recursive: true, force: true });
  if (!local) {
    await rm('.angular/insight-pdfs', { recursive: true, force: true });
  }
  const pdfs = await buildInsightPdfs(
    source.articles,
    local ? join(OUTPUT, 'solutions') : '.angular/insight-pdfs'
  );
  if (!local) {
    await writeFile(
      '.angular/insight-pdfs/reports.json',
      JSON.stringify(Object.fromEntries(pdfs), null, 2) + '\n'
    );
  }
  const images = await buildImages(source.cases, posts);
  const data: SiteData = {
    ...images,
    ...(local && { localPdfs: [...pdfs.keys()] }),
    insights: source.cases.map(
      ({ subtitle: _subtitle, imagePath: _imagePath, ...summary }) => summary
    ),
  };
  await writeJson('insights/index.json', source.cases);
  for (const { article, diagrams, mobileDiagrams } of source.articles) {
    const path = join('content/insights', article.slug);
    const directory = join(OUTPUT, path);
    await mkdir(directory, { recursive: true });
    const licence = join(path, 'exhibits', 'Inter-LICENSE.txt');
    if (await Bun.file(licence).exists()) {
      await copyFile(licence, join(directory, 'Inter-LICENSE.txt'));
    }
    if (article.social) {
      await copyFile(join(path, 'social.jpg'), join(directory, 'social.jpg'));
      images.sizes[insightSocialUrl(article.slug)] = {
        width: 1200,
        height: 630,
      };
    }
    await writeDiagrams('insights/' + article.slug, diagrams);
    for (const [index, svg] of mobileDiagrams) {
      await writeFile(join(directory, `diagram-${index}-mobile.svg`), svg);
    }
    await writeJson(`insights/${article.slug}/article.json`, {
      ...article,
      pdfSha256: pdfs.get(article.slug)?.pdfSha256,
    });
  }
  await writeJson('blog/index.json', posts.map(toCard));
  for (const post of posts) {
    await writeDiagrams('blog/' + post.slug, post.diagrams);
    await writeJson(`blog/${post.slug}.json`, {
      ...toCard(post),
      blocks: post.blocks,
    });
  }
  await writeSitemap(source.articles, posts);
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
    `Insights: ${source.cases.length}, blog posts: ${posts.length}, responsive image sets: ${Object.keys(data.images).length}.`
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

async function writeSitemap(
  insights: readonly InsightDocument[],
  posts: readonly BlogDocument[]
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
  if (
    !xml.includes('<!-- insights:cases -->') ||
    !xml.includes('<!-- blog:posts -->')
  ) {
    throw new Error('Missing dynamic URL section in src/sitemap.xml');
  }
  const sitemap = xml
    .replace(/[ \t]*<!-- insights:cases -->/, () => insightEntries.join('\n'))
    .replace(/[ \t]*<!-- blog:posts -->/, () => blogEntries.join('\n'));
  await writeFile(join(OUTPUT, 'sitemap.xml'), sitemap);
}

await build();
