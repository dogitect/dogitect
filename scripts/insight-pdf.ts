// Copyright 2026 Leon Xia. MIT License.

/** Print the same sanitised article and standalone artwork used by the site. */
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import reports from '../content/insights/reports.json';
import { formatArticleDate } from '../src/shared/article-date';
import { SITE_ORIGIN } from '../src/shared/seo';
import {
  returns,
  scenarioLabels,
  scenarios,
  SUPPORT_NOTES,
} from '../src/shared/support-model';
import type { InsightDocument } from './insight-document';
import { sectionPageNumbers } from './insight-pdf-pages';
import {
  fetchReport,
  reportSourceHash,
  type ReportRevision,
} from './insight-report';

const escape = Bun.escapeHTML;

function table(
  labels: readonly string[],
  rows: readonly (readonly string[])[]
): string {
  const header = labels.map((label) => `<th>${escape(label)}</th>`).join('');
  const body = rows
    .map(
      (row) =>
        `<tr>${row.map((value) => `<td>${escape(value)}</td>`).join('')}</tr>`
    )
    .join('');
  return `<table><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table>`;
}

// Interactive controls become a complete comparison on paper.
function scenarioTable(number: number): string {
  if (number === 10) {
    return table(scenarioLabels, scenarios);
  }
  if (number === 11) {
    return table(
      [
        'Return rate',
        'Repeat contact',
        'Cost per fix',
        'Verified fixes',
        'Unresolved',
      ],
      returns.map((row) => [
        row.share + '%',
        row.repeat,
        row.perFix,
        row.fixed,
        row.unresolved,
      ])
    );
  }
  return '';
}

function body({ article, diagrams }: InsightDocument): string {
  const support = article.slug === 'ai-customer-service';
  return article.blocks
    .map((block, index) => {
      if (block.type === 'html') {
        return block.html;
      }
      const svg = diagrams.get(index);
      if (!svg) {
        throw new Error(`Missing diagram ${index} for ${article.slug}`);
      }
      const image = `<img alt="${escape(block.alt)}" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">`;
      if (block.type === 'mermaid') {
        return `<figure>${image}</figure>`;
      }
      const notes = support ? (SUPPORT_NOTES[block.number - 1] ?? []) : [];
      const sources = notes
        .map((note) => ` <a href="#user-content-fn-${note}">[${note}]</a>`)
        .join('');
      const methods = block.methods ? `<aside>${block.methods}</aside>` : '';
      return `<figure>${image}<figcaption>${escape(block.caption)}${sources}</figcaption></figure>
      ${support ? scenarioTable(block.number) : ''}${methods}`;
    })
    .join('\n');
}

async function printDocument(
  doc: InsightDocument,
  style: string,
  sections: InsightDocument['sections']
): Promise<string> {
  const { article } = doc;
  const cover = await readFile(join('public', article.imagePath));
  const contents = sections
    .map(
      ({ id, title }) => `<a href="#${id}">${escape(title)}<span>00</span></a>`
    )
    .join('');
  const byline =
    article.author && article.author !== 'DOGITECT Insights'
      ? escape(article.author) + ' · '
      : '';
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:">
    <title>${escape(article.title)}</title><style>${style}</style></head>
    <body><header>
      <div class="masthead"><a href="${SITE_ORIGIN}/insights/${article.slug}"><strong>DOGITECT</strong> Insights</a>
      <span>${byline}${formatArticleDate(article.updated)}</span></div>
      <h1>${escape(article.title)}</h1>
      <p>${escape(article.subtitle)}</p>
      <img src="data:image/avif;base64,${cover.toString('base64')}" alt="${escape(article.imageAlt)}">
      ${contents ? `<nav><strong>In this report</strong>${contents}</nav>` : ''}
    </header><main>${body(doc)}</main></body></html>`;
}

async function printWithPageNumbers(
  page: Page,
  ids: readonly string[]
): Promise<Buffer> {
  const options = {
    preferCSSPageSize: true,
    printBackground: true,
    tagged: true,
    outline: true,
  };
  const proof = await page.pdf(options);
  if (!ids.length) {
    return proof;
  }

  // Print twice so page breaks, linked headings and visible numbers agree.
  const numbers = await sectionPageNumbers(proof, ids);
  await page.locator('header nav span').evaluateAll((labels, values) => {
    if (labels.length !== values.length) {
      throw new Error('Incomplete PDF contents list');
    }
    labels.forEach((label, index) => {
      label.textContent = values[index];
    });
  }, numbers);
  const final = await page.pdf(options);
  const actual = await sectionPageNumbers(final, ids);
  if (actual.some((number, index) => number !== numbers[index])) {
    throw new Error('PDF section pages changed after numbering');
  }
  return final;
}

/** A failed print must stop the build instead of linking to an older edition. */
export async function buildInsightPdfs(
  documents: readonly InsightDocument[],
  output: string
): Promise<ReadonlyMap<string, ReportRevision>> {
  const revisions = new Map<string, ReportRevision>();
  if (!documents.length) {
    return revisions;
  }
  const style = await readFile('scripts/insight-pdf/print.css', 'utf8');
  const font = await readFile('scripts/insight-pdf/Inter.woff2');
  const css = style.replace(
    'Inter.woff2',
    'data:font/woff2;base64,' + font.toString('base64')
  );
  await mkdir(output, { recursive: true });
  const pinned: Readonly<Record<string, ReportRevision>> = reports;
  async function prepare(page?: Page): Promise<void> {
    for (const doc of documents) {
      const { slug } = doc.article;
      const sections = doc.sections.filter(({ level }) => level === 2);
      const ids = sections.map(({ id }) => id);
      const html = await printDocument(doc, css, sections);
      const sourceSha256 = reportSourceHash(
        await readFile(join('content/insights', slug, 'article.md')),
        html
      );
      let bytes: Uint8Array;
      if (page) {
        await page.setContent(html);
        await page.locator('img').evaluateAll(async (images) => {
          await Promise.all(images.map((image) => image.decode()));
        });
        bytes = await printWithPageNumbers(page, ids);
      } else {
        bytes = await fetchReport(slug, sourceSha256, pinned[slug]);
        if (ids.length) {
          await sectionPageNumbers(bytes, ids);
        }
      }
      await writeFile(join(output, slug + '.pdf'), bytes);
      revisions.set(slug, {
        sourceSha256,
        pdfSha256: createHash('sha256').update(bytes).digest('hex'),
      });
    }
  }
  if (process.env['WORKERS_CI'] === '1') {
    await prepare();
    return revisions;
  }
  const profile = await mkdtemp(join(tmpdir(), 'dogitect-print-'));
  try {
    const browser = await chromium.launchPersistentContext(profile, {
      channel: 'chrome',
      headless: true,
      offline: true,
    });
    try {
      const page = browser.pages()[0];
      await page.emulateMedia({ media: 'print' });
      await prepare(page);
    } finally {
      await browser.close();
    }
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
  return revisions;
}
