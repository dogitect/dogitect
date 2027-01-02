// Copyright 2027 Leon Xia. MIT License.

/** These projects also have editorial pages. The catalogue contains all external links. */
export interface ProjectDetail {
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  readonly artwork: string;
}

export const PROJECTS: readonly ProjectDetail[] = [
  {
    slug: 'etra',
    name: 'Etra',
    description: 'Desktop components, canvases and diagrams for Angular.',
    artwork: 'images/projects/etra.avif',
  },
  {
    slug: 'arcus',
    name: 'Arcus',
    description: 'Design AI and cloud architecture diagrams.',
    artwork: 'images/projects/arcus.avif',
  },
  {
    slug: 'krios',
    name: 'Krios',
    description: 'Compare service latency across two clouds.',
    artwork: 'images/projects/krios.avif',
  },
  {
    slug: 'serio',
    name: 'Serio',
    description: 'Review changes to documentation and product websites.',
    artwork: 'images/projects/serio.avif',
  },
  {
    slug: 'pinax',
    name: 'Pinax',
    description: 'Organise and find images in a visual asset library.',
    artwork: 'images/projects/pinax.avif',
  },
  {
    slug: 'rune',
    name: 'Rune',
    description: 'Bring voice notes, writing and sketches into one workspace.',
    artwork: 'images/projects/rune.avif',
  },
];
