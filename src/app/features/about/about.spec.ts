// Copyright 2027 Leon Xia. MIT License.

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect, beforeEach } from 'vitest';
import { About } from './about';
import { Services } from './services';

describe('About and services', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('introduces Leon in two paragraphs without secondary actions', async () => {
    const fixture = TestBed.createComponent(About);
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('h1')?.textContent).toBe('Leon Xia');
    expect(host.querySelector('.lead')?.textContent).toContain(
      'AI & Cloud Solutions Architect'
    );
    expect(host.querySelectorAll('p')).toHaveLength(2);
    expect(host.querySelector('nav, a')).toBeNull();
    expect(document.title).toBe('About | DOGITECT');
  });

  it('keeps both services, About and Contact accessible from the services page', async () => {
    const fixture = TestBed.createComponent(Services);
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('h1')?.textContent).toBe('Services');
    expect(
      Array.from(host.querySelectorAll('h2'), (h) => h.textContent)
    ).toEqual(['AI architecture', 'Cloud design reviews']);
    expect(
      Array.from(host.querySelectorAll('nav a'), (a) => a.getAttribute('href'))
    ).toEqual(['/about', '/contact']);
    expect(document.title).toBe('Services | DOGITECT');
  });
});
