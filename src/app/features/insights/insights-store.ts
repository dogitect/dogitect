// Copyright 2026 Leon Xia. MIT License.

/**
 * @fileoverview Loads the prebuilt insight cases from `index.json`.
 * Case order and text are compiled from `content/insights` before the app builds.
 */

import { httpResource, type HttpResourceRef } from '@angular/common/http';
import {
  type Signal,
  computed,
  effect,
  isDevMode,
  Service,
} from '@angular/core';
import { isInsightCase, type InsightCase } from '../../../shared/content';

const CASES_URL = 'content/insights/index.json';
const LOAD_ERROR = 'Could not load insights.';

/** Cached insight cases for the Insights page. */
@Service()
export class InsightsStore {
  /** Cases in authored order. */
  readonly cases: HttpResourceRef<readonly InsightCase[]> = httpResource<
    readonly InsightCase[]
  >(() => CASES_URL, {
    defaultValue: [],
    parse: (value: unknown): readonly InsightCase[] => {
      if (!Array.isArray(value) || !value.every(isInsightCase)) {
        throw new Error('Invalid insights');
      }
      return value;
    },
  });

  /** User-facing load failure, or `null` while the list is usable. */
  readonly loadError: Signal<string | null> = computed(() =>
    this.cases.error() ? LOAD_ERROR : null
  );

  /** True until the case list has settled. */
  readonly loading: Signal<boolean> = computed(() => {
    if (this.loadError()) {
      return false;
    }
    const status = this.cases.status();
    return status === 'idle' || status === 'loading' || status === 'reloading';
  });

  constructor() {
    effect(() => {
      const error = this.cases.error();
      if (error && isDevMode()) {
        console.warn('InsightsStore: Failed to load cases', error);
      }
    });
  }

  /** Fetch a fresh case list after a failed request. */
  retry(): void {
    this.cases.reload();
  }
}
