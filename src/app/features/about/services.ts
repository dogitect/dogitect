// Copyright 2027 Leon Xia. MIT License.
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Seo } from '../../core/seo';

@Component({
  imports: [RouterLink],
  selector: 'app-services',
  templateUrl: './services.html',
  styleUrl: './about.scss',
})
export class Services {
  constructor() {
    inject(Seo).setPageSeo('services');
  }
}
