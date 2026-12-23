// Copyright 2026 Leon Xia. MIT License.

import { describe, expect, it } from 'vitest';
import { canonicalRequestUrl } from './canonical-url';

describe('canonicalRequestUrl', () => {
  it('drops a trailing slash and keeps the query', () => {
    const canonical = canonicalRequestUrl(
      new URL('https://dogitect.com/about/?ref=nav')
    );

    expect(canonical?.toString()).toBe('https://dogitect.com/about?ref=nav');
  });

  it('collapses repeated trailing slashes on nested routes', () => {
    expect(
      canonicalRequestUrl(
        new URL('https://dogitect.com/solutions/ai-work-agent//')
      )?.pathname
    ).toBe('/solutions/ai-work-agent');
  });

  it('leaves the apex root and extensionless paths unchanged', () => {
    expect(canonicalRequestUrl(new URL('https://dogitect.com/'))).toBeNull();
    expect(
      canonicalRequestUrl(new URL('https://dogitect.com/about'))
    ).toBeNull();
    expect(
      canonicalRequestUrl(new URL('https://dogitect.com/main.js'))
    ).toBeNull();
  });

  it.each([
    '/blog/',
    '/projects/hermit/',
    '/blog/hello-world',
    '/projects/hermit',
    '/solutions/attemor/',
    '/solutions/hermit/',
    '/solutions/oceanmerce',
  ])('skips all redirects for the retired path %s', (path) => {
    expect(
      canonicalRequestUrl(new URL(path, 'https://www.dogitect.com'))
    ).toBeNull();
  });

  it('normalizes the new Projects index like the other public pages', () => {
    expect(
      canonicalRequestUrl(new URL('https://dogitect.com/projects'))
    ).toBeNull();
    expect(
      canonicalRequestUrl(new URL('https://dogitect.com/projects/'))?.pathname
    ).toBe('/projects');
  });

  it('sends www and a trailing slash to the apex in one hop', () => {
    const canonical = canonicalRequestUrl(
      new URL('https://www.dogitect.com/insights/')
    );

    expect(canonical?.toString()).toBe('https://dogitect.com/insights');
  });
});
