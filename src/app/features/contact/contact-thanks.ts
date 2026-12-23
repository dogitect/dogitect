// Copyright 2026 Leon Xia. MIT License.

import { Component, inject } from '@angular/core';
import { Seo } from '../../core/seo';

/** Confirmation shown after the Worker accepts a contact message. */
@Component({
  selector: 'app-contact-thanks',
  templateUrl: './contact-thanks.html',
  styleUrl: './contact-thanks.scss',
})
export class ContactThanks {
  constructor() {
    inject(Seo).setPageSeo('contactThanks');
  }
}
