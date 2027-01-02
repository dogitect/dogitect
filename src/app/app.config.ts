// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Application-wide DI configuration. */

import type { ApplicationConfig } from '@angular/core';
import { provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

import { routes } from './app.routes';

/** Application configuration with all required providers. */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding({ queryParams: false }),
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: ({ transition, from, to }) => {
          if (
            (from.firstChild?.routeConfig === to.firstChild?.routeConfig &&
              (to.firstChild?.routeConfig?.path === '' ||
                from.firstChild?.url.join('/') ===
                  to.firstChild?.url.join('/'))) ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ) {
            // A skipped transition rejects ready, which the development router
            // reports as an error. Let the browser finish it without animation.
            if (transition.types) {
              transition.types.add('instant');
            } else {
              transition.skipTransition();
            }
            return;
          }
        },
      }),
      withInMemoryScrolling({
        scrollPositionRestoration: 'enabled',
        anchorScrolling: 'disabled',
      })
    ),
    provideHttpClient(),
  ],
};
