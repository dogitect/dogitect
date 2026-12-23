// Copyright 2026 Leon Xia. MIT License.

import { DOCUMENT } from '@angular/common';
import { inject, InjectionToken } from '@angular/core';
import { readSiteData, type SiteData } from '../../shared/site-data';

/** A component rendered without the site shell uses original image URLs. */
export const SITE_DATA: InjectionToken<SiteData> = new InjectionToken<SiteData>(
  'Site data',
  {
    factory: () => {
      const script = inject(DOCUMENT).getElementById('site-data');
      return script
        ? readSiteData(script.textContent)
        : { images: {}, sizes: {}, solutions: [] };
    },
  }
);
