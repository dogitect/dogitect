// Copyright 2026 Leon Xia. MIT License.

import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  provideHttpClientTesting,
  HttpTestingController,
} from '@angular/common/http/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { SolutionsStore } from './solutions-store';

describe('SolutionsStore', () => {
  let store: SolutionsStore;
  let http: HttpTestingController;

  const workAgent = {
    slug: 'ai-work-agent',
    title: 'Agentic Workflow Automation',
    subtitle: 'AI agents for enterprise workflows.',
    description: 'Coordinate tasks across business tools.',
    imagePath: 'images/solutions/ai-work-agent.avif',
  };

  const landingZone = {
    slug: 'landing-zone',
    title: 'Landing Zone',
    subtitle: 'A second solution',
    description: 'Another selected solution.',
    imagePath: 'images/solutions/landing-zone.avif',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        SolutionsStore,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    store = TestBed.inject(SolutionsStore);
    http = TestBed.inject(HttpTestingController);
    TestBed.tick();
  });

  afterEach(() => {
    http.verify();
  });

  it('loads cases in authored order', async () => {
    expect(store.loading()).toBe(true);

    http
      .expectOne('content/solutions/cases.json')
      .flush([workAgent, landingZone]);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(store.loading()).toBe(false);
    expect(store.loadError()).toBeNull();
    expect(store.cases.value()).toEqual([workAgent, landingZone]);
  });

  it('reports an error when cases.json fails', async () => {
    http
      .expectOne('content/solutions/cases.json')
      .flush('nope', { status: 500, statusText: 'Server Error' });
    await TestBed.inject(ApplicationRef).whenStable();

    expect(store.loading()).toBe(false);
    expect(store.loadError()).toBe('Could not load solutions.');
    expect(store.cases.hasValue()).toBe(false);
  });

  it('does not request cases.json again after it resolves', async () => {
    http.expectOne('content/solutions/cases.json').flush([]);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(store.cases.value()).toEqual([]);
    http.expectNone('content/solutions/cases.json');
  });
});
