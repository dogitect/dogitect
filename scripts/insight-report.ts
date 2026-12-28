// Copyright 2026 Leon Xia. MIT License.

import { createHash } from 'node:crypto';
import { ASSETS_ORIGIN } from '../src/shared/images';

export interface ReportRevision {
  readonly sourceSha256: string;
  readonly pdfSha256: string;
}

/** Include the exact manuscript and the self-contained print layout and artwork. */
export function reportSourceHash(markdown: Uint8Array, html: string): string {
  return createHash('sha256')
    .update(markdown)
    .update('\0')
    .update(html)
    .digest('hex');
}

/** Workers Builds has no Chrome. Only accept the edition pinned in the source tree. */
export async function fetchReport(
  slug: string,
  sourceSha256: string,
  revision: ReportRevision | undefined
): Promise<Uint8Array> {
  if (
    !revision ||
    revision.sourceSha256 !== sourceSha256 ||
    !/^[a-f0-9]{64}$/.test(revision.pdfSha256)
  ) {
    throw new Error('Missing or outdated report revision for ' + slug);
  }
  const response = await fetch(
    `${ASSETS_ORIGIN}/solutions/releases/${revision.pdfSha256}/${slug}.pdf`,
    { redirect: 'error', signal: AbortSignal.timeout(30_000) }
  );
  if (
    !response.ok ||
    response.headers.get('content-type') !== 'application/pdf'
  ) {
    throw new Error(
      `Report request failed for ${slug} (HTTP ${response.status})`
    );
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (createHash('sha256').update(bytes).digest('hex') !== revision.pdfSha256) {
    throw new Error('Report checksum mismatch for ' + slug);
  }
  return bytes;
}
