// Copyright 2026 Leon Xia. MIT License.

import { PROJECTS } from './project-details';
import { INSIGHTS } from './insights';
import type { BlogCard } from './blog';
import { publishedImageUrl, type ImageSize } from './images';
import {
  CREATOR,
  HOME,
  SITE_ORIGIN,
  STATIC_PAGES,
  type PageKey,
} from './seo/pages';
import { ogImageUrl, type DocumentMeta } from './seo/tags';

export {
  NAVIGATION_PAGES,
  SITE_ORIGIN,
  STATIC_PAGES,
  type PageKey,
} from './seo/pages';
export {
  breadcrumbSchema,
  metaTags,
  ogImageUrl,
  type DocumentMeta,
} from './seo/tags';

/** Appends the site name to an inner page title. */
export function pageTitle(title: string): string {
  return `${title} | DOGITECT`;
}

// Match the router title while article data is unavailable.
export function blogLoadingTitle(slug: string): string {
  return pageTitle(
    slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' ')
  );
}

const NO_INDEX = {
  robots: 'noindex, nofollow',
  googlebot: 'noindex, nofollow',
};

/** Builds static route metadata and sets indexing rules for utility pages. */
export function staticMeta(key: PageKey, missingPath = '/'): DocumentMeta {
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
    ...((key === 'contactThanks' || key === 'privacy' || key === 'bot') &&
      NO_INDEX),
    breadcrumbs: [
      HOME,
      ...(key === 'contactThanks'
        ? [{ name: 'Contact', path: STATIC_PAGES.contact.path }]
        : []),
      ...(key === 'home' ? [] : [{ name: page.title, path: page.path }]),
    ],
  };
}

/**
 * Keep direct requests and router navigations on the same public catalogue.
 * Never use arbitrary route segments as titles or analytics identifiers.
 */
export function detailMeta(
  section: 'projects' | 'insights',
  slug: string
): DocumentMeta | undefined {
  const parent = STATIC_PAGES[section];
  const entry =
    section === 'projects'
      ? PROJECTS.find((item) => item.slug === slug)
      : INSIGHTS.find((item) => item.slug === slug);
  if (!entry) {
    return undefined;
  }
  const name = 'name' in entry ? entry.name : entry.title;
  const path = parent.path + '/' + entry.slug;
  const url = SITE_ORIGIN + path;
  const date = 'date' in entry ? entry.date : undefined;
  return {
    title: pageTitle(name),
    description: entry.description,
    canonicalPath: path,
    keywords: [parent.title, name, CREATOR.name],
    ...('name' in entry && {
      ogImage: ogImageUrl(entry.artwork),
      ogImageAlt: name + ' project artwork.',
    }),
    ...(date && { published: date, ogType: 'article' as const }),
    breadcrumbs: [
      HOME,
      { name: parent.title, path: parent.path },
      { name, path },
    ],
    schema: {
      '@context': 'https://schema.org',
      '@type': date ? 'Report' : 'CreativeWork',
      name,
      description: entry.description,
      url,
      author: { ...CREATOR, url: SITE_ORIGIN + STATIC_PAGES.about.path },
      ...(date && { datePublished: date }),
    },
  };
}

export function blogIndexMeta(posts: readonly BlogCard[]): DocumentMeta {
  const published = posts.filter((post) => !post.draft);
  return {
    ...staticMeta('blog'),
    ...(published.length > 0 && {
      schema: blogListSchema(published),
    }),
  };
}

export function blogPostMeta(
  entry: BlogCard,
  sizes?: Readonly<Record<string, ImageSize>>
): DocumentMeta {
  const parent = STATIC_PAGES.blog;
  const image = ogImageUrl(entry.cover);
  const path = `${parent.path}/${entry.slug}`;
  const url = SITE_ORIGIN + path;
  return {
    title: pageTitle(entry.title),
    description: entry.description,
    canonicalPath: path,
    keywords: [parent.title, entry.title, CREATOR.name],
    ogType: 'article',
    ogImage: image,
    published: entry.date,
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
      image: publishedImageUrl(image, sizes),
      '@type': 'BlogPosting',
      datePublished: entry.date,
      headline: entry.title,
      mainEntityOfPage: url,
      author: { ...CREATOR, url: SITE_ORIGIN + STATIC_PAGES.about.path },
    },
  };
}

function blogListSchema(articles: readonly BlogCard[]): object {
  const page = STATIC_PAGES.blog;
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
        '@type': 'BlogPosting',
        name: entry.title,
        description: entry.description,
        url: `${SITE_ORIGIN}${page.path}/${entry.slug}`,
        creator: CREATOR,
      },
    })),
  };
}
