// Copyright 2026 Leon Xia. MIT License.

/**
 * @fileoverview Reads authored insight cases from `content/insights`.
 * The build script writes the result. The content validator reports the errors.
 */

import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { isContentSlug, type InsightCase } from '../src/shared/content';
import { parseInsightMarkdown, type InsightDocument } from './insight-document';

const SOURCE_DIR = 'content/insights';

/** Source order, validated cases and any errors found during the same read. */
export interface InsightSource {
  /** Slugs in authored order. `null` when `insights.json` cannot be read. */
  readonly insights: readonly string[] | null;
  /** Cases whose metadata is complete. Omitted when that case has an error. */
  readonly cases: readonly InsightCase[];
  readonly articles: readonly InsightDocument[];
  readonly errors: readonly string[];
}

/** Reads case metadata in the order specified by insights.json. */
export async function readInsightSource(
  includeDrafts = false,
  sourceDir: string = SOURCE_DIR
): Promise<InsightSource> {
  const errors: string[] = [];
  const insightsPath = join(sourceDir, 'insights.json');
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(insightsPath, 'utf8'));
  } catch (err) {
    errors.push(
      isMissingFile(err)
        ? 'insights.json not found'
        : `insights.json: ${errorText(err)}`
    );
    return { insights: null, cases: [], articles: [], errors };
  }

  if (!isRecord(raw) || !Array.isArray(raw['insights'])) {
    errors.push('insights.json: "insights" must be an array');
    return { insights: null, cases: [], articles: [], errors };
  }
  if ('categories' in raw) {
    errors.push('insights.json: remove "categories"; cases are a flat list');
  }

  const insights: string[] = [];
  const slugs = new Set<string>();
  for (const [index, insight] of raw['insights'].entries()) {
    const label = `insights.json insights[${index}]`;
    if (!isContentSlug(insight)) {
      errors.push(`${label}: slug must be a URL-safe string`);
      continue;
    }
    if (slugs.has(insight)) {
      errors.push(`${label}: duplicate case slug "${insight}"`);
    }
    slugs.add(insight);
    insights.push(insight);
  }

  const cases: InsightCase[] = [];
  const articles: InsightDocument[] = [];
  for (const slug of insights) {
    const filename = join(slug, 'article.md');
    try {
      const source = await readFile(join(sourceDir, filename), 'utf8');
      const document = await parseInsightMarkdown(
        slug,
        source,
        join(sourceDir, slug)
      );
      if (document.article.social) {
        const crop = await sharp(
          join(sourceDir, slug, 'social.jpg')
        ).metadata();
        if (
          crop.format !== 'jpeg' ||
          crop.width !== 1200 ||
          crop.height !== 630
        ) {
          throw new Error('Expected a 1200 × 630 social.jpg');
        }
      }
      if (document.article.draft && !includeDrafts) {
        continue;
      }
      const { blocks: _blocks, ...summary } = document.article;
      cases.push(summary);
      articles.push(document);
    } catch (error) {
      errors.push(filename + ': ' + errorText(error));
    }
  }

  await checkDirectories(sourceDir, insights, errors);
  return { insights, cases, articles, errors };
}

async function checkDirectories(
  sourceDir: string,
  insights: readonly string[],
  errors: string[]
): Promise<void> {
  if (!(await dirExists(sourceDir))) {
    errors.push('insights content directory not found');
    return;
  }

  const entries = await readdir(sourceDir, { withFileTypes: true });
  const dirs = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  for (const dir of dirs) {
    if (!insights.includes(dir)) {
      errors.push(
        `${dir}: directory exists but is not listed in insights.json`
      );
    }
  }
  for (const insight of insights) {
    if (!dirs.includes(insight)) {
      errors.push(`${insight}: listed in insights.json but no directory found`);
    }
  }
}

function isMissingFile(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    err.code === 'ENOENT'
  );
}

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function dirExists(path: string): Promise<boolean> {
  try {
    const info = await stat(path);
    return info.isDirectory();
  } catch {
    return false;
  }
}
