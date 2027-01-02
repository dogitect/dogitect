// Copyright 2027 Leon Xia. MIT License.

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { it, expect, describe, beforeEach, vi } from 'vitest';
import { INSIGHTS } from '../../../shared/insights';
import { Seo } from '../../core/seo';
import { Insights } from './insights';
import { Insight } from './insight';

describe('Insights', () => {
  const seo = { setPageSeo: vi.fn(), setInsightSeo: vi.fn() };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Insights, Insight],
      providers: [provideRouter([]), { provide: Seo, useValue: seo }],
    });
  });

  it('links every report in editorial order', async () => {
    expect(INSIGHTS.map((item) => [item.slug, item.pages])).toEqual([
      ['ai-customer-service', 31],
      ['ai-native-cloud', 28],
      ['ai-employees', 27],
    ]);
    const fixture = TestBed.createComponent(Insights);
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    expect(
      Array.from(host.querySelectorAll('a'), (link) => link.pathname)
    ).toEqual(INSIGHTS.map((item) => '/insights/' + item.slug));
    expect(
      Array.from(
        host.querySelectorAll('.publication__link p'),
        (p) => p.textContent
      )
    ).toEqual(INSIGHTS.map((item) => item.summary));
    expect(seo.setPageSeo).toHaveBeenCalledWith('insights');
  });

  it('updates the text, PDF and source notes together and rejects unknown slugs', async () => {
    const fixture = TestBed.createComponent(Insight);
    const host: HTMLElement = fixture.nativeElement;
    for (const item of INSIGHTS) {
      fixture.componentRef.setInput('slug', item.slug);
      await fixture.whenStable();
      expect(host.querySelector('h1')?.textContent).toBe(item.title);
      expect(host.querySelector('h2')?.textContent).toBe('Executive summary');
      expect(host.querySelector('a[download]')?.getAttribute('href')).toBe(
        '/insights/' + item.slug + '.pdf'
      );
      expect(host.querySelector('#source-note') !== null).toBe(
        item.slug !== 'ai-native-cloud'
      );
      expect(host.querySelectorAll('h1')).toHaveLength(1);
      const sections =
        host.querySelectorAll<HTMLAnchorElement>('nav .entries a');
      expect(sections).toHaveLength(item.slug === 'ai-native-cloud' ? 2 : 3);
      expect(
        host.querySelectorAll('nav [aria-current="location"]')
      ).toHaveLength(1);
      for (const section of sections) {
        expect(section.pathname).toBe('/insights/' + item.slug);
        expect(host.querySelector(section.hash)).toBeTruthy();
      }
      expect(
        host.querySelector('[download]')?.getAttribute('aria-label')
      ).toContain(item.title);
      expect(seo.setInsightSeo).toHaveBeenCalledWith(item.slug);
    }
    fixture.componentRef.setInput('slug', 'unknown');
    await fixture.whenStable();
    expect(host.querySelector('app-not-found-view')).toBeTruthy();
    expect(host.querySelector('a[download]')).toBeNull();
  });
});
