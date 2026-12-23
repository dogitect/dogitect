// Copyright 2026 Leon Xia. MIT License.

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Insights } from './insights';

describe('Insights', () => {
  let fixture: ComponentFixture<Insights>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Insights],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Insights);
    http = TestBed.inject(HttpTestingController);
    TestBed.tick();
  });

  afterEach(() => {
    http.verify();
  });

  it('shows a Draft mark when the index includes a draft', async () => {
    expect(fixture.nativeElement.textContent).toContain('Loading insights.');

    http.expectOne('content/insights/index.json').flush([
      {
        slug: 'hello-world',
        title: 'Hello world',
        description: 'A draft note kept off the published site.',
        date: '2026-01-01',
        categories: ['Hello'],
        draft: true,
      },
    ]);
    await fixture.whenStable();

    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('h1')?.textContent).toBe('Insights');
    expect(host.querySelector('a')?.getAttribute('href')).toBe(
      '/insights/hello-world'
    );
    const text = host.textContent ?? '';
    expect(text).toContain('Hello world');
    expect(text).toContain('Draft');
    expect(text).toContain('Jan 2026');
    expect(text).not.toContain('Loading insights.');
  });

  it('shows an error when the index fails', async () => {
    http
      .expectOne('content/insights/index.json')
      .flush('nope', { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Could not load insights.');
    expect(text).not.toContain('Loading insights.');
  });
});
