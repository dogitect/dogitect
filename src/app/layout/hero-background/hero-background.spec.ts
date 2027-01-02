// Copyright 2026 Leon Xia. MIT License.

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import {
  assert,
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
} from 'vitest';
import { openingFrame } from '../../../shared/opening';
import { images, seasonNow } from './conditions';
import { HeroBackground } from './hero-background';

describe('HeroBackground', () => {
  let component: HeroBackground;
  let fixture: ComponentFixture<HeroBackground>;

  const originalUrl = location.href;
  afterEach(() => {
    history.replaceState(null, '', originalUrl);
    vi.unstubAllGlobals();
  });
  beforeEach(async () => {
    vi.stubGlobal('matchMedia', () =>
      Object.assign(new EventTarget(), { matches: false })
    );
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ observed: 1 }))
    );
    const otherSeason = seasonNow() === 'Winter' ? 'summer' : 'winter';
    history.replaceState(
      null,
      '',
      '/?time=night&season=' +
        otherSeason +
        '&weather=rain&meteor=1&tv=1&render=8k&measure=1&diagnose=1'
    );

    await TestBed.configureTestingModule({
      imports: [HeroBackground],
    }).compileComponents();

    fixture = TestBed.createComponent(HeroBackground);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the fallback lanterns only on October 31 in Hong Kong', () => {
    const root: HTMLElement = fixture.nativeElement;
    const subject = fixture.componentInstance;
    subject['staticScene'].set(true);
    for (const [time, expected] of [
      ['2027-10-30T15:59:59Z', false],
      ['2027-10-30T16:00:00Z', true],
      ['2027-10-31T15:59:59Z', true],
      ['2027-10-31T16:00:00Z', false],
      ['2028-10-31T01:00:00Z', true],
    ] as const) {
      subject['now'].set(Date.parse(time));
      TestBed.tick();
      expect(!!root.querySelector('.porch-fallback'), time).toBe(expected);
    }
    subject['staticScene'].set(false);
    TestBed.tick();
    expect(root.querySelector('.porch-fallback')).toBeNull();
  });

  it('falls back to the same season and retries on the next light change', () => {
    const root: HTMLElement = fixture.nativeElement;
    const image = root.querySelector('picture img');
    assert.isNotNull(image);
    component['staticScene'].set(true);
    component['now'].set(Date.parse('2027-01-20T12:00:00Z'));
    TestBed.tick();
    expect(image.getAttribute('src')).toBe('/opening/winter-night.webp');
    image.dispatchEvent(new Event('error'));
    TestBed.tick();
    expect(image.getAttribute('src')).toBe(images.Winter);
    expect(image.classList.contains('emergency')).toBe(true);
    component['now'].update((time) => time + 15_000);
    TestBed.tick();
    expect(image.getAttribute('src')).toBe(images.Winter);
    component['now'].set(Date.parse('2027-01-21T04:30:00Z'));
    TestBed.tick();
    expect(image.getAttribute('src')).toBe('/opening/winter-noon.webp');
    expect(image.classList.contains('emergency')).toBe(false);
    component['now'].set(Date.parse('2027-03-01T00:00:00Z'));
    TestBed.tick();
    expect(image.getAttribute('src')).toMatch(/^\/opening\/spring-/);
  });

  it('keeps an opaque frame while the canvas owns the preview clock', () => {
    const root: HTMLElement = fixture.nativeElement;
    const image = root.querySelector('picture img');
    assert.instanceOf(image, HTMLImageElement);
    const initial = image.src;
    expect(image.style.opacity).toBe('');
    component['staticScene'].set(false);
    component['ready'].set(true);
    component['demo'].set({
      instant: Date.parse('2027-07-15T12:00:00+08:00'),
      shot: 0,
      weather: null,
    });
    TestBed.tick();
    expect(image.src).toBe(initial);
    expect(root.querySelector('canvas.visible')).toBeTruthy();
    component['ready'].set(false);
    component['staticScene'].set(true);
    TestBed.tick();
    expect(root.querySelector('canvas.visible')).toBeNull();
    expect(image.getAttribute('src')).toBe('/opening/summer-noon.webp');
  });

  it('reuses the response clock until the selected still loads and clears abandoned openings', () => {
    for (const loaded of [true, false]) {
      const layer = document.createElement('div');
      layer.id = 'hero-lcp';
      layer.dataset['instant'] = String(Date.parse('2027-04-01T04:00:00Z'));
      document.body.prepend(layer);
      const next = TestBed.createComponent(HeroBackground);
      try {
        next.componentInstance['staticScene'].set(false);
        next.detectChanges();
        const root: HTMLElement = next.nativeElement;
        const image = root.querySelector('picture img');
        assert.isNotNull(image);
        expect(image.getAttribute('src')).toBe('/opening/spring-noon.webp');
        expect(layer.isConnected).toBe(true);
        if (loaded) {
          image.dispatchEvent(new Event('load'));
          expect(layer.isConnected).toBe(false);
        }
      } finally {
        next.destroy();
      }
      expect(layer.isConnected).toBe(false);
    }
  });

  it('should have background image', () => {
    const compiled: HTMLElement = fixture.nativeElement;
    const image = compiled.querySelector('.hero-background__image');
    expect(image).toBeTruthy();
  });

  it('keeps observations and the preview out of the page until X', async () => {
    const root: HTMLElement = fixture.nativeElement;
    const hidden = (): void => {
      expect(
        root.querySelector(
          'button, #observations, app-scene-preview, #presets, app-weather-icon, input, .controls, .seasons, .clock, pre'
        )
      ).toBeNull();
    };
    hidden();
    expect(root.querySelector('picture img')?.getAttribute('src')).toBe(
      openingFrame(component['now'](), false)
    );
    for (const close of ['x', 'Escape']) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'X' }));
      await fixture.whenStable();
      const weather = root.querySelector('button.weather');
      assert.isNotNull(weather);
      expect(weather.textContent?.trim()).toBe('');
      expect(weather.getAttribute('aria-label')).toContain(
        'Hong Kong weather details'
      );
      expect(weather.getAttribute('popovertarget')).toBe('observations');
      expect(root.querySelector('#observations')?.textContent).toContain(
        'Live weather'
      );
      expect(weather.querySelector('svg[aria-hidden="true"]')).toBeTruthy();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: close }));
      await fixture.whenStable();
      hidden();
    }
  });

  it('toggles the demo with X only and resets when dismissed', () => {
    const root: HTMLElement = fixture.nativeElement;
    const press = (key: string, mods: KeyboardEventInit = {}): void => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key, ...mods }));
      TestBed.tick();
    };
    const open = (): boolean =>
      root.querySelector('.hero-background.demo') !== null;
    press('x', { ctrlKey: true });
    press('X', { metaKey: true });
    press('x', { altKey: true });
    press('x', { isComposing: true });
    press('x', { repeat: true });
    expect(open()).toBe(false);
    press('X');
    expect(open()).toBe(true);
    press('x', { repeat: true });
    expect(open()).toBe(true);
    press('x');
    expect(open()).toBe(false);
    press('x');
    press('Escape');
    expect(open()).toBe(false);
  });

  it('leaves typing and month selection alone and lets the time slider dismiss the preview', () => {
    const root: HTMLElement = fixture.nativeElement;
    const key = (tag: string, name: string, type?: string): void => {
      const target = document.createElement(tag);
      if (type) {
        target.setAttribute('type', type);
      }
      root.append(target);
      try {
        target.dispatchEvent(
          new KeyboardEvent('keydown', { key: name, bubbles: true })
        );
      } finally {
        target.remove();
      }
      TestBed.tick();
    };
    for (const tag of ['input', 'select', 'textarea']) {
      key(tag, 'x');
      expect(component['previewOpen']()).toBe(false);
    }
    key('button', 'x');
    key('select', 'x');
    expect(component['previewOpen']()).toBe(true);
    key('input', 'x', 'range');
    expect(component['previewOpen']()).toBe(false);
    key('button', 'x');
    key('select', 'Escape');
    expect(component['previewOpen']()).toBe(false);
  });

  it('leaves only the greeting in the lower left', () => {
    const compiled: HTMLElement = fixture.nativeElement;
    const slogan = compiled.querySelector('.hero-background__slogan-text');
    expect(slogan?.textContent).toBe('Hi');
    expect(compiled.querySelector('.greeting')?.textContent?.trim()).toBe('Hi');
    expect(compiled.querySelector('a[href="/projects"]')).toBeNull();
  });
});
