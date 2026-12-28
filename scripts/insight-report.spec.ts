// Copyright 2026 Leon Xia. MIT License.

import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchReport, reportSourceHash } from './insight-report';

const markdown = Buffer.from('## Section');
const html = '<h2>Section</h2>';
const sourceSha256 = reportSourceHash(markdown, html);
const report = '%PDF-1.7';
const pdfSha256 = createHash('sha256').update(report).digest('hex');
const revision = { sourceSha256, pdfSha256 };

describe('published report revisions', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('rejects missing revisions and changes to either print input before fetching', async () => {
    const request = vi.fn();
    vi.stubGlobal('fetch', request);
    await expect(fetchReport('case', sourceSha256, undefined)).rejects.toThrow(
      'Missing'
    );
    for (const hash of [
      reportSourceHash(Buffer.from('## Edited'), html),
      reportSourceHash(markdown, '<h2>New layout</h2>'),
    ]) {
      await expect(fetchReport('case', hash, revision)).rejects.toThrow(
        'outdated'
      );
    }
    expect(request).not.toHaveBeenCalled();
  });

  it('only accepts the exact PDF bytes from the pinned version path', async () => {
    const headers = { 'content-type': 'application/pdf' };
    const request = vi
      .fn()
      .mockResolvedValueOnce(new Response('Not found', { status: 404 }))
      .mockResolvedValueOnce(
        new Response(report, { headers: { 'content-type': 'text/html' } })
      )
      .mockResolvedValueOnce(new Response(report + 'changed', { headers }))
      .mockResolvedValueOnce(new Response(report, { headers }));
    vi.stubGlobal('fetch', request);
    const load = (): Promise<Uint8Array> =>
      fetchReport('case', sourceSha256, revision);
    await expect(load()).rejects.toThrow('HTTP 404');
    await expect(load()).rejects.toThrow('Report request failed');
    await expect(load()).rejects.toThrow('checksum mismatch');
    expect(Buffer.from(await load()).toString()).toBe(report);
    expect(request).toHaveBeenCalledWith(
      `https://assets.dogitect.com/solutions/releases/${pdfSha256}/case.pdf`,
      expect.objectContaining({ redirect: 'error' })
    );
  });
});
