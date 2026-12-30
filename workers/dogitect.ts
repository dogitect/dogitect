// Copyright 2026 Leon Xia. MIT License.

/**
 * @fileoverview Serves each requested URL directly. HTML responses receive
 * route-specific metadata, an HTTP status and a per-request style nonce.
 */

import { isBlogCard, isBlogSlug, type BlogCard } from '../src/shared/blog';
import { CONTACT_PATH } from '../src/shared/contact';
import {
  applyDocumentMeta,
  stripHomeHero,
} from '../src/shared/seo/document-meta';
import {
  STATIC_PAGES,
  blogIndexMeta,
  blogPostMeta,
  staticMeta,
  type DocumentMeta,
} from '../src/shared/seo';
import { readSiteData, type SiteData } from '../src/shared/site-data';
import { handleContact, type ContactBindings } from './contact';
import { applyStyleNonce } from './document-html';

interface Env extends Partial<ContactBindings> {
  readonly ASSETS: {
    fetch(request: Request | URL): Promise<Response>;
  };
}

const CONTENT_SECURITY_POLICY = contentSecurityPolicy();

function contentSecurityPolicy(nonce?: string): string {
  const nonceSource = nonce ? ` 'nonce-${nonce}'` : '';

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self' https://www.googletagmanager.com",
    "script-src-attr 'none'",
    `style-src 'self'${nonceSource} https://fonts.googleapis.com`,
    "style-src-attr 'unsafe-inline'",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' https://assets.dogitect.com https://www.google-analytics.com https://www.googletagmanager.com https://stats.g.doubleclick.net",
    "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://stats.g.doubleclick.net",
    "frame-src 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
}

function createStyleNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

const SECURITY_HEADERS: readonly (readonly [string, string])[] = [
  ['X-Content-Type-Options', 'nosniff'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  ['X-Frame-Options', 'DENY'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=()'],
  ['Strict-Transport-Security', 'max-age=7776000; includeSubDomains; preload'],
  ['Content-Security-Policy', CONTENT_SECURITY_POLICY],
];

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === CONTACT_PATH) {
      return withSecurityHeaders(await handleContact(request, url, env));
    }

    const asset = await env.ASSETS.fetch(request);
    if (isHtmlDocument(asset)) {
      return withDocumentSecurityHeaders(asset, url, env);
    }
    return withSecurityHeaders(asset);
  },
};

function isHtmlDocument(response: Response): boolean {
  return (
    response.status === 200 &&
    (response.headers.get('content-type') ?? '').includes('text/html')
  );
}

function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  applySecurityHeaders(headers);

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function withDocumentSecurityHeaders(
  response: Response,
  requestUrl: URL,
  env: Env
): Promise<Response> {
  const nonce = createStyleNonce();
  const headers = new Headers(response.headers);
  applySecurityHeaders(headers);
  headers.set('Content-Security-Policy', contentSecurityPolicy(nonce));
  headers.set('Cache-Control', 'no-store');
  headers.delete('content-length');
  headers.delete('content-encoding');
  headers.delete('etag');

  let html = applyStyleNonce(await response.text(), nonce).replace(
    /<app-root(?![^>]*\bngCspNonce=)([^>]*)>/,
    `<app-root ngCspNonce="${nonce}"$1>`
  );
  if (requestUrl.pathname !== '/') {
    html = stripHomeHero(html);
  }
  try {
    // A missing shell script has an Angular fallback. An empty script is invalid.
    const rawData = html.match(
      /<script\b[^>]*\sid="site-data"[^>]*>([\s\S]*?)<\/script>/i
    )?.[1];
    const data = rawData === undefined ? undefined : readSiteData(rawData);
    const route = await resolveDocument(env, requestUrl, data?.sizes);
    if (route.meta) {
      html = applyDocumentMeta(html, route.meta, data?.sizes);
    }
    return new Response(html, {
      status: route.status,
      statusText: route.status === 404 ? 'Not Found' : response.statusText,
      headers,
    });
  } catch (error) {
    // eslint-disable-next-line no-console -- Emit the metadata failure to Workers Logs.
    console.error('Could not resolve document metadata', error);
    headers.set('Content-Type', 'text/plain; charset=utf-8');
    headers.set('Retry-After', '60');
    return new Response(
      'Content is temporarily unavailable. Please try again.',
      {
        status: 503,
        headers,
      }
    );
  }
}

async function resolveDocument(
  env: Env,
  requestUrl: URL,
  sizes?: SiteData['sizes']
): Promise<{ status: number; meta: DocumentMeta | null }> {
  // Match the same pages as Angular while keeping the requested URL intact.
  const path = requestUrl.pathname.replace(/\/$/, '') || '/';
  if (path === '/') {
    return { status: 200, meta: null };
  }
  const [, section, slug] = /^(\/[^/]+)\/([^/]+)$/.exec(path) ?? [];
  if (
    path === STATIC_PAGES.blog.path ||
    (section === STATIC_PAGES.blog.path && isBlogSlug(slug))
  ) {
    const posts = await readBlogIndex(env, requestUrl.origin);
    if (path === STATIC_PAGES.blog.path) {
      return { status: 200, meta: blogIndexMeta(posts) };
    }
    const post = posts.find((entry) => entry.slug === slug && !entry.draft);
    return post
      ? { status: 200, meta: blogPostMeta(post, sizes) }
      : { status: 404, meta: staticMeta('notFound', path) };
  }
  for (const key of Object.keys(
    STATIC_PAGES
  ) as (keyof typeof STATIC_PAGES)[]) {
    if (STATIC_PAGES[key].path === path) {
      return { status: 200, meta: staticMeta(key, path) };
    }
  }
  return { status: 404, meta: staticMeta('notFound', path) };
}

async function readBlogIndex(
  env: Env,
  origin: string
): Promise<readonly BlogCard[]> {
  const path = '/content/blog/index.json';
  const response = await env.ASSETS.fetch(new URL(path, origin));
  if (!response.ok) {
    throw new Error(`Content index ${path} returned HTTP ${response.status}`);
  }
  const value: unknown = await response.json();
  if (!Array.isArray(value) || !value.every(isBlogCard)) {
    throw new Error(`Invalid content index ${path}`);
  }
  return value;
}

function applySecurityHeaders(headers: Headers): void {
  for (const [name, value] of SECURITY_HEADERS) {
    if (!headers.has(name)) {
      headers.set(name, value);
    }
  }
}
