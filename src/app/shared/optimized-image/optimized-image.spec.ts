// Copyright 2026 Leon Xia. MIT License.

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { HERO_IMAGE_PATH, stampIndexHtml } from '../../../shared/images';
import { SITE_DATA } from '../../core/site-data';
import { OptimizedImage } from './optimized-image';

const CARD_SIZES = '(min-width: 1025px) 50vw, 100vw';
const RESPONSIVE_IMAGES = {
  [HERO_IMAGE_PATH]: [
    { width: 640, path: 'images-responsive/bg/640-test.avif' },
    { width: 2560, path: HERO_IMAGE_PATH },
  ],
};
const COVER = 'images/solutions/covers/boardroom.avif';

describe('OptimizedImage', () => {
  let component: OptimizedImage;
  let fixture: ComponentFixture<OptimizedImage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OptimizedImage],
      providers: [
        {
          provide: SITE_DATA,
          useValue: { images: RESPONSIVE_IMAGES, sizes: {}, solutions: [] },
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

  it('uses the same hero candidates as the production preload', async () => {
    fixture.componentRef.setInput('src', HERO_IMAGE_PATH);
    fixture.componentRef.setInput('priority', true);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const img = host.querySelector('img');
    const shell = stampIndexHtml('<!-- hero-preload -->', RESPONSIVE_IMAGES);
    const productionSrcset = shell.match(/imagesrcset="([^"]+)"/)?.[1];
    expect(productionSrcset).toBeTruthy();
    expect(img?.getAttribute('srcset')).toBe(
      productionSrcset?.replaceAll('https://assets.dogitect.com', '')
    );
    expect(img?.getAttribute('fetchpriority')).toBe('high');
    expect(img?.getAttribute('loading')).toBe('eager');
  });
});
