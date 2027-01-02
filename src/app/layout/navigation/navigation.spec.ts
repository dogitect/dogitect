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

  it('renders the six main destinations in the shared menu', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const navLinks = compiled.querySelectorAll(
      '.navigation__item .navigation__link'
    );
    expect(navLinks.length).toBe(6);
    expect(compiled.querySelectorAll('.navigation__toggle-line')).toHaveLength(
      3
    );
  });

  it('should have correct navigation items', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const navLinks = compiled.querySelectorAll(
      '.navigation__item .navigation__link'
    );
    const items = Array.from(navLinks, (link) => [
      link.firstChild?.textContent?.trim(),
      link.getAttribute('href'),
    ]);

    expect(compiled.querySelector('[href="/services"]')).toBeNull();
    const profile = compiled.querySelector<HTMLAnchorElement>('.extra a');
    expect(profile?.href).toBe('https://github.com/dogitect');
    expect(profile?.target).toBe('_blank');
    expect(profile?.relList.contains('noopener')).toBe(true);
    expect(profile?.relList.contains('noreferrer')).toBe(true);
    expect(items).toEqual([
      ['Overview', '/'],
      ['Projects', '/projects'],
      ['Insights', '/insights'],
      ['Blog', '/blog'],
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
    toggle.focus();
    expect(document.activeElement).toBe(toggle);
    toggle.click();
    await fixture.whenStable();

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const firstLink = menu.querySelector('a');
    assert.isNotNull(firstLink);
    firstLink.focus();
    expect(document.activeElement).toBe(firstLink);
    firstLink.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    );
    await fixture.whenStable();

    expect(menu.hidden).toBe(true);
    expect(document.activeElement).toBe(toggle);
  });
});
