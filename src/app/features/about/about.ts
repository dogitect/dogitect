// Copyright 2027 Leon Xia. MIT License.
import { Component, inject } from '@angular/core';
import { Seo } from '../../core/seo';

@Component({
  selector: 'app-about',
  templateUrl: './about.html',
  styleUrl: './about.scss',
})
export class About {
  constructor() {
    inject(Seo).setPageSeo('about');
  }
}
