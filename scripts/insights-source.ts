// Copyright 2026 Leon Xia. MIT License.

import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseInsightMarkdown, type InsightDocument } from './insight-document';

/** Validate all authored posts, including drafts, before selecting a release. */
export async function readInsightsSource(): Promise<InsightDocument[]> {
  const posts: InsightDocument[] = [];
  const errors: string[] = [];
  const dir = 'content/insights';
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
      const post = await parseInsightMarkdown(
        entry.name,
        await readFile(join(dir, entry.name), 'utf8')
      );
      for (const path of post.imagePaths) {
        if (!(await Bun.file(join('public', path)).exists())) {
          errors.push(`${post.slug}: image not found: ${path}`);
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
  return posts;
}
