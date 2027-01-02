// Copyright 2026 Leon Xia. MIT License.

import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { PLATFORM_ID } from '@angular/core';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DEFAULT_BLOG_COVER, type BlogCard } from '../../shared/blog';
import { Seo } from './seo';
import { SITE_DATA } from './site-data';
import { ogImageUrl } from '../../shared/seo';
import { applyDocumentMeta } from '../../shared/seo/document-meta';

const post: BlogCard = {
  slug: 'first-note',
  title: 'First note',
  summary: 'First words.',
  description: 'Custom description',
  date: '2026-12-01',
  categories: ['Personal'],
  cover: DEFAULT_BLOG_COVER,
  draft: false,
};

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
            sizes: {
              [ogImageUrl(post.cover)]: {
                width: 640,
                height: 480,
                path: 'images/blog/default-cover-123.avif',
              },
            },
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

      service.setPageSeo('projects');

      expect(spy).toHaveBeenCalledWith('Projects | DOGITECT');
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

      service.setBlogPostSeo(post);

      expect(spy).toHaveBeenCalledWith({
        name: 'description',
        content: 'Custom description',
      });
    });

    it('publishes one cover URL and clears legacy article overrides', () => {
      const original = document.head.innerHTML;
      try {
        meta.addTag({
          property: 'article:modified_time',
          content: '2026-12-02',
        });
        const legacy = {
          ...post,
          author: 'Previous author',
          seoTitle: 'Previous title',
          imageAlt: 'Previous alt',
          social: { title: 'Previous preview', description: 'Previous text' },
          updated: '2026-12-02',
        };
        service.setBlogPostSeo(legacy);
        const image =
          'https://assets.dogitect.com/images/blog/default-cover-123.avif';
        expect(title.getTitle()).toBe('First note | DOGITECT');
        expect(meta.getTag('name="author"')?.content).toBe('Leon Xia');
        expect(meta.getTag('property="og:title"')?.content).toBe(
          title.getTitle()
        );
        expect(meta.getTag('name="twitter:description"')?.content).toBe(
          post.description
        );
        expect(meta.getTag('property="og:image"')?.content).toBe(image);
        expect(meta.getTag('name="twitter:image"')?.content).toBe(image);
        expect(meta.getTag('property="og:image:alt"')?.content).toBe(
          title.getTitle()
        );
        expect(meta.getTag('property="og:image:width"')?.content).toBe('640');
        expect(meta.getTag('property="article:modified_time"')).toBeNull();
        const schema: unknown = JSON.parse(
          document.getElementById('page-specific-jsonld')?.textContent ?? 'null'
        );
        expect(schema).toMatchObject({ image, author: { name: 'Leon Xia' } });
        expect(schema).not.toHaveProperty('dateModified');
      } finally {
        document.head.innerHTML = original;
      }
    });

    it('should update Open Graph tags', () => {
      const spy = vi.spyOn(meta, 'updateTag');

      service.setPageSeo('projects');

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
    it('should build an absolute URL for the post cover', () => {
      const result = ogImageUrl(post.cover);

      expect(result).toBe(`https://assets.dogitect.com/${post.cover}`);
    });
  });

  it('replaces Worker breadcrumbs and shows the post list only on the Blog index', () => {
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
      service.setBlogSeo([post]);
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
    it('should set Blog SEO correctly', () => {
      const titleSpy = vi.spyOn(title, 'setTitle');

      service.setBlogSeo([post]);

      expect(titleSpy).toHaveBeenCalledWith('Blog | DOGITECT');
    });

    it('clears publication data on a project and noindexes missing details', () => {
      service.setInsightSeo('ai-native-cloud');
      expect(title.getTitle()).toContain('AI-Native Cloud');
      expect(meta.getTag('property="article:published_time"')?.content).toBe(
        '2026-12-28'
      );
      expect(
        document.getElementById('page-specific-jsonld')?.textContent
      ).toContain('"Report"');
      service.setProjectSeo('krios');
      expect(title.getTitle()).toBe('Krios | DOGITECT');
      expect(meta.getTag('property="article:published_time"')).toBeNull();
      expect(
        document.querySelector('link[rel="canonical"]')?.getAttribute('href')
      ).toBe('https://dogitect.com/projects/krios');
      expect(
        document.getElementById('page-specific-jsonld')?.textContent
      ).toContain('"CreativeWork"');
      service.setProjectSeo('absent');
      expect(title.getTitle()).toBe('404 | DOGITECT');
      expect(meta.getTag('name="robots"')?.content).toBe('noindex, nofollow');
      expect(document.getElementById('page-specific-jsonld')).toBeNull();
    });

    it('should set Contact SEO correctly', () => {
      const titleSpy = vi.spyOn(title, 'setTitle');

      service.setPageSeo('contact');

      expect(titleSpy).toHaveBeenCalledWith('Contact | DOGITECT');
    });

    it('drops post schema when a static page replaces it', () => {
      service.setBlogPostSeo(post);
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

    it('should set post SEO from the post title', () => {
      const titleSpy = vi.spyOn(title, 'setTitle');

      service.setBlogPostSeo(post);

      expect(titleSpy).toHaveBeenCalledWith('First note | DOGITECT');
    });
  });
});
