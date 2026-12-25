// Copyright 2026 Leon Xia. MIT License.

import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  provideHttpClientTesting,
  HttpTestingController,
} from '@angular/common/http/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { InsightsStore } from './insights-store';

describe('InsightsStore', () => {
  let store: InsightsStore;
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
    subtitle: 'A second insight',
    description: 'Another selected insight.',
    imagePath: 'images/solutions/landing-zone.avif',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        InsightsStore,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    store = TestBed.inject(InsightsStore);
    http = TestBed.inject(HttpTestingController);
    TestBed.tick();
  });

  afterEach(() => {
    http.verify();
  });

  it('loads cases in authored order', async () => {
    expect(store.loading()).toBe(true);

    http
      .expectOne('content/insights/index.json')
      .flush([workAgent, landingZone]);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(store.loading()).toBe(false);
    expect(store.loadError()).toBeNull();
    expect(store.cases.value()).toEqual([workAgent, landingZone]);
  });

  it('reports an error when index.json fails', async () => {
    http
      .expectOne('content/insights/index.json')
      .flush('nope', { status: 500, statusText: 'Server Error' });
    await TestBed.inject(ApplicationRef).whenStable();

    expect(store.loading()).toBe(false);
    expect(store.loadError()).toBe('Could not load insights.');
    expect(store.cases.hasValue()).toBe(false);
  });

  it('does not request index.json again after it resolves', async () => {
    http.expectOne('content/insights/index.json').flush([]);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(store.cases.value()).toEqual([]);
    http.expectNone('content/insights/index.json');
  });
});
