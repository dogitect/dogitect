// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Lazy routes for the cabin, the catalogue and the reading pages. */

import type { Routes, ResolveFn } from '@angular/router';
import {
  staticMeta,
  blogLoadingTitle,
  STATIC_PAGES,
  detailMeta,
} from '../shared/seo';

// Use a readable title while the selected article loads.
const blogTitle: ResolveFn<string> = (route) =>
  blogLoadingTitle(route.paramMap.get('slug') ?? '');

const detailTitle: ResolveFn<string> = (route) =>
  detailMeta(
    route.url[0]?.path === 'projects' ? 'projects' : 'insights',
    route.paramMap.get('slug') ?? ''
  )?.title ?? staticMeta('notFound').title;

/** Each feature owns its page, including the cabin at /. */
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: STATIC_PAGES.home.title,
    loadComponent: () =>
      import('./layout/hero-background/hero-background').then(
        (m) => m.HeroBackground
      ),
  },
  {
    path: STATIC_PAGES.projects.path.slice(1),
    loadComponent: () =>
      import('./features/projects/projects').then((m) => m.Projects),
    title: staticMeta('projects').title,
  },
  {
    path: STATIC_PAGES.projects.path.slice(1) + '/:slug',
    loadComponent: () =>
      import('./features/projects/project').then((m) => m.Project),
    title: detailTitle,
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
      import('./features/insights/insight').then((m) => m.Insight),
    title: detailTitle,
  },
  {
    path: STATIC_PAGES.services.path.slice(1),
    loadComponent: () =>
      import('./features/about/services').then((m) => m.Services),
    title: staticMeta('services').title,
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
