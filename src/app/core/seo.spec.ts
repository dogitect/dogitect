// Copyright 2026 Leon Xia. MIT License.

import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { PLATFORM_ID } from '@angular/core';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SITE_DATA } from './site-data';
import { Seo } from './seo';
import { ogImageUrl } from '../../shared/seo';
import { applyDocumentMeta } from '../../shared/document-meta';

describe('Seo', () => {
  let service: Seo;
  let meta: Meta;
  let title: Title;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        Seo,
        { provide: PLATFORM_ID, useValue: 'browser' },
        {
          provide: SITE_DATA,
          useValue: {
            images: {},
            sizes: {},
            insights: [
              {
                slug: 'example',
                title: 'Example',
                description: 'Example case',
              },
            ],
          },
        },
      ],
    });

    service = TestBed.inject(Seo);
    meta = TestBed.inject(Meta);
    title = TestBed.inject(Title);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('document metadata', () => {
    it('should update title for non-homepage', () => {
      const spy = vi.spyOn(title, 'setTitle');

      service.setPageSeo('insights');

      expect(spy).toHaveBeenCalledWith('Insights | DOGITECT');
    });

    it('should not append suffix for homepage', () => {
      const spy = vi.spyOn(title, 'setTitle');

      service.setPageSeo('home');

      expect(spy).toHaveBeenCalledWith(
        'DOGITECT — AI & Cloud Solutions Architect'
      );
    });

    it('should update meta description', () => {
      const spy = vi.spyOn(meta, 'updateTag');

      service.setInsightArticleSeo({
        slug: 'example',
        title: 'Example',
        description: 'Custom description',
      });

      expect(spy).toHaveBeenCalledWith({
        name: 'description',
        content: 'Custom description',
      });
    });

    it('should update Open Graph tags', () => {
      const spy = vi.spyOn(meta, 'updateTag');

      service.setPageSeo('insights');

      expect(spy).toHaveBeenCalledWith(
        expect.objectContaining({ property: 'og:title' })
      );
      expect(spy).toHaveBeenCalledWith(
        expect.objectContaining({ property: 'og:description' })
      );
      expect(spy).toHaveBeenCalledWith(
        expect.objectContaining({ property: 'og:url' })
      );
    });
  });

  describe('ogImageUrl', () => {
    it('should build an absolute URL for the case image', () => {
      const path = 'images/solutions/inference-platform.avif';
      const result = ogImageUrl(path);

      expect(result).toBe(`https://assets.dogitect.com/${path}`);
    });
  });

  it('replaces Worker breadcrumbs and shows the case list only on Insights', () => {
    const original = document.head.innerHTML;
    try {
      const html = applyDocumentMeta(
        '<head><script type="application/ld+json">{"@type":"BreadcrumbList"}</script></head>',
        {
          title: 'About | DOGITECT',
          description: 'About',
          canonicalPath: '/about',
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'About', path: '/about' },
          ],
        }
      );
      document.head.innerHTML = new DOMParser().parseFromString(
        html,
        'text/html'
      ).head.innerHTML;
      const types = (): string[] =>
        Array.from(
          document.querySelectorAll('script[type="application/ld+json"]'),
          (node) => JSON.parse(node.textContent)['@type']
        );
      service.setPageSeo('home');
      expect(types()).toEqual([]);
      service.setPageSeo('insights');
      expect(types().sort()).toEqual(['BreadcrumbList', 'ItemList']);
      service.setPageSeo('about');
      expect(types()).toEqual(['BreadcrumbList']);
      expect(
        document.getElementById('breadcrumb-jsonld')?.textContent
      ).toContain('https://dogitect.com/about');
      service.setPageSeo('home');
      expect(types()).toEqual([]);
    } finally {
      document.head.innerHTML = original;
    }
  });

  describe('setPageSeo', () => {
    it('should set Insights SEO correctly', () => {
      const titleSpy = vi.spyOn(title, 'setTitle');

      service.setPageSeo('insights');

      expect(titleSpy).toHaveBeenCalledWith('Insights | DOGITECT');
    });

    it('should set Contact SEO correctly', () => {
      const titleSpy = vi.spyOn(title, 'setTitle');

      service.setPageSeo('contact');

      expect(titleSpy).toHaveBeenCalledWith('Contact | DOGITECT');
    });

    it('drops case schema when a static page replaces it', () => {
      service.setInsightArticleSeo({
        slug: 'ai-work-agent',
        title: 'Agentic Workflow Automation',
        description: 'An AI assistant.',
      });
      expect(document.getElementById('page-specific-jsonld')).not.toBeNull();

      service.setPageSeo('about');

      expect(document.getElementById('page-specific-jsonld')).toBeNull();
    });

    it('should set Home SEO correctly', () => {
      const titleSpy = vi.spyOn(title, 'setTitle');

      service.setPageSeo('home');

      expect(titleSpy).toHaveBeenCalledWith(
        'DOGITECT — AI & Cloud Solutions Architect'
      );
    });

    it('should set case SEO from the case itself', () => {
      const titleSpy = vi.spyOn(title, 'setTitle');

      service.setInsightArticleSeo({
        slug: 'ai-work-agent',
        title: 'Agentic Workflow Automation',
        description: 'Coordinate tasks across business tools.',
      });

      expect(titleSpy).toHaveBeenCalledWith(
        'Agentic Workflow Automation | DOGITECT'
      );
    });
  });
});
