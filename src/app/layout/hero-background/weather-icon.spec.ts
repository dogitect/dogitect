// Copyright 2027 Leon Xia. MIT License.
import { TestBed } from '@angular/core/testing';
import { assert, describe, expect, it } from 'vitest';
import { weatherAt } from './weather-reading';
import { WeatherIcon } from './weather-icon';

describe('HKO weather symbol', () => {
  const codes = [
    50, 51, 52, 53, 54, 60, 61, 62, 63, 64, 65, 70, 71, 72, 73, 74, 75, 76, 77,
    80, 81, 82, 83, 84, 85, 90, 91, 92, 93,
  ];

  it('renders every reported icon with a useful label and visible paths', () => {
    const fixture = TestBed.createComponent(WeatherIcon);
    const host: HTMLElement = fixture.nativeElement;
    const symbols = new Set<string>();
    for (const raw of codes) {
      const night = raw >= 70 && raw <= 77;
      const { code, label } = weatherAt(raw, night);
      expect(code).toBe(raw);
      expect(label).not.toContain('unavailable');
      fixture.componentRef.setInput('code', code);
      fixture.componentRef.setInput('night', night);
      TestBed.tick();
      const svg = host.querySelector('svg');
      assert.isNotNull(svg);
      expect(svg.querySelector('path')).toBeTruthy();
      symbols.add(svg.innerHTML);
    }
    expect(symbols.size).toBe(29);
  });

  it('has no sun after sunset or moon after sunrise during a delayed observation', () => {
    const fixture = TestBed.createComponent(WeatherIcon);
    const host: HTMLElement = fixture.nativeElement;
    for (const raw of codes) {
      for (const night of [true, false]) {
        const state = weatherAt(raw, night);
        fixture.componentRef.setInput('code', state.code);
        fixture.componentRef.setInput('night', night);
        TestBed.tick();
        const hidden = night ? 'wx-day' : 'wx-pearl';
        expect(host.querySelector('[fill="url(#' + hidden + ')"]')).toBeNull();
      }
    }
    expect(weatherAt(50, true).label).toBe('Clear');
    expect(weatherAt(77, false).code).toBe(51);
    expect(weatherAt(65, true).label).toBe('Thunderstorms');
  });

  it('does not show sunshine or moonlight without an observation', () => {
    for (const code of [null, undefined, 59, 66, 94, 0]) {
      for (const night of [false, true]) {
        expect(weatherAt(code, night)).toEqual({
          code: 0,
          label: 'Sky unavailable',
        });
      }
    }
  });
});
