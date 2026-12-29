// Copyright 2026 Leon Xia. MIT License.

import type { BlogCard } from './blog';
import { CONTACT_THANKS_PATH } from './contact';
import {
  ASSETS_ORIGIN,
  buildImageUrl,
  insightStillPath,
  SOCIAL_PREVIEW_PATH,
  type ImageSize,
} from './images';
import type { ContentSummary } from './content';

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
  | 'insights'
  | 'blog'
  | 'projects'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'bot'
  | 'contactThanks';

/** Shared paths and document copy for routes without a content slug. */
export const STATIC_PAGES: Readonly<Record<StaticPageKey, StaticPage>> = {
  home: {
    path: '/',
    title: `DOGITECT — ${CREATOR.jobTitle}`,
    description:
      'Explore AI and cloud architecture by Leon Xia, from agent workflows and customer support to AI-native cloud infrastructure.',
    keywords: ['Leon Xia', 'DOGITECT', CREATOR.jobTitle, 'cloud architecture'],
  },
  insights: {
    path: '/insights',
    title: 'Insights',
    description:
      'Research on AI employees, customer service and the cost of taking AI-native cloud applications from prototype to production.',
    keywords: ['insights', 'Leon Xia', CREATOR.jobTitle],
  },
  projects: {
    path: '/projects',
    title: 'Projects',
    description:
      'Explore Arcus for AI and cloud design, Krios for cloud operations, Serio for technical documentation, Pinax for visual assets and Rune for notes and slides.',
    keywords: ['projects', 'products', 'Leon Xia', 'DOGITECT'],
  },
  blog: {
    path: '/blog',
    title: 'Blog',
    description: 'Short personal reflections and technical notes by Leon Xia.',
    keywords: ['blog', 'Leon Xia', 'DOGITECT'],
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
  bot: {
    path: '/bot',
    title: 'DOGITECTBot',
    description:
      'How to identify user-initiated requests from DOGITECT products and who to contact about site access.',
    keywords: ['DOGITECTBot', 'HTTP User-Agent'],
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
  STATIC_PAGES.insights,
  STATIC_PAGES.projects,
  STATIC_PAGES.blog,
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
  readonly locale?: 'en_GB' | 'en_US';
  readonly social?: ContentSummary['social'];
  readonly author?: string;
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
  insights: readonly ContentSummary[] = []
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
  const published = insights.filter((entry) => !entry.draft);
  return {
    title: key === 'home' ? page.title : pageTitle(page.title),
    description: page.description,
    canonicalPath: page.path,
    keywords: page.keywords,
    ...((key === 'contactThanks' || key === 'privacy' || key === 'bot') &&
      NO_INDEX),
    ...(key === 'bot' && { locale: 'en_GB' as const }),
    ...(key === 'insights' &&
      published.length > 0 && { schema: articleListSchema(page, published) }),
    breadcrumbs: [
      HOME,
      ...(key === 'contactThanks'
        ? [{ name: 'Contact', path: STATIC_PAGES.contact.path }]
        : []),
      ...(key === 'home' ? [] : [{ name: page.title, path: page.path }]),
    ],
  };
}

export function blogIndexMeta(posts: readonly BlogCard[]): DocumentMeta {
  const published = posts.filter((post) => !post.draft);
  return {
    ...staticMeta('blog'),
    ...(published.length > 0 && {
      schema: articleListSchema(STATIC_PAGES.blog, published),
    }),
  };
}

/** Resolves an original image for external social previews. */
export function ogImageUrl(path: string): string {
  return buildImageUrl(path, ASSETS_ORIGIN);
}

/** Social crops ship with their article, including in local builds. */
export function insightSocialUrl(slug: string): string {
  return `${SITE_ORIGIN}/content/insights/${slug}/social.jpg`;
}

function articleAuthor(entry: ContentSummary): object {
  if (entry.author === 'DOGITECT Insights') {
    return { '@type': 'Organization', name: entry.author, url: SITE_ORIGIN };
  }
  if (entry.author && entry.author !== CREATOR.name) {
    return { '@type': 'Person', name: entry.author };
  }
  return { ...CREATOR, url: SITE_ORIGIN + STATIC_PAGES.about.path };
}

/** Share article metadata between the Worker and client-side navigation. */
export function detailMeta(entry: ContentSummary): DocumentMeta {
  return articleMeta(
    STATIC_PAGES.insights,
    entry,
    entry.social
      ? insightSocialUrl(entry.slug)
      : ogImageUrl(insightStillPath(entry.slug))
  );
}

export function blogPostMeta(post: BlogCard): DocumentMeta {
  return articleMeta(
    STATIC_PAGES.blog,
    post,
    ogImageUrl(post.cover),
    post.date
  );
}

function articleMeta(
  parent: StaticPage,
  entry: ContentSummary,
  image: string,
  published?: string
): DocumentMeta {
  const path = `${parent.path}/${entry.slug}`;
  const url = SITE_ORIGIN + path;
  const author = entry.author ?? CREATOR.name;
  return {
    title: entry.seoTitle ?? pageTitle(entry.title),
    description: entry.description,
    social: entry.social,
    author,
    canonicalPath: path,
    keywords: [parent.title, entry.title, author],
    ogType: 'article',
    ogImage: image,
    locale: parent === STATIC_PAGES.insights ? 'en_GB' : 'en_US',
    imageAlt: entry.imageAlt,
    published,
    modified: entry.updated,
    ...(entry.draft && NO_INDEX),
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
      '@type': published ? 'BlogPosting' : 'Article',
      ...(published && { datePublished: published }),
      headline: entry.title,
      mainEntityOfPage: url,
      ...(entry.updated && { dateModified: entry.updated }),
      ...(parent === STATIC_PAGES.insights && { inLanguage: 'en-GB' }),
      author: articleAuthor(entry),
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

/** Each list describes only the published articles in its own section. */
function articleListSchema(
  page: StaticPage,
  articles: readonly ContentSummary[]
): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: page.title,
    description: page.description,
    numberOfItems: articles.length,
    itemListElement: articles.map((entry, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': page === STATIC_PAGES.blog ? 'BlogPosting' : 'Article',
        name: entry.title,
        description: entry.description,
        url: `${SITE_ORIGIN}${page.path}/${entry.slug}`,
        dateModified: entry.updated,
        creator: page === STATIC_PAGES.blog ? CREATOR : articleAuthor(entry),
      },
    })),
  };
}

/** Produces named and Open Graph tags with known image dimensions. */
export function metaTags(
  meta: DocumentMeta,
  sizes: Readonly<Record<string, ImageSize>>
): readonly ['name' | 'property', string, string | undefined][] {
  const light = meta.canonicalPath === STATIC_PAGES.bot.path;
  const image = meta.ogImage ?? ogImageUrl(SOCIAL_PREVIEW_PATH);
  const size = sizes[image];
  const alt =
    meta.imageAlt ??
    (meta.ogImage
      ? meta.title
      : 'A hiker with a backpack and wooden staff overlooks a mountain lake.');
  return [
    ['name', 'color-scheme', light ? 'light' : 'dark'],
    ['name', 'theme-color', light ? '#ffffff' : '#000000'],
    ['name', 'author', meta.author ?? CREATOR.name],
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
    ['property', 'og:locale', meta.locale ?? 'en_US'],
    ['property', 'og:title', meta.social?.title ?? meta.title],
    [
      'property',
      'og:description',
      meta.social?.description ?? meta.description,
    ],
    ['property', 'og:url', SITE_ORIGIN + meta.canonicalPath],
    ['property', 'og:image', image],
    ['property', 'og:image:alt', alt],
    ['property', 'og:image:width', size?.width.toString()],
    ['property', 'og:image:height', size?.height.toString()],
    ['property', 'og:type', meta.ogType ?? 'website'],
    ['name', 'twitter:title', meta.social?.title ?? meta.title],
    [
      'name',
      'twitter:description',
      meta.social?.description ?? meta.description,
    ],
    ['name', 'twitter:image', image],
    ['name', 'twitter:image:alt', alt],
    ['property', 'article:published_time', meta.published],
    ['property', 'article:modified_time', meta.modified],
  ];
}
