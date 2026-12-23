// Copyright 2026 Leon Xia. MIT License.

import { describe, expect, it } from 'vitest';
import { applyDocumentMeta, stripHomeHero } from './document-meta';

const HTML = `<!doctype html>
<html lang="en">
  <head>
    <title>DOGITECT — AI &amp; Cloud Solutions Architect</title>
    <meta
      name="description"
      content="Home description"
    />
    <meta name="robots" content="index, follow" />
    <meta
      name="googlebot"
      content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"
    />
    <meta property="og:type" content="website" />
    <meta
      property="og:title"
      content="Home title"
    />
    <meta
      property="og:description"
      content="Home description"
    />
    <meta
      property="og:image"
      content="https://assets.dogitect.com/images/social-preview.avif"
    />
    <meta property="og:image:alt" content="DOGITECT" />
    <meta property="og:url" content="https://dogitect.com/" />
    <meta
      name="twitter:title"
      content="Home title"
    />
    <meta
      name="twitter:description"
      content="Home description"
    />
    <meta
      name="twitter:image"
      content="https://assets.dogitect.com/images/social-preview.avif"
    />
    <link rel="canonical" href="https://dogitect.com/" />
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "Person",
        "name": "Leon Xia"
      }
    </script>
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": []
      }
    </script>
  </head>
  <body></body>
</html>`;

describe('applyDocumentMeta', () => {
  it('replaces the homepage tags with the route', () => {
    const html = applyDocumentMeta(HTML, {
      title: 'Solutions | DOGITECT',
      description: 'Selected architecture',
      canonicalPath: '/solutions',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Solutions', path: '/solutions' },
      ],
    });

    expect(html).toContain('<title>Solutions | DOGITECT</title>');
    expect(html).toContain('content="Selected architecture"');
    expect(html).toContain('href="https://dogitect.com/solutions"');
    expect(html).toContain(
      'property="og:url" content="https://dogitect.com/solutions"'
    );
    expect(html).toContain('"name": "Solutions"');
    expect(html).toContain('"@type": "Person"');
    expect(html).toContain('images/social-preview.avif');
    expect(html).not.toContain('content="Home description"');
  });

  it('marks an unknown route noindex and escapes the title', () => {
    const html = applyDocumentMeta(HTML, {
      title: 'A & B <case> | DOGITECT',
      description: 'Missing',
      canonicalPath: '/solutions/missing',
      robots: 'noindex, nofollow',
      googlebot: 'noindex, nofollow',
      ogType: 'article',
      ogImage: 'https://assets.dogitect.com/images/case.avif',
      published: '2026-09',
    });

    expect(html).toContain('<title>A &amp; B &lt;case&gt; | DOGITECT</title>');
    expect(html).toContain('name="robots" content="noindex, nofollow"');
    expect(html).toMatch(/name="googlebot"\s+content="noindex, nofollow"/);
    expect(html).toContain('property="og:type" content="article"');
    expect(html).toMatch(
      /property="og:image"\s+content="https:\/\/assets\.dogitect\.com\/images\/case\.avif"/
    );
    expect(html).toContain('article:published_time" content="2026-09"');
  });
});

describe('route-specific structured data', () => {
  it('removes the homepage FAQ and solution list and keeps the person', () => {
    const html = `${HTML}
    <script type="application/ld+json">
      { "@type": "FAQPage" }
    </script>
    <script type="application/ld+json">
      { "@type": "ItemList" }
    </script>`;
    const next = applyDocumentMeta(html, {
      title: 'Home',
      description: 'Intro',
      canonicalPath: '/',
    });
    expect(next).not.toContain('BreadcrumbList');

    expect(next).not.toContain('FAQPage');
    expect(next).not.toContain('ItemList');
    expect(next).toContain('"@type": "Person"');
  });
});

describe('stripHomeHero', () => {
  it('removes the pre-bootstrap hero and its preload', () => {
    const html =
      '<link rel="preload" as="image" href="/bg" /><img id="hero-lcp" alt="" src="/bg" />';
    const next = stripHomeHero(html);

    expect(next).not.toContain('hero-lcp');
    expect(next).not.toContain('rel="preload"');
  });
});
