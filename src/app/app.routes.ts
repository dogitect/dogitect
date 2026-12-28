// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Lazy route definitions. */

import { inject } from '@angular/core';
import type { Routes, ResolveFn } from '@angular/router';
import { staticMeta, detailMeta, STATIC_PAGES } from '../shared/seo';
import { SITE_DATA } from './core/site-data';

// Fragment navigation reuses the article but reapplies the router title.
const detailTitle: ResolveFn<string> = (route) => {
  const slug = route.paramMap.get('slug');
  const article = inject(SITE_DATA).insights.find((item) => item.slug === slug);
  return article ? detailMeta(article).title : staticMeta('notFound').title;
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
    path: STATIC_PAGES.insights.path.slice(1),
    loadComponent: () =>
      import('./features/insights/insights').then((m) => m.Insights),
    title: staticMeta('insights').title,
  },
  {
    path: STATIC_PAGES.insights.path.slice(1) + '/:slug',
    loadComponent: () =>
      import('./features/insights/insight-article').then(
        (m) => m.InsightArticle
      ),
    title: detailTitle,
  },
  {
    path: STATIC_PAGES.projects.path.slice(1),
    loadComponent: () =>
      import('./features/projects/projects').then((m) => m.Projects),
    title: staticMeta('projects').title,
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
    path: '**',
    loadComponent: () =>
      import('./features/not-found/not-found').then((m) => m.NotFound),
    title: staticMeta('notFound').title,
  },
];
