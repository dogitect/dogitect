// Copyright 2026 Leon Xia. MIT License.

import { TestBed } from '@angular/core/testing';
import { DestroyRef } from '@angular/core';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { watchMedia } from './watch-media';

describe('solution media queries', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('defaults to desktop when media queries are unavailable', () => {
    expect(
      watchMedia('(max-width: 767.98px)', null, TestBed.inject(DestroyRef))()
    ).toBe(false);
  });

  it('follows phone changes only while the view is mounted', () => {
    const media = Object.assign(new EventTarget(), { matches: false });
    const query = vi.fn(() => media);
    vi.stubGlobal('matchMedia', query);
    const phone = watchMedia(
      '(max-width: 767.98px)',
      window,
      TestBed.inject(DestroyRef)
    );
    expect(query).toHaveBeenCalledWith('(max-width: 767.98px)');
    expect(phone()).toBe(false);
    media.dispatchEvent(Object.assign(new Event('change'), { matches: true }));
    expect(phone()).toBe(true);
    TestBed.resetTestingModule();
    media.dispatchEvent(Object.assign(new Event('change'), { matches: false }));
    expect(phone()).toBe(true);
  });
});
