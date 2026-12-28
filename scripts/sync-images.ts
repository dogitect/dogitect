// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Publishes AVIF originals and, during release, matching reports. */

import { createHash } from 'node:crypto';
import { ASSETS_ORIGIN, buildImageUrl } from '../src/shared/images';
import { isInsightFile } from '../src/shared/insight-article';

import { readBlogSource } from './blog-source';
import { readInsightSource } from './insights-source';
import { imagePaths } from './build-images';

const BUCKET = 'assets';
const ROOT = 'public';
const AVIF = 'image/avif';
const PDF = 'application/pdf';

async function releasePdf(
  slug: string
): Promise<{ key: string; path: string; sha: string }> {
  const article: unknown = await Bun.file(
    `dist/dogitect/browser/content/insights/${slug}/article.json`
  ).json();
  const path = `.angular/insight-pdfs/${slug}.pdf`;
  const sha = createHash('sha256')
    .update(await Bun.file(path).bytes())
    .digest('hex');
  if (
    !isInsightFile(article, slug) ||
    article.draft ||
    article.pdfSha256 !== sha
  ) {
    throw new Error('Missing or mismatched release PDF for ' + slug);
  }
  return { key: `solutions/${slug}.pdf`, path, sha };
}

async function main(): Promise<void> {
  const { cases, errors } = await readInsightSource();
  if (errors.length) {
    throw new Error(errors.join('\n'));
  }
  const keys = imagePaths(cases, await readBlogSource());
  if (keys.length === 0) {
    throw new Error('No AVIF originals found under public/images');
  }

  // Check the entire release before making the first remote write.
  const pdfs = process.argv.includes('--include-pdfs')
    ? await Promise.all(cases.map(({ slug }) => releasePdf(slug)))
    : [];
  for (const { key, path, type } of [
    ...keys.map((key) => ({ key, path: ROOT + '/' + key, type: AVIF })),
    ...pdfs.map((pdf) => ({ ...pdf, type: PDF })),
  ]) {
    const upload = Bun.spawn(
      [
        'bun',
        'x',
        '--no-install',
        'wrangler',
        'r2',
        'object',
        'put',
        `${BUCKET}/${key}`,
        '--remote',
        '--file',
        path,
        '--content-type',
        type,
        ...(type === PDF
          ? [
              '--content-disposition',
              `attachment; filename="${key.slice('solutions/'.length)}"`,
            ]
          : []),
        '--cache-control',
        'public, max-age=0, must-revalidate',
      ],
      { stdout: 'inherit', stderr: 'inherit' }
    );
    if ((await upload.exited) !== 0) {
      throw new Error(`R2 upload failed for ${key}`);
    }
  }

  await Promise.all(
    keys.map(async (key) => {
      const url = buildImageUrl(key, ASSETS_ORIGIN);
      const response = await fetch(url, {
        method: 'HEAD',
        redirect: 'error',
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok || response.headers.get('content-type') !== AVIF) {
        throw new Error(
          `${url} returned HTTP ${response.status}, expected a public AVIF`
        );
      }
    })
  );
  console.log(`Verified ${keys.length} public images at ${ASSETS_ORIGIN}`);
  for (const { key, sha } of pdfs) {
    const url = `${ASSETS_ORIGIN}/${key}?v=${sha}`;
    const response = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
    });
    if (
      !response.ok ||
      response.headers.get('content-type') !== PDF ||
      !response.headers.get('content-disposition')?.startsWith('attachment;') ||
      createHash('sha256')
        .update(await response.bytes())
        .digest('hex') !== sha
    ) {
      throw new Error('Public PDF verification failed for ' + key);
    }
    console.log('Verified ' + url);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
