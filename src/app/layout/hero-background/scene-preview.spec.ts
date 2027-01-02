// Copyright 2027 Leon Xia. MIT License.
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
import { ScenePreview, type Demo } from './scene-preview';

describe('optional X demonstration', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () =>
      Object.assign(new EventTarget(), { matches: false })
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps the sunset tied to the date and never starts a loop', () => {
    const fixture = TestBed.createComponent(ScenePreview);
    const root: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('ready', true);
    fixture.componentRef.setInput(
      'now',
      Date.parse('2027-01-02T21:00:00+08:00')
    );
    const history: Demo[] = [];
    fixture.componentInstance.changed.subscribe((state) => history.push(state));
    TestBed.tick();
    const tap = (name: string): void => {
      const button = Array.from(root.querySelectorAll('button')).find((el) =>
        el.textContent?.trim().startsWith(name)
      );
      assert.isDefined(button);
      button.click();
      TestBed.tick();
    };
    expect(history.at(-1)?.instant).toBeNull();
    expect(root.textContent).not.toContain('TV loop');
    expect(root.querySelectorAll('option')).toHaveLength(12);
    tap('Sunset');
    tap('Summer');
    expect(history.at(-1)?.instant).toBe(
      Date.parse('2027-06-21T19:10:00+08:00')
    );
    expect(root.textContent).toContain('Sunrise 64°');
    expect(root.textContent).toContain('296°');
    tap('Winter');
    expect(history.at(-1)?.instant).toBe(
      Date.parse('2027-12-22T17:45:00+08:00')
    );
    expect(root.textContent).toContain('Sunrise 115°');
    expect(root.textContent).toContain('245°');
    tap('Thunderstorm');
    expect(history.at(-1)?.weather?.sky.thunder).toBe(1);
    expect(history.at(-1)?.instant).toBe(
      Date.parse('2027-12-22T17:45:00+08:00')
    );
    tap('Live');
    expect(history.at(-1)?.weather).toBeNull();
    const live = root.querySelector<HTMLButtonElement>('.clock button');
    assert.isNotNull(live);
    live.click();
    TestBed.tick();
    expect(history.at(-1)?.instant).toBeNull();
  });

  it('previews October 31 in the Hong Kong year and preserves the date while scrubbing', () => {
    const fixture = TestBed.createComponent(ScenePreview);
    const root: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('ready', true);
    fixture.componentRef.setInput('now', Date.parse('2026-12-31T16:01:00Z'));
    let current: Demo | undefined;
    fixture.componentInstance.changed.subscribe((demo) => (current = demo));
    TestBed.tick();
    const button = (name: string): HTMLButtonElement => {
      const entry = Array.from(root.querySelectorAll('button')).find((el) =>
        el.textContent?.trim().startsWith(name)
      );
      assert.isDefined(entry);
      return entry;
    };
    const tap = (name: string): void => {
      button(name).click();
      TestBed.tick();
    };
    const at = (time: string): void => {
      expect(current?.instant).toBe(
        Date.parse('2027-10-31T' + time + ':00+08:00')
      );
      expect(button('Halloween').getAttribute('aria-pressed')).toBe('true');
    };
    tap('Thunderstorm');
    tap('Halloween');
    at('19:30');
    expect(current?.weather?.name).toBe('Thunderstorm');
    tap('Sunrise');
    at('06:27');
    tap('Sunset');
    at('17:47');
    const timeline = root.querySelector('input');
    assert.isNotNull(timeline);
    timeline.valueAsNumber = 12 * 60;
    timeline.dispatchEvent(new Event('input'));
    TestBed.tick();
    at('12:00');
    const months = root.querySelector('select');
    assert.isNotNull(months);
    months.selectedIndex = 9;
    months.dispatchEvent(new Event('change'));
    TestBed.tick();
    expect(current?.instant).toBe(Date.parse('2027-10-21T12:00:00+08:00'));
    expect(button('Halloween').getAttribute('aria-pressed')).toBe('false');
    tap('Halloween');
    const live = root.querySelector<HTMLButtonElement>('.clock button');
    assert.isNotNull(live);
    live.click();
    TestBed.tick();
    expect(current?.instant).toBeNull();
    expect(button('Halloween').getAttribute('aria-pressed')).toBe('false');
  });
});
