// Copyright 2027 Leon Xia. MIT License.

import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { INSIGHTS, type Insight } from '../../../shared/insights';
import { Seo } from '../../core/seo';

@Component({
  imports: [DatePipe, RouterLink],
  selector: 'app-insights',
  styleUrl: './insights.scss',
  templateUrl: './insights.html',
})
export class Insights {
  protected readonly reports: readonly Insight[] = INSIGHTS;

  constructor() {
    inject(Seo).setPageSeo('insights');
  }
}
