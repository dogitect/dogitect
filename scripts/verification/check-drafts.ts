// Copyright 2026 Leon Xia. MIT License.

import assert from 'node:assert/strict';
import { copyFile, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import workspace from '../../angular.json';
import { isBlogCard, isBlogFile } from '../../src/shared/blog';
import { SITE_ORIGIN } from '../../src/shared/seo';
import { parseBlogMarkdown, type BlogDocument } from '../content/blog-document';
import { buildContent } from '../content/build-content';
import { imagePaths } from '../images/build-images';
import { digest, masterEntry } from '../images/manifest';

const DRAFT = 'unpublished-fixture';
const PUBLISHED = 'cloud-insights';

async function fixture(slug: string, draft: boolean): Promise<BlogDocument> {
  const markdown = [
    '---',
    'slug: ' + slug,
    'draft: ' + draft,
    'date: ' + (draft ? '2026-01-02' : '2026-01-01'),
    'title: ' + slug,
    'description: Check publication of ' + slug,
    'summary: Summary of ' + slug,
    'categories:',
    '  - Testing',
    'cover: images/blog/' + slug + '/cover.avif',
    '---',
    '# ' + slug,
    '',
    '## Section of ' + slug,
    '',
    '![Figure](images/blog/' + slug + '/figure.avif)',
    '',
    '```mermaid ' + slug,
    'flowchart LR',
    'A[' + slug + '] --> B[Finish]',
    '```',
  ].join('\n');
  const post = await parseBlogMarkdown(slug + '.md', markdown);
  assert.equal(post.draft, draft);
  assert.equal(post.diagrams.size, 1);
  assert.deepEqual(post.imagePaths, [
    'images/blog/' + slug + '/cover.avif',
    'images/blog/' + slug + '/figure.avif',
  ]);
  return post;
}

async function snapshot(directory: string): Promise<Map<string, string>> {
  const files = new Map<string, string>();
  for (const path of new Bun.Glob('**/*').scanSync(directory)) {
    files.set(path, digest(await readFile(join(directory, path))));
  }
  return files;
}

async function checkOutput(
  directory: string,
  expected: readonly BlogDocument[]
): Promise<Map<string, string>> {
  const files = await snapshot(directory);
  const site = join(directory, 'site');
  const blog = join(site, 'content/blog');
  const cards: unknown = await Bun.file(join(blog, 'index.json')).json();
  assert.ok(Array.isArray(cards) && cards.every(isBlogCard));
  assert.deepEqual(
    cards.map(({ slug, draft }) => [slug, draft]),
    expected.map(({ slug, draft }) => [slug, draft])
  );
  const sitemap = await readFile(join(site, 'sitemap.xml'), 'utf8');
  assert.ok(
    sitemap.includes('<loc>' + SITE_ORIGIN + '/blog/' + PUBLISHED + '</loc>')
  );
  assert.ok(!sitemap.includes(DRAFT));

  const html = await readFile(join(directory, 'index.html'), 'utf8');
  for (const post of expected) {
    const article: unknown = await Bun.file(
      join(blog, post.slug + '.json')
    ).json();
    assert.ok(isBlogFile(article, post.slug));
    assert.equal(article.draft, post.draft);
    assert.equal(article.summary, post.summary);
    assert.deepEqual(article.headings, post.headings);
    assert.deepEqual(article.blocks, post.blocks);
    for (const [index, svg] of post.diagrams) {
      assert.match(svg, /<svg\b/);
      assert.equal(
        await readFile(
          join(blog, post.slug, 'diagram-' + index + '.svg'),
          'utf8'
        ),
        svg
      );
    }
    for (const path of post.imagePaths) {
      assert.ok(files.has('masters/' + path), path);
      assert.ok(html.includes(path), path);
    }
    const variants = 'images-responsive/blog/' + post.slug + '/cover/';
    assert.ok(html.includes(variants), variants);
    assert.ok(
      [...files.keys()].some(
        (path) => path.startsWith('site/' + variants) && path.endsWith('.avif')
      ),
      variants
    );
  }
  return files;
}

/** Exercise both modes even when the authored catalogue contains no drafts. */
export async function checkDrafts(): Promise<void> {
  const { build, serve } = workspace.projects.dogitect.architect;
  assert.equal(serve.defaultConfiguration, 'preview');
  assert.equal(
    serve.configurations.preview.buildTarget,
    'dogitect:build:preview'
  );
  for (const mode of ['preview', 'development', 'production'] as const) {
    const config = build.configurations[mode];
    const root = '.angular/generated/' + mode;
    assert.equal(config.index.input, root + '/index.html');
    assert.deepEqual(
      config.assets.map((asset) => asset.input),
      [
        'public',
        root + '/site',
        ...(mode === 'production' ? [] : [root + '/masters']),
      ]
    );
    assert.ok(config.assets[0].ignore?.includes('images/**'));
    assert.equal(
      config.outputPath,
      mode === 'production' ? 'dist/dogitect' : 'dist/' + mode
    );
  }
  const published = await fixture(PUBLISHED, false);
  const draft = await fixture(DRAFT, true);
  const source = [published, draft];
  await mkdir('.angular/generated', { recursive: true });
  const root = await mkdtemp('.angular/generated/check-drafts-');
  try {
    const publicDir = join(root, 'public');
    const preview = join(root, 'preview');
    const production = join(root, 'production');
    for (const path of imagePaths(source)) {
      // Only the covers need to be wide enough to generate responsive variants.
      const master = path.endsWith('/cover.avif')
        ? 'social-preview.avif'
        : 'logo.avif';
      const target = join(publicDir, path);
      await mkdir(dirname(target), { recursive: true });
      await copyFile(join('public/images', master), target);
    }

    await buildContent(preview, 'preview', source, publicDir);
    const before = await checkOutput(preview, [draft, published]);
    assert.ok(!before.has('masters.json'));
    assert.doesNotMatch(
      await readFile(join(preview, 'index.html'), 'utf8'),
      /rel="preload" as="image"/
    );

    await buildContent(production, 'production', source, publicDir);
    const files = await checkOutput(production, [published]);
    for (const path of files.keys()) {
      assert.ok(!path.includes(DRAFT), path);
      if (/\.(html|json|xml|svg)$/.test(path)) {
        const text = await readFile(join(production, path), 'utf8');
        assert.ok(!text.includes(DRAFT), path);
      }
    }
    const uploads: unknown = await Bun.file(
      join(production, 'masters.json')
    ).json();
    const expected = await Promise.all(
      imagePaths([published]).map(async (path) =>
        masterEntry(path, await readFile(join(publicDir, path)))
      )
    );
    assert.deepEqual(uploads, expected);
    assert.deepEqual(await snapshot(preview), before);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
