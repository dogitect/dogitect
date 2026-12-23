// Copyright 2026 Leon Xia. MIT License.

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { assert, describe, it, expect, beforeEach } from 'vitest';
import { Navigation } from './navigation';

describe('Navigation', () => {
  let component: Navigation;
  let fixture: ComponentFixture<Navigation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Navigation],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Navigation);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render navigation links on desktop', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const navLinks = compiled.querySelectorAll('.navigation__link');
    expect(navLinks.length).toBe(6);
  });

  it('should have correct navigation items', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const navLinks = compiled.querySelectorAll('.navigation__link');
    const items = Array.from(navLinks, (link) => [
      link.textContent?.trim(),
      link.getAttribute('href'),
    ]);

    expect(items).toEqual([
      ['Overview', '/'],
      ['Solutions', '/solutions'],
      ['Projects', '/projects'],
      ['Insights', '/insights'],
      ['About', '/about'],
      ['Contact', '/contact'],
    ]);
  });

  it('closes the fallback navigation on Escape and restores focus', async () => {
    const host = fixture.nativeElement as HTMLElement;
    const toggle = host.querySelector<HTMLButtonElement>('.navigation__toggle');
    const menu = host.querySelector<HTMLElement>('#main-navigation');
    assert.isNotNull(toggle);
    assert.isNotNull(menu);
    toggle.click();
    await fixture.whenStable();

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const firstLink = menu.querySelector('a');
    assert.isNotNull(firstLink);
    firstLink.focus();
    firstLink.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    );
    await fixture.whenStable();

    expect(menu.hidden).toBe(true);
    expect(document.activeElement).toBe(toggle);
  });
});
