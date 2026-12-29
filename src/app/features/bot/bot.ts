// Copyright 2026 Leon Xia. MIT License.

import { Component, inject } from '@angular/core';
import { Seo } from '../../core/seo';

@Component({
  selector: 'app-bot',
  styleUrl: './bot.scss',
  templateUrl: './bot.html',
})
export class Bot {
  constructor() {
    inject(Seo).setPageSeo('bot');
  }
}
