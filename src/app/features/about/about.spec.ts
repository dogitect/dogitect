// Copyright 2026 Leon Xia. MIT License.

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { About } from './about';

describe('About', () => {
  let fixture: ComponentFixture<About>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [About],
    }).compileComponents();

    fixture = TestBed.createComponent(About);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should show the introduction', () => {
    const heading = fixture.nativeElement.querySelector('.about__title');
    expect(heading?.getAttribute('aria-label')).toBe("Hi, I'm Leon Xia");
    expect(heading?.querySelector('[aria-hidden="true"]')?.textContent).toBe(
      "Hi, I'm Leon Xia"
    );
    expect(heading?.textContent).toBe("Hi, I'm Leon Xia");
  });

  it('should size the about photograph for its full cover width', () => {
    const image = fixture.nativeElement.querySelector('img');
    expect(image?.getAttribute('src')).toContain('images/about.avif');
    expect(image?.getAttribute('sizes')).toBe('max(100vw, 177.7dvh)');
  });
});
