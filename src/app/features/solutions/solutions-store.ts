// Copyright 2026 Leon Xia. MIT License.

/**
 * @fileoverview Loads the prebuilt solution cases from `cases.json`.
 * Case order and text are compiled from `content/solutions` before the app builds.
 */

import { httpResource, type HttpResourceRef } from '@angular/common/http';
import {
  type Signal,
  computed,
  effect,
  isDevMode,
  Service,
} from '@angular/core';
import { isSolutionCase, type SolutionCase } from '../../../shared/content';

const CASES_URL = 'content/solutions/cases.json';
const LOAD_ERROR = 'Could not load solutions.';

/** Cached solution cases for the Solutions page. */
@Service()
export class SolutionsStore {
  /** Cases in authored order. */
  readonly cases: HttpResourceRef<readonly SolutionCase[]> = httpResource<
    readonly SolutionCase[]
  >(() => CASES_URL, {
    defaultValue: [],
    parse: (value: unknown): readonly SolutionCase[] => {
      if (!Array.isArray(value) || !value.every(isSolutionCase)) {
        throw new Error('Invalid solutions');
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
        console.warn('SolutionsStore: Failed to load cases', error);
      }
    });
  }

  /** Fetch a fresh case list after a failed request. */
  retry(): void {
    this.cases.reload();
  }
}
