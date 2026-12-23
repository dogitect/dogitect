// Copyright 2026 Leon Xia. MIT License.

import { ASSETS_ORIGIN } from '../shared/images';

/** Fetch full-size originals from the production asset origin. */
export const environment: { readonly imageOrigin: string } = {
  imageOrigin: ASSETS_ORIGIN,
};
