#!/usr/bin/env bun
// Copyright 2026 Leon Xia. MIT License.
// Checks authored content and the images it references.
// Usage: bun run validate-content

import { stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { SOCIAL_PREVIEW_PATH } from '../../src/shared/images';
import { PROJECTS } from '../../src/shared/project-details';
import { PROJECT_NOTES } from '../../src/shared/project-notes';
import { EXCERPTS } from '../../src/shared/excerpts';
import { INSIGHTS } from '../../src/shared/insights';
import projects from '../../content/projects/projects.json';
import {
  MAX_IMAGE_BYTES,
  SOURCE_EXTENSIONS,
  walkFiles,
} from '../images/image-library';
import { DEFAULT_BLOG_COVER } from '../../src/shared/blog';
import { readBlogSource } from '../content/blog-source';

const PUBLIC_DIR = 'public';
const IMAGES_DIR = join(PUBLIC_DIR, 'images');
const REQUIRED_IMAGES = [
  SOCIAL_PREVIEW_PATH,
  'images/logo.avif',
  DEFAULT_BLOG_COVER,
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

async function validateProjects(): Promise<void> {
  const destinations = new Map([
    ['Arcus', 'https://arcus.dogitect.com'],
    ['Krios', 'https://krios.dogitect.com'],
    ['Serio', 'https://serio.dogitect.com'],
    ['Pinax', 'https://pinax.dogitect.com'],
    ['Rune', 'https://rune.dogitect.com'],
    ['Etra', 'https://github.com/dogitect/etra'],
    ['Astro Hermit', 'https://github.com/dogitect/astro-hermit'],
    ['Skills', 'https://github.com/dogitect/skills'],
  ]);
  if (projects.length !== destinations.size) {
    error('projects.json must include each approved project once');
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
    if (destinations.get(project.title) !== project.url) {
      error(`Unexpected project destination for ${project.title}`);
    }
    if (urls.has(project.url)) {
      error(`Duplicate project URL: ${project.url}`);
    }
    urls.add(project.url);
  }
}

async function validateDetails(): Promise<void> {
  const slugs = PROJECTS.map((item) => item.slug);
  if (slugs.join(',') !== 'etra,arcus,krios,serio,pinax,rune') {
    error('The six detail pages must retain their reading order');
  }
  for (const { slug, name, artwork } of PROJECTS) {
    if (
      !projects.some((item) => item.title === name && item.artwork === artwork)
    ) {
      error('Missing catalogue artwork for ' + slug);
    }
    if (!PROJECT_NOTES[slug]?.sections.length) {
      error('Missing project detail for ' + slug);
    }
  }
  for (const report of INSIGHTS) {
    const excerpt = EXCERPTS[report.slug];
    if (!excerpt?.introduction.length || !excerpt.summary.length) {
      error('Missing report excerpt for ' + report.slug);
    }
    if (
      !(await Bun.file(
        join(PUBLIC_DIR, 'insights', report.slug + '.pdf')
      ).exists())
    ) {
      error('Missing research report for ' + report.slug);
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

  console.log('\nValidating blog posts...');
  try {
    const posts = await readBlogSource(true);
    const drafts = posts.filter((post) => post.draft).length;
    ok(`Published ${posts.length - drafts}, marked as draft ${drafts}`);
  } catch (err) {
    error(err instanceof Error ? err.message : String(err));
  }
  await validateProjects();
  await validateDetails();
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
