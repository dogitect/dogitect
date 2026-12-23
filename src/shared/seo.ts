// Copyright 2026 Leon Xia. MIT License.

import { CONTACT_THANKS_PATH } from './contact';
import {
  ASSETS_ORIGIN,
  buildImageUrl,
  DEFAULT_INSIGHT_COVER,
  solutionStillPath,
  SOCIAL_PREVIEW_PATH,
  type ImageSize,
} from './images';
import type { ContentSummary, InsightSummary } from './content';

/** Public origin for canonical URLs and structured data. */
export const SITE_ORIGIN = 'https://dogitect.com';
const HOME = { name: 'Home', path: '/' };
const CREATOR = {
  '@type': 'Person',
  name: 'Leon Xia',
  jobTitle: 'AI & Cloud Solutions Architect',
};

interface StaticPage {
  readonly path: string;
  readonly title: string;
  readonly description: string;
  readonly keywords: readonly string[];
}

type StaticPageKey =
  | 'home'
  | 'solutions'
  | 'projects'
  | 'insights'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'contactThanks';

/** Shared paths and document copy for routes without a content slug. */
export const STATIC_PAGES: Readonly<Record<StaticPageKey, StaticPage>> = {
  home: {
    path: '/',
    title: `DOGITECT — ${CREATOR.jobTitle}`,
    description:
      'Explore AI and cloud architecture by Leon Xia, from agent workflows and customer support to elastic hosting on Google Cloud.',
    keywords: ['Leon Xia', 'DOGITECT', CREATOR.jobTitle, 'cloud architecture'],
  },
  solutions: {
    path: '/solutions',
    title: 'Solutions',
    description:
      'AI agents for enterprise workflows, context-aware customer support and elastic application hosting on Google Cloud.',
    keywords: ['solutions', 'Leon Xia', CREATOR.jobTitle],
  },
  projects: {
    path: '/projects',
    title: 'Projects',
    description: `Explore Leon Xia’s tools for architecture design, customer support, game development, image translation and cloud computing.`,
    keywords: ['projects', 'products', 'Leon Xia', 'DOGITECT'],
  },
  insights: {
    path: '/insights',
    title: 'Insights',
    description: `Read Leon Xia’s notes on designing AI and cloud solutions and building the software behind DOGITECT.`,
    keywords: ['insights', 'Leon Xia', 'DOGITECT', CREATOR.jobTitle],
  },
  about: {
    path: '/about',
    title: 'About',
    description: `Meet Leon Xia, the ${CREATOR.jobTitle} behind DOGITECT.`,
    keywords: ['Leon Xia', 'DOGITECT', 'about', CREATOR.jobTitle],
  },
  contact: {
    path: '/contact',
    title: 'Contact',
    description: `Contact Leon Xia, ${CREATOR.jobTitle}, at leonxia@dogitect.com.`,
    keywords: [
      'contact Leon Xia',
      'leonxia@dogitect.com',
      'work with Leon Xia',
      CREATOR.jobTitle,
    ],
  },
  privacy: {
    path: '/privacy',
    title: 'Privacy',
    description:
      'How DOGITECT measures page visits, monitors site performance and handles contact messages.',
    keywords: ['DOGITECT', 'privacy', 'analytics'],
  },
  contactThanks: {
    path: CONTACT_THANKS_PATH,
    title: 'Thank you',
    description: 'Thank you for getting in touch with Leon Xia.',
    keywords: [],
  },
};

/** Menu order shared by Angular and the navigation schema. */
export const NAVIGATION_PAGES: readonly StaticPage[] = [
  STATIC_PAGES.solutions,
  STATIC_PAGES.projects,
  STATIC_PAGES.insights,
  STATIC_PAGES.about,
  STATIC_PAGES.contact,
];

/** Static page identifier, including the shared missing-page state. */
export type PageKey = StaticPageKey | 'notFound';

/** Canonical document fields shared by the HTML response and client navigation. */
export interface DocumentMeta {
  readonly title: string;
  readonly description: string;
  readonly canonicalPath: string;
  readonly robots?: string;
  readonly googlebot?: string;
  readonly keywords?: readonly string[];
  readonly ogType?: 'website' | 'article';
  readonly ogImage?: string;
  readonly published?: string;
  readonly modified?: string;
  readonly imageAlt?: string;
  readonly breadcrumbs?: readonly { name: string; path: string }[];
  readonly schema?: object;
}

/** Appends the site name to an inner page title. */
export function pageTitle(title: string): string {
  return `${title} | DOGITECT`;
}

const NO_INDEX = {
  robots: 'noindex, nofollow',
  googlebot: 'noindex, nofollow',
};

/** Builds static route metadata and sets indexing rules for utility pages. */
export function staticMeta(
  key: PageKey,
  missingPath = '/',
  solutions: readonly ContentSummary[] = []
): DocumentMeta {
  if (key === 'notFound') {
    return {
      title: pageTitle('404'),
      description:
        'The page you are looking for does not exist or has been moved. Return to DOGITECT.',
      canonicalPath: missingPath,
      ...NO_INDEX,
    };
  }
  const page = STATIC_PAGES[key];
  return {
    title: key === 'home' ? page.title : pageTitle(page.title),
    description: page.description,
    canonicalPath: page.path,
    keywords: page.keywords,
    ...((key === 'contactThanks' || key === 'privacy') && NO_INDEX),
    ...(key === 'solutions' &&
      solutions.length > 0 && { schema: solutionListSchema(solutions) }),
    breadcrumbs: [
      HOME,
      ...(key === 'contactThanks'
        ? [{ name: 'Contact', path: STATIC_PAGES.contact.path }]
        : []),
      ...(key === 'home' ? [] : [{ name: page.title, path: page.path }]),
    ],
  };
}

/** Resolves an original image for external social previews. */
export function ogImageUrl(path: string): string {
  return buildImageUrl(path, ASSETS_ORIGIN);
}

/** Builds article or case metadata from one validated index entry. */
export function detailMeta(
  detail: { solution: ContentSummary } | { post: InsightSummary }
): DocumentMeta {
  const isPost = 'post' in detail;
  const entry = isPost ? detail.post : detail.solution;
  const parent = isPost ? STATIC_PAGES.insights : STATIC_PAGES.solutions;
  const path = `${parent.path}/${entry.slug}`;
  const url = SITE_ORIGIN + path;
  const image = ogImageUrl(
    isPost
      ? detail.post.cover || DEFAULT_INSIGHT_COVER
      : solutionStillPath(entry.slug)
  );
  const author = { ...CREATOR, url: SITE_ORIGIN + STATIC_PAGES.about.path };
  return {
    title: pageTitle(entry.title),
    description: entry.description,
    canonicalPath: path,
    keywords: [parent.title, entry.title, 'Leon Xia'],
    ogType: 'article',
    ogImage: image,
    imageAlt: entry.imageAlt,
    modified: entry.updated,
    ...(isPost && { published: detail.post.date }),
    ...(isPost && detail.post.draft && NO_INDEX),
    breadcrumbs: [
      HOME,
      { name: parent.title, path: parent.path },
      { name: entry.title, path },
    ],
    schema: {
      '@context': 'https://schema.org',
      description: entry.description,
      url,
      image,
      '@type': 'Article',
      headline: entry.title,
      mainEntityOfPage: url,
      ...(isPost && { datePublished: detail.post.date }),
      ...(entry.updated && { dateModified: entry.updated }),
      author,
    },
  };
}

/** Converts ordered breadcrumbs to a JSON-LD list with absolute URLs. */
export function breadcrumbSchema(
  crumbs: DocumentMeta['breadcrumbs']
): object | undefined {
  if (!crumbs || crumbs.length < 2) {
    return undefined;
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map(({ name, path }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: SITE_ORIGIN + path,
    })),
  };
}

/** Describe the list only on the page that presents these cases. */
function solutionListSchema(solutions: readonly ContentSummary[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: STATIC_PAGES.solutions.title,
    description: STATIC_PAGES.solutions.description,
    numberOfItems: solutions.length,
    itemListElement: solutions.map(({ slug, title, description }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Article',
        name: title,
        description,
        url: `${SITE_ORIGIN}${STATIC_PAGES.solutions.path}/${slug}`,
        creator: CREATOR,
      },
    })),
  };
}

/** Produces named and Open Graph tags with known image dimensions. */
export function metaTags(
  meta: DocumentMeta,
  sizes: Readonly<Record<string, ImageSize>>
): readonly ['name' | 'property', string, string | undefined][] {
  const image = meta.ogImage ?? ogImageUrl(SOCIAL_PREVIEW_PATH);
  const size = sizes[image];
  const alt =
    meta.imageAlt ??
    (meta.ogImage
      ? meta.title
      : 'A hiker with a backpack and wooden staff overlooks a mountain lake.');
  return [
    ['name', 'description', meta.description],
    [
      'name',
      'robots',
      meta.robots ?? 'index, follow, max-snippet:-1, max-image-preview:large',
    ],
    [
      'name',
      'googlebot',
      meta.googlebot ??
        'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
    ],
    ['name', 'keywords', meta.keywords?.join(', ')],
    ['property', 'og:title', meta.title],
    ['property', 'og:description', meta.description],
    ['property', 'og:url', SITE_ORIGIN + meta.canonicalPath],
    ['property', 'og:image', image],
    ['property', 'og:image:alt', alt],
    ['property', 'og:image:width', size?.width.toString()],
    ['property', 'og:image:height', size?.height.toString()],
    ['property', 'og:type', meta.ogType ?? 'website'],
    ['name', 'twitter:title', meta.title],
    ['name', 'twitter:description', meta.description],
    ['name', 'twitter:image', image],
    ['name', 'twitter:image:alt', alt],
    ['property', 'article:published_time', meta.published],
    ['property', 'article:modified_time', meta.modified],
  ];
}
