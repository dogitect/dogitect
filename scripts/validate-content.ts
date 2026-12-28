#!/usr/bin/env bun
// Copyright 2026 Leon Xia. MIT License.
// Checks authored content and the images it references.
// Usage: bun run validate-content

import { readdir, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import {
  insightStillPath,
  HERO_IMAGE_PATH,
  SOCIAL_PREVIEW_PATH,
  ABOUT_IMAGE_PATH,
} from '../src/shared/images';
import projects from '../content/projects/projects.json';
import { MAX_IMAGE_BYTES, SOURCE_EXTENSIONS, walkFiles } from './image-library';
import { DEFAULT_BLOG_COVER } from '../src/shared/blog';
import { readBlogSource } from './blog-source';
import { readInsightSource } from './insights-source';

const PUBLIC_DIR = 'public';
const IMAGES_DIR = join(PUBLIC_DIR, 'images');
const REQUIRED_IMAGES = [
  HERO_IMAGE_PATH,
  SOCIAL_PREVIEW_PATH,
  'images/logo.avif',
  DEFAULT_BLOG_COVER,
  ABOUT_IMAGE_PATH,
];
const IMAGE_EXTENSIONS = new Set(['.avif']);

const errors: string[] = [];

function error(msg: string): void {
  errors.push(msg);
  console.error(`  ✗ ${msg}`);
}

function ok(msg: string): void {
  console.log(`  ✓ ${msg}`);
}

async function dirExists(path: string): Promise<boolean> {
  try {
    const info = await stat(path);
    return info.isDirectory();
  } catch {
    return false;
  }
}

/** Resolves a public-relative path and rejects traversal. */
function resolvePublicPath(relativePath: string, label: string): string | null {
  if (
    relativePath.startsWith('/') ||
    relativePath.split('/').some((part) => part === '..' || part === '')
  ) {
    error(`${label}: image path escapes public/: ${relativePath}`);
    return null;
  }
  return join(PUBLIC_DIR, relativePath);
}

async function validateRequiredImages(): Promise<void> {
  console.log('\nValidating required images...');
  for (const imagePath of REQUIRED_IMAGES) {
    const before = errors.length;
    await validateReferencedImage(imagePath, 'required image');
    if (errors.length === before) {
      ok(imagePath);
    }
  }
}

async function validateReferencedImage(
  imagePath: string,
  label: string
): Promise<void> {
  if (!imagePath.endsWith('.avif')) {
    error(`${label}: image must be an AVIF: ${imagePath}`);
  }
  const file = resolvePublicPath(imagePath, label);
  if (!file) {
    return;
  }
  if (!(await Bun.file(file).exists())) {
    error(`${label}: image not found: ${imagePath}`);
  }
}

async function validateInsights(): Promise<readonly string[] | null> {
  console.log('\nValidating insights.json...');
  const source = await readInsightSource();
  for (const message of source.errors) {
    error(message);
  }
  if (!source.insights) {
    return null;
  }
  ok(`insights.json has ${source.insights.length} cases`);

  console.log('\nValidating insight articles...');
  for (const insight of source.insights) {
    const before = errors.length;
    const metadataFailed = source.errors.some(
      (message) =>
        message.startsWith(`${insight}:`) || message.startsWith(`${insight}/`)
    );
    await validateReferencedImage(insightStillPath(insight), insight);
    if (!metadataFailed && errors.length === before) {
      ok(`${insight}/article.md`);
    }
  }

  const directoryFailed = source.errors.some(
    (message) =>
      message === 'insights content directory not found' ||
      message.endsWith('not listed in insights.json') ||
      message.endsWith('no directory found')
  );
  if (!directoryFailed) {
    ok('Directory cross-check complete');
  }
  return source.insights;
}

async function validateProjects(): Promise<void> {
  if (projects.length !== 5) {
    error('projects.json must list five projects');
  }
  const titles = new Set<string>();
  const urls = new Set<string>();
  for (const project of projects) {
    const title = project.title.trim().toLowerCase();
    if (!title || !project.description.trim()) {
      error(`Missing project title or description for ${project.url}`);
    }
    if (titles.has(title)) {
      error(`Duplicate project title: ${project.title}`);
    }
    titles.add(title);
    if (!/^images\/projects\/[a-z0-9-]+\.avif$/.test(project.artwork)) {
      error(`Invalid project artwork for ${project.title}`);
    } else {
      await validateReferencedImage(project.artwork, project.title);
    }
    if (
      !/^https:\/\/[a-z0-9]+(?:-[a-z0-9]+)*\.dogitect\.com$/.test(project.url)
    ) {
      error(`Expected an HTTPS project subdomain for ${project.title}`);
    }
    if (urls.has(project.url)) {
      error(`Duplicate project URL: ${project.url}`);
    }
    urls.add(project.url);
  }
}

async function validateCaseLibraries(
  insights: readonly string[]
): Promise<void> {
  console.log('\nValidating case stills...');
  const before = errors.length;

  await expectExactFiles(
    join(IMAGES_DIR, 'solutions'),
    new Set(insights.map((insight) => `${insight}.avif`)),
    'case stills'
  );

  if (errors.length === before) {
    ok('Case stills match insights.json');
  }
}

async function expectExactFiles(
  dir: string,
  expected: Set<string>,
  label: string
): Promise<void> {
  if (!(await dirExists(dir))) {
    error(`${label}: directory not found: ${dir}`);
    return;
  }

  const entries = await readdir(dir, { withFileTypes: true });
  const actual = new Set<string>();
  for (const entry of entries) {
    if (entry.name.startsWith('.')) {
      continue;
    }
    if (entry.isDirectory()) {
      error(`${label}: unexpected directory ${entry.name}`);
      continue;
    }
    if (entry.isFile()) {
      actual.add(entry.name);
    }
  }

  for (const name of expected) {
    if (!actual.has(name)) {
      error(`${label}: missing ${name}`);
    }
  }
  for (const name of actual) {
    if (!expected.has(name)) {
      error(`${label}: unexpected file ${name}`);
    }
  }
}

async function validateImageLibrary(): Promise<void> {
  console.log('\nValidating image library...');
  const files = (await dirExists(IMAGES_DIR))
    ? await walkFiles(IMAGES_DIR)
    : [];
  for (const file of files) {
    const extension = extname(file).toLowerCase();
    if (SOURCE_EXTENSIONS.has(extension)) {
      error(`image library: ${file} must be an AVIF`);
      continue;
    }
    if (!IMAGE_EXTENSIONS.has(extension)) {
      continue;
    }
    const info = await stat(file);
    if (info.size > MAX_IMAGE_BYTES) {
      error(`image library: ${file} is ${info.size} bytes, over the 2MB limit`);
    }
  }
  ok('Image library checked');
}

async function main(): Promise<void> {
  await validateRequiredImages();
  await validateImageLibrary();

  const insights = await validateInsights();
  if (!insights) {
    console.error(`\n✗ ${errors.length} validation error(s) found.\n`);
    process.exit(1);
  }

  await validateCaseLibraries(insights);
  console.log('\nValidating blog posts...');
  try {
    const posts = await readBlogSource(true);
    const drafts = posts.filter((post) => post.draft).length;
    ok(`Published ${posts.length - drafts}, marked as draft ${drafts}`);
  } catch (err) {
    error(err instanceof Error ? err.message : String(err));
  }
  await validateProjects();
  console.log('');
  if (errors.length > 0) {
    console.error(`\n✗ ${errors.length} validation error(s) found.\n`);
    process.exit(1);
  }
  console.log('\n✓ All content validations passed.\n');
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
