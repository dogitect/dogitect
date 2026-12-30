// Copyright 2026 Leon Xia. MIT License.

import {
  breadcrumbSchema,
  metaTags,
  SITE_ORIGIN,
  type DocumentMeta,
} from '../seo';
import type { ImageSize } from '../images';

/** Keep a literal less-than sign out of the script's raw text. */
export function jsonScript(
  id: string,
  value: object,
  type = 'application/ld+json'
): string {
  const json = JSON.stringify(
    value,
    null,
    type === 'application/ld+json' ? 2 : undefined
  ).replaceAll('<', '\\u003c');
  return `<script type="${type}" id="${id}">${json}</script>`;
}

/** Apply the same route fields that Angular updates on subsequent navigations. */
export function applyDocumentMeta(
  html: string,
  meta: DocumentMeta,
  sizes: Readonly<Record<string, ImageSize>> = {}
): string {
  let next = stripPageSchemas(html)
    .replace(
      /<title>[^<]*<\/title>/,
      () => `<title>${escapeHtml(meta.title)}</title>`
    )
    .replace(
      /<link rel="canonical" href="[^"]*"\s*\/?>/,
      () =>
        `<link rel="canonical" href="${escapeHtml(SITE_ORIGIN + meta.canonicalPath)}" />`
    );
  const additions: string[] = [];
  for (const [attr, key, content] of metaTags(meta, sizes)) {
    const pattern = new RegExp(
      `<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*/?>`,
      'i'
    );
    const tag = content
      ? `<meta ${attr}="${key}" content="${escapeHtml(content)}" />`
      : '';
    if (pattern.test(next)) {
      next = next.replace(pattern, () => tag);
    } else if (tag) {
      additions.push(tag);
    }
  }
  const breadcrumbs = breadcrumbSchema(meta.breadcrumbs);
  if (breadcrumbs) {
    additions.push(jsonScript('breadcrumb-jsonld', breadcrumbs));
  }
  if (meta.schema) {
    additions.push(jsonScript('page-specific-jsonld', meta.schema));
  }
  return next.replace('</head>', () => additions.join('\n') + '</head>');
}

const JSON_LD_BLOCK =
  /<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g;

/** Keep site-wide schema and replace any structured data from the previous page. */
function stripPageSchemas(html: string): string {
  return html.replace(JSON_LD_BLOCK, (block) =>
    block.includes('id="page-specific-jsonld"') ||
    /"@type"\s*:\s*"(BreadcrumbList|FAQPage|ItemList)"/.test(block)
      ? ''
      : block
  );
}

/** Avoids preloading or flashing the home photograph on deep links. */
export function stripHomeHero(html: string): string {
  return html
    .replace(/<img\b[^>]*\bid="hero-lcp"[^>]*>\s*/gi, '')
    .replace(/<link\b[^>]*\brel="preload"[^>]*\bas="image"[^>]*>\s*/gi, '');
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
