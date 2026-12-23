// Copyright 2026 Leon Xia. MIT License.

/**
 * @fileoverview Reads authored solution cases from `content/solutions`.
 * The build script writes the result. The content validator reports the errors.
 */

import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { isContentSlug, type SolutionCase } from '../src/shared/content';
import {
  parseSolutionMarkdown,
  type SolutionDocument,
} from './solution-document';

const SOURCE_DIR = 'content/solutions';

/** Source order, validated cases and any errors found during the same read. */
export interface SolutionSource {
  /** Slugs in authored order. `null` when `solutions.json` cannot be read. */
  readonly solutions: readonly string[] | null;
  /** Cases whose metadata is complete. Omitted when that case has an error. */
  readonly cases: readonly SolutionCase[];
  readonly articles: readonly SolutionDocument[];
  readonly errors: readonly string[];
}

/** Reads case metadata in the order specified by solutions.json. */
export async function readSolutionSource(
  sourceDir: string = SOURCE_DIR
): Promise<SolutionSource> {
  const errors: string[] = [];
  const solutionsPath = join(sourceDir, 'solutions.json');
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(solutionsPath, 'utf8'));
  } catch (err) {
    errors.push(
      isMissingFile(err)
        ? 'solutions.json not found'
        : `solutions.json: ${errorText(err)}`
    );
    return { solutions: null, cases: [], articles: [], errors };
  }

  if (!isRecord(raw) || !Array.isArray(raw['solutions'])) {
    errors.push('solutions.json: "solutions" must be an array');
    return { solutions: null, cases: [], articles: [], errors };
  }
  if ('categories' in raw) {
    errors.push('solutions.json: remove "categories"; cases are a flat list');
  }

  const solutions: string[] = [];
  const slugs = new Set<string>();
  for (const [index, solution] of raw['solutions'].entries()) {
    const label = `solutions.json solutions[${index}]`;
    if (!isContentSlug(solution)) {
      errors.push(`${label}: slug must be a URL-safe string`);
      continue;
    }
    if (slugs.has(solution)) {
      errors.push(`${label}: duplicate case slug "${solution}"`);
    }
    slugs.add(solution);
    solutions.push(solution);
  }

  const cases: SolutionCase[] = [];
  const articles: SolutionDocument[] = [];
  for (const slug of solutions) {
    const filename = join(slug, 'article.md');
    try {
      const source = await readFile(join(sourceDir, filename), 'utf8');
      const document = await parseSolutionMarkdown(slug, source);
      const { title, subtitle, description, imagePath, imageAlt, updated } =
        document.article;
      cases.push({
        slug,
        title,
        subtitle,
        description,
        imagePath,
        imageAlt,
        updated,
      });
      articles.push(document);
    } catch (error) {
      errors.push(filename + ': ' + errorText(error));
    }
  }

  await checkDirectories(sourceDir, solutions, errors);
  return { solutions, cases, articles, errors };
}

async function checkDirectories(
  sourceDir: string,
  solutions: readonly string[],
  errors: string[]
): Promise<void> {
  if (!(await dirExists(sourceDir))) {
    errors.push('solutions content directory not found');
    return;
  }

  const entries = await readdir(sourceDir, { withFileTypes: true });
  const dirs = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  for (const dir of dirs) {
    if (!solutions.includes(dir)) {
      errors.push(
        `${dir}: directory exists but is not listed in solutions.json`
      );
    }
  }
  for (const solution of solutions) {
    if (!dirs.includes(solution)) {
      errors.push(
        `${solution}: listed in solutions.json but no directory found`
      );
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
