// Copyright 2026 Leon Xia. MIT License.

import { CONTACT_THANKS_PATH } from '../contact';

/** Public origin for canonical URLs and structured data. */
export const SITE_ORIGIN = 'https://dogitect.com';
export const HOME = { name: 'Home', path: '/' } as const;
export const CREATOR = {
  '@type': 'Person',
  name: 'Leon Xia',
  jobTitle: 'AI & Cloud Solutions Architect',
} as const;

interface StaticPage {
  readonly path: string;
  readonly title: string;
  readonly description: string;
  readonly keywords: readonly string[];
}

export type StaticPageKey =
  | 'home'
  | 'blog'
  | 'insights'
  | 'services'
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
      'Explore AI and cloud architecture projects and read the blog by Leon Xia.',
    keywords: ['Leon Xia', 'DOGITECT', CREATOR.jobTitle, 'cloud architecture'],
  },
  projects: {
    path: '/projects',
    title: 'Projects',
    description:
      'Explore Arcus, Krios, Serio, Pinax, Rune, Etra, Astro Hermit and Skills in Leon Xia’s engineering portfolio.',
    keywords: ['projects', 'products', 'Leon Xia', 'DOGITECT'],
  },
  blog: {
    path: '/blog',
    title: 'Blog',
    description: 'Short personal reflections and technical notes by Leon Xia.',
    keywords: ['blog', 'Leon Xia', 'DOGITECT'],
  },
  insights: {
    path: '/insights',
    title: 'Insights',
    description:
      'Research by Leon Xia on the design and operation of AI and cloud systems.',
    keywords: ['research', 'AI', 'cloud architecture', 'Leon Xia'],
  },
  services: {
    path: '/services',
    title: 'Services',
    description: 'Explore AI and cloud architecture consulting with Leon Xia.',
    keywords: ['architecture review', 'consulting', 'AI', 'cloud'],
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
  { ...STATIC_PAGES.home, title: 'Overview' },
  STATIC_PAGES.projects,
  STATIC_PAGES.insights,
  STATIC_PAGES.blog,
  STATIC_PAGES.about,
  STATIC_PAGES.contact,
];

/** Static page identifier, including the shared missing-page state. */
export type PageKey = StaticPageKey | 'notFound';
