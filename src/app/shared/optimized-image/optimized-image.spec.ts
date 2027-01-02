// Copyright 2026 Leon Xia. MIT License.

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { buildSrcset } from '../../../shared/images';
import { SITE_DATA } from '../../core/site-data';
import { OptimizedImage } from './optimized-image';

const CARD_SIZES = '(min-width: 1025px) 50vw, 100vw';
const ARTWORK = 'images/projects/arcus.avif';
const RESPONSIVE_IMAGES = {
  [ARTWORK]: [
    { width: 640, path: 'images-responsive/projects/arcus/640-test.avif' },
    { width: 2560, path: ARTWORK },
  ],
};
const COVER = 'images/blog/first-note/boardroom.avif';

describe('OptimizedImage', () => {
  let component: OptimizedImage;
  let fixture: ComponentFixture<OptimizedImage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OptimizedImage],
      providers: [
        {
          provide: SITE_DATA,
          useValue: { images: RESPONSIVE_IMAGES, sizes: {} },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OptimizedImage);
    component = fixture.componentInstance;

    const componentRef = fixture.componentRef;
    componentRef.setInput('src', COVER);
    componentRef.setInput('sizes', CARD_SIZES);

    await fixture.whenStable();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the card image from the site root', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const img = compiled.querySelector('img');
    expect(img?.getAttribute('src')).toBe(`/${COVER}`);
    expect(img?.getAttribute('srcset')).toBeNull();
    expect(img?.getAttribute('sizes')).toBe(`auto, ${CARD_SIZES}`);
    expect(img?.getAttribute('decoding')).toBe('async');
  });

  it('should pass through alt text', async () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const original = compiled.querySelector('img');
    fixture.componentRef.setInput('alt', 'A boardroom interior');
    await fixture.whenStable();

    const img = compiled.querySelector('img');

    expect(img).toBe(original);
    expect(img?.getAttribute('alt')).toBe('A boardroom interior');
  });

  it('should default loading to lazy', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const img = compiled.querySelector('img') as HTMLImageElement;

    expect(img?.getAttribute('loading')).toBe('lazy');
  });

  it('leaves non-priority images at the default fetch priority', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const img = compiled.querySelector('img');

    expect(img?.getAttribute('fetchpriority')).toBe('auto');
  });

  it('reinitializes the image when loading options change', async () => {
    const host = fixture.nativeElement as HTMLElement;
    const lazy = host.querySelector('img');
    fixture.componentRef.setInput('loading', 'eager');
    await fixture.whenStable();

    const eager = host.querySelector('img');
    expect(eager).not.toBe(lazy);
    expect(eager?.getAttribute('loading')).toBe('eager');
  });

  it('uses the responsive manifest candidates for priority images', async () => {
    fixture.componentRef.setInput('src', ARTWORK);
    fixture.componentRef.setInput('priority', true);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const img = host.querySelector('img');
    expect(img?.getAttribute('srcset')).toBe(
      buildSrcset(RESPONSIVE_IMAGES[ARTWORK])
    );
    expect(img?.getAttribute('fetchpriority')).toBe('high');
    expect(img?.getAttribute('loading')).toBe('eager');
  });
});
