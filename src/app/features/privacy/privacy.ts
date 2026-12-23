// Copyright 2026 Leon Xia. MIT License.

import { Component, inject } from '@angular/core';
import { Seo } from '../../core/seo';

/** Explains how DOGITECT handles visits and contact requests. */
@Component({
  selector: 'app-privacy',
  templateUrl: './privacy.html',
})
export class Privacy {
  constructor() {
    inject(Seo).setPageSeo('privacy');
  }
}
