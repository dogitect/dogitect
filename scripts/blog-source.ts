// Copyright 2026 Leon Xia. MIT License.

import { readdir, readFile, realpath } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import {
  parseBlogMarkdown,
  postsForBuild,
  type BlogDocument,
} from './blog-document';

/** Validate all authored posts, including drafts, before selecting a release. */
export async function readBlogSource(
  includeDrafts = false
): Promise<BlogDocument[]> {
  const posts: BlogDocument[] = [];
  const errors: string[] = [];
  const dir = 'content/blog';
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.')) {
      continue;
    }
    if (!entry.isFile() || !entry.name.endsWith('.md')) {
      errors.push(`${dir}/${entry.name}: only Markdown posts are allowed`);
      continue;
    }
    try {
      // The parser requires the filename to match the slug, so slugs are unique.
      const post = await parseBlogMarkdown(
        entry.name,
        await readFile(join(dir, entry.name), 'utf8')
      );
      for (const path of post.imagePaths) {
        const file = resolve('public', path);
        if (!(await Bun.file(file).exists())) {
          errors.push(`${post.slug}: image not found: ${path}`);
        } else if ((await realpath(file)) !== file) {
          errors.push(`${post.slug}: linked image not allowed: ${path}`);
        }
      }
      posts.push(post);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }
  if (errors.length) {
    throw new Error(errors.join('\n'));
  }
  return postsForBuild(posts, includeDrafts);
}
