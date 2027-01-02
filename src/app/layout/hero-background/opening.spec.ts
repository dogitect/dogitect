// Copyright 2027 Leon Xia. MIT License.
import { describe, expect, it } from 'vitest';
import { sunlight } from './light';
import { openingFrame, openingPhase } from '../../../shared/opening';

describe('Hong Kong opening frame', () => {
  it('changes season at local midnight and only varies the crop by aspect', () => {
    const march = Date.parse('2027-02-28T16:00:00Z');
    expect(openingFrame(march - 1, false)).toBe('/opening/winter-night.webp');
    expect(openingFrame(march, false)).toBe('/opening/spring-night.webp');
    expect(openingFrame(march, true)).toBe(
      '/opening/spring-night-portrait.webp'
    );
  });
  it('follows both solar events in each season, including calculated dates', () => {
    for (const date of [
      '2027-01-15',
      '2027-04-15',
      '2027-07-15',
      '2027-10-15',
      '2028-03-16',
    ]) {
      const day = sunlight(Date.parse(date + 'T12:00:00+08:00'));
      for (const [time, names] of [
        [day.rise, ['night', 'first', 'dawn', 'early', 'am']],
        [day.set, ['night', 'last', 'dusk', 'late', 'pm']],
      ] as const) {
        const event = Date.parse(date + 'T' + time + ':00+08:00');
        const phases = [-50, -14, 14, 55, 155].map((delta) =>
          openingPhase(
            sunlight(event + (time === day.rise ? 1 : -1) * delta * 60000)
          )
        );
        expect(phases).toEqual(names);
      }
      expect(openingPhase(day)).toBe('noon');
    }
  });
});
