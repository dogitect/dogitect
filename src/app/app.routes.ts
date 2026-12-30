// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Lazy route definitions. */

import type { Routes, ResolveFn } from '@angular/router';
import { staticMeta, pageTitle, STATIC_PAGES } from '../shared/seo';

// Use a readable title while the selected article loads.
const blogTitle: ResolveFn<string> = (route) => {
  const slug = route.paramMap.get('slug') ?? '';
  return pageTitle(
    slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' ')
  );
};

/** Lazy page routes with the home layout owned by the application shell. */
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: STATIC_PAGES.home.title,
    // Empty `children` makes `/` a valid match without a routed component.
    // The home page is rendered by the shell (hero background) in `app.html`.
    children: [],
  },
  {
    path: STATIC_PAGES.projects.path.slice(1),
    loadComponent: () =>
      import('./features/projects/projects').then((m) => m.Projects),
    title: staticMeta('projects').title,
  },
  {
    path: STATIC_PAGES.blog.path.slice(1),
    loadComponent: () => import('./features/blog/blog').then((m) => m.Blog),
    title: staticMeta('blog').title,
  },
  {
    path: STATIC_PAGES.blog.path.slice(1) + '/:slug',
    loadComponent: () =>
      import('./features/blog/blog-article').then((m) => m.BlogArticle),
    title: blogTitle,
  },
  {
    path: STATIC_PAGES.about.path.slice(1),
    loadComponent: () => import('./features/about/about').then((m) => m.About),
    title: staticMeta('about').title,
  },
  {
    path: STATIC_PAGES.contactThanks.path.slice(1),
    loadComponent: () =>
      import('./features/contact/contact-thanks').then((m) => m.ContactThanks),
    title: staticMeta('contactThanks').title,
  },
  {
    path: STATIC_PAGES.contact.path.slice(1),
    loadComponent: () =>
      import('./features/contact/contact').then((m) => m.Contact),
    title: staticMeta('contact').title,
  },
  {
    path: STATIC_PAGES.privacy.path.slice(1),
    loadComponent: () =>
      import('./features/privacy/privacy').then((m) => m.Privacy),
    title: staticMeta('privacy').title,
  },
  {
    path: STATIC_PAGES.bot.path.slice(1),
    loadComponent: () => import('./features/bot/bot').then((m) => m.Bot),
    title: staticMeta('bot').title,
  },
  {
    path: '**',
    loadComponent: () =>
      import('./features/not-found/not-found').then((m) => m.NotFound),
    title: staticMeta('notFound').title,
  },
];
