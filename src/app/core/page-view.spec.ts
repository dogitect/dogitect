// Copyright 2026 Leon Xia. MIT License.

import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Seo } from './seo';

describe('GA4 page views', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('records one view per resolved page with a clean referrer and title', () => {
    const gtag = vi.fn();
    vi.stubGlobal('gtag', gtag);
    vi.spyOn(document, 'referrer', 'get').mockReturnValue(
      'https://referrer.example/private?search=confidential#test'
    );
    const seo = TestBed.inject(Seo);
    seo.setPageSeo('insights');
    seo.setPageSeo('insights');
    seo.setInsightArticleSeo({
      slug: 'first-note',
      title: 'Cloud architecture',
      description: 'First note',
      updated: '2026-11-01',
    });
    seo.setPageSeo('insights');
    expect(gtag).toHaveBeenCalledTimes(3);
    expect(gtag).toHaveBeenNthCalledWith(1, 'event', 'page_view', {
      page_title: 'Insights | DOGITECT',
      page_location: 'https://dogitect.com/insights',
      page_referrer: 'https://referrer.example',
    });
    expect(gtag).toHaveBeenNthCalledWith(2, 'event', 'page_view', {
      page_title: 'Cloud architecture | DOGITECT',
      page_location: 'https://dogitect.com/insights/first-note',
      page_referrer: 'https://dogitect.com/insights',
    });
    expect(gtag).toHaveBeenNthCalledWith(
      3,
      'event',
      'page_view',
      expect.objectContaining({
        page_referrer: 'https://dogitect.com/insights/first-note',
      })
    );
  });

  it('records only the Blog index and published canonical URL, once each', () => {
    const gtag = vi.fn();
    vi.stubGlobal('gtag', gtag);
    const seo = TestBed.inject(Seo);
    const post = {
      slug: 'first-note',
      title: 'First note',
      description: 'A short note.',
      date: '2026-12-01',
      categories: ['Personal'],
      cover: 'images/insights/default-cover.avif',
      draft: false,
    };
    seo.setBlogSeo([]);
    seo.setBlogSeo([post]);
    seo.setBlogPostSeo(post);
    seo.setBlogPostSeo(post);
    seo.setBlogPostSeo({ ...post, slug: 'draft', draft: true });
    seo.setPageSeo('notFound');
    expect(gtag).toHaveBeenCalledTimes(2);
    expect(gtag).toHaveBeenNthCalledWith(2, 'event', 'page_view', {
      page_title: 'First note | DOGITECT',
      page_location: 'https://dogitect.com/blog/first-note',
      page_referrer: 'https://dogitect.com/blog',
    });
  });

  it('keeps missing pages and draft articles out of events and referrers', () => {
    const gtag = vi.fn();
    vi.stubGlobal('gtag', gtag);
    const seo = TestBed.inject(Seo);
    seo.setPageSeo('projects');
    seo.setPageSeo('notFound');
    seo.setInsightArticleSeo({
      slug: 'internal',
      title: 'Draft',
      updated: '2026-11-01',
      description: 'Unpublished',
      draft: true,
    });
    seo.setPageSeo('projects');
    expect(gtag).toHaveBeenCalledTimes(2);
    expect(gtag).toHaveBeenLastCalledWith('event', 'page_view', {
      page_title: 'Projects | DOGITECT',
      page_location: 'https://dogitect.com/projects',
      page_referrer: '',
    });
  });
});
