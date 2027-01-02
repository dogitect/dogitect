// Copyright 2027 Leon Xia. MIT License.

import products from '../../../content/projects/projects.json';
import {
  blogCategory,
  type BlogCard,
  type BlogFile,
  type ArticleHeading,
} from '../blog';
import { EXCERPTS } from '../excerpts';
import { PROJECTS } from '../project-details';
import { INSIGHTS, reportHeadings } from '../insights';
import {
  ASSETS_ORIGIN,
  buildImageUrl,
  publishedImageUrl,
  type ImageSize,
} from '../images';
import { PROJECT_NOTES } from '../project-notes';
import { CREATOR, NAVIGATION_PAGES, STATIC_PAGES } from './pages';
import type { DocumentMeta } from './tags';
import { escapeHtml } from './document-meta';

const style =
  'display:block;box-sizing:border-box;color-scheme:dark;background:#0c1012;color:#cad1d2;--color-on-background:#f1f3f2;--color-on-surface:#cad1d2;--color-accent:#a7d7c6;--color-accent-variant:#a7d7c6;max-width:100%;min-height:100vh;padding:2rem max(1.25rem,calc((100% - 43rem)/2));font:1rem/1.7 Inter,sans-serif;overflow-wrap:anywhere';

function link(
  path: string,
  title: string,
  external = false,
  current = false
): string {
  const attributes = external
    ? ' target="_blank" rel="noopener noreferrer"'
    : current
      ? ' aria-current="page"'
      : '';
  const label = external ? title + ' (opens in a new tab)' : title;
  return `<a style="display:inline-block;color:#a7d7c6;padding:0.5rem 1rem 0.5rem 0;text-decoration:underline;${current ? 'font-weight:600' : ''}" href="${escapeHtml(path)}"${attributes}>${escapeHtml(label)}</a>`;
}

function outline(path: string, headings: readonly ArticleHeading[]): string {
  if (!headings.length) {
    return '';
  }
  const items = headings
    .map(
      ({ id, title, level }) =>
        `<li style="padding-left:${level === 3 ? '1rem' : '0'}">${link(path + '#' + id, title)}</li>`
    )
    .join('');
  return `<nav aria-label="On this page" style="border-left:3px solid #a7d7c6;padding-left:13px;margin-block:1rem"><strong>On this page</strong><ol style="list-style:none">${items}</ol></nav>`;
}

function readingPath(path: string, url?: URL): string {
  return url ? url.pathname + url.search : path;
}

function listEntry(
  path: string,
  title: string,
  date: string,
  topic: string,
  summary: string
): string {
  return `<li><a href="${escapeHtml(path)}" style="display:block;padding-block:1rem"><small>${escapeHtml(date + ' · ' + topic)}</small><h2>${escapeHtml(title)}</h2><p>${escapeHtml(summary)}</p></a></li>`;
}

// These Angular templates contain static prose and plain routerLink attributes.
export const STATIC_TEMPLATES = {
  about: 'about/about',
  services: 'about/services',
  privacy: 'privacy/privacy',
  bot: 'bot/bot',
  contactThanks: 'contact/contact-thanks',
} as const;

/** A readable directory on the first response, without a GPU or JavaScript. */
export function fallbackDocument(
  meta: DocumentMeta,
  body?: string,
  url?: URL,
  sizes?: Readonly<Record<string, ImageSize>>
): string {
  const path = meta.canonicalPath;
  const nav = NAVIGATION_PAGES.map((page) =>
    link(
      page.path,
      page.title,
      false,
      path === page.path || path.startsWith(page.path + '/')
    )
  ).join(' ');
  const heading = meta.title.replace(/ \| DOGITECT$/, '');
  const content = body ?? fallbackContent(path, url, sizes);
  // Only trusted templates and sanitised build output may be used as markup.
  // Reject a corrupt asset rather than end the noscript element prematurely.
  if (/<\/?(?:noscript|script)\b/i.test(content)) {
    throw new Error('Invalid static document');
  }
  const lead = /<h1\b/i.test(content)
    ? ''
    : `<h1 style="color:inherit;line-height:1.2;margin:2rem 0 1rem">${escapeHtml(heading)}</h1><p>${escapeHtml(meta.description)}</p>`;
  return `<noscript id="directory"><main style="${style}"><nav aria-label="Main">${nav}</nav>${lead}${content}</main></noscript>`;
}

function fallbackContent(
  path: string,
  url?: URL,
  sizes?: Readonly<Record<string, ImageSize>>
): string {
  if (path === '/' || path === STATIC_PAGES.projects.path) {
    const rows = products.map((item) => {
      const detail = PROJECTS.find((entry) => entry.name === item.title);
      const title =
        path === '/' && detail
          ? link('/projects/' + detail.slug, item.title)
          : link(item.url, item.title, true);
      return '<li>' + title + escapeHtml(item.description) + '</li>';
    });
    return '<ol>' + rows.join('') + '</ol>';
  }
  const project = PROJECTS.find((item) => '/projects/' + item.slug === path);
  if (project) {
    const note = PROJECT_NOTES[project.slug];
    const paragraphs = note.sections
      .map(
        (part) =>
          `<h2 style="color:inherit;margin-top:1.5rem">${escapeHtml(part.heading)}</h2><p>${escapeHtml(part.text)}</p>`
      )
      .join('');
    const product = products.find((item) => item.title === project.name);
    const visit =
      product && project.slug !== 'etra'
        ? link(product.url, 'Visit ' + project.name, true)
        : link('/contact', 'Contact Leon');
    return [
      '<img src="' +
        escapeHtml(
          publishedImageUrl(
            buildImageUrl(project.artwork, ASSETS_ORIGIN),
            sizes
          )
        ) +
        '" alt="" style="width:100%;max-width:28rem">',
      '<p>' + escapeHtml(note.introduction) + '</p>',
      paragraphs,
      visit,
      link('/projects', 'Back to projects'),
    ].join('');
  }
  if (path === STATIC_PAGES.insights.path) {
    const entries = INSIGHTS.map((item) =>
      listEntry(
        '/insights/' + item.slug,
        item.title,
        item.date,
        item.topic,
        item.summary
      )
    ).join('');
    return `<ol>${entries}</ol>`;
  }
  const report = INSIGHTS.find((item) => '/insights/' + item.slug === path);
  if (report) {
    const excerpt = EXCERPTS[report.slug];
    const current = readingPath(path, url);
    const pdf = escapeHtml(path + '.pdf');
    const title = escapeHtml(report.title);
    const note = excerpt.note
      ? `<sup><a href="${escapeHtml(current)}#source-note" aria-label="Source note 1">1</a></sup>`
      : '';
    return [
      `<article class="article-prose"><h1>${title}</h1>`,
      `<p>Report excerpt · ${escapeHtml(report.date)} · ${escapeHtml(report.topic)} · ${report.pages} pages</p>`,
      outline(current, reportHeadings(!!excerpt.note)),
      `<a href="${pdf}" download aria-label="Download PDF, ${report.pages} pages, ${title}">Download PDF (${report.pages} pages)</a>`,
      ...excerpt.introduction.map((text, index) =>
        index === 0
          ? `<p id="introduction">${escapeHtml(text)}${note}</p>`
          : `<p>${escapeHtml(text)}</p>`
      ),
      '<h2 id="executive-summary">Executive summary</h2>',
      ...excerpt.summary.map((text) => `<p>${escapeHtml(text)}</p>`),
      excerpt.note
        ? `<p id="source-note"><sup>1</sup> ${escapeHtml(excerpt.note)}</p>`
        : '',
      link(
        path + '.pdf',
        'Read the full report (PDF, ' + report.pages + ' pages)'
      ),
      '</article>',
    ].join('');
  }
  if (path === STATIC_PAGES.contact.path) {
    return link('mailto:leonxia@dogitect.com', 'Email Leon Xia');
  }
  return '';
}

export function fallbackPosts(posts: readonly BlogCard[]): string {
  const entries = posts
    .filter((post) => !post.draft)
    .map((post) =>
      listEntry(
        '/blog/' + post.slug,
        post.title,
        post.date,
        blogCategory(post),
        post.summary
      )
    )
    .join('');
  return `<ol>${entries}</ol>`;
}

/** The build sanitises authored prose before emitting these static blocks. */
export function fallbackPost(
  article: BlogFile,
  sizes?: Readonly<Record<string, ImageSize>>,
  url?: URL
): string {
  if (article.draft) {
    throw new Error('Drafts cannot appear in public documents');
  }
  const current = readingPath('/blog/' + article.slug, url);
  const info =
    `<p>${escapeHtml([CREATOR.name, blogCategory(article), article.date].join(' · '))}</p>` +
    outline(current, article.headings);
  const blocks = article.blocks.map((block, index) => {
    if (block.type === 'html') {
      // Keep in-page links on the requested URL despite the shell’s base URL.
      return block.html.replace(
        /href="(?=#user-content-(?:section|fn(?:ref)?)-)/g,
        () => 'href="' + escapeHtml(current)
      );
    }
    const src =
      block.type === 'mermaid'
        ? '/content/blog/' + article.slug + '/diagram-' + index + '.svg'
        : publishedImageUrl(buildImageUrl(block.path, ASSETS_ORIGIN), sizes);
    return `<img style="max-width:100%" src="${escapeHtml(src)}" alt="${escapeHtml(block.alt)}">`;
  });
  const afterTitle = blocks[0].startsWith('<h1>') ? 1 : 0;
  blocks.splice(afterTitle, 0, info);
  return `<article class="article-prose">${blocks.join('')}</article>`;
}
