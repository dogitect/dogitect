// Copyright 2027 Leon Xia. MIT License.

import { OptimizedImage } from '../../shared/optimized-image/optimized-image';
import { httpResource } from '@angular/common/http';
import {
  Component,
  computed,
  effect,
  inject,
  input,
  isDevMode,
  type InputSignal,
  type Signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import products from '../../../../content/projects/projects.json';
import { isBlogCard, type BlogCard } from '../../../shared/blog';
import { PROJECTS, type ProjectDetail } from '../../../shared/project-details';
import { PROJECT_NOTES, type ProjectNote } from '../../../shared/project-notes';
import { Seo } from '../../core/seo';
import { NotFoundView } from '../../shared/not-found-view/not-found-view';

interface ProjectPage extends ProjectDetail {
  readonly index: number;
  readonly note: ProjectNote;
  readonly next: ProjectDetail;
  readonly website?: string;
  readonly status?: string;
}

@Component({
  imports: [RouterLink, OptimizedImage, NotFoundView],
  selector: 'app-project',
  styleUrl: './project.scss',
  templateUrl: './project.html',
})
export class Project {
  readonly slug: InputSignal<string> = input.required<string>();
  private readonly seo = inject(Seo);
  protected readonly total: number = PROJECTS.length;
  protected readonly project: Signal<ProjectPage | undefined> = computed(() => {
    const index = PROJECTS.findIndex((entry) => entry.slug === this.slug());
    const project = PROJECTS[index];
    if (!project) {
      return undefined;
    }
    const product = products.find((entry) => entry.title === project.name);
    return {
      ...project,
      index,
      note: PROJECT_NOTES[project.slug],
      next: PROJECTS[(index + 1) % this.total],
      website: project.slug === 'etra' ? undefined : product?.url,
      status: product?.status,
    };
  });

  // Reusing the detail route should not reload the same blog index on each step.
  private readonly canReadNotes = computed(() => this.project() !== undefined);

  // An unavailable Blog must never prevent a project from opening.
  private readonly posts = httpResource<readonly BlogCard[]>(
    () =>
      this.canReadNotes()
        ? { url: 'content/blog/index.json', cache: 'no-cache' }
        : undefined,
    {
      parse: (data: unknown): readonly BlogCard[] => {
        if (!Array.isArray(data) || !data.every(isBlogCard)) {
          throw new Error('Invalid Blog index');
        }
        return data.filter((post) => !post.draft || isDevMode());
      },
    }
  );
  protected readonly related: Signal<BlogCard | undefined> = computed(() =>
    this.posts.hasValue()
      ? this.posts
          .value()
          .find((post) =>
            post.categories.some((label) => label.toLowerCase() === this.slug())
          )
      : undefined
  );

  constructor() {
    effect(() => this.seo.setProjectSeo(this.slug()));
  }
}
