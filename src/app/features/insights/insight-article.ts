// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview One article loaded from prebuilt JSON. */

import { HttpErrorResponse, httpResource } from '@angular/common/http';
import {
  type InputSignal,
  type Signal,
  Component,
  computed,
  effect,
  inject,
  input,
} from '@angular/core';
import type { SafeResourceUrl } from '@angular/platform-browser';
import { DomSanitizer } from '@angular/platform-browser';
import {
  isContentSlug,
  isInsightFile,
  type InsightFile,
} from '../../../shared/content';
import { STATIC_PAGES } from '../../../shared/seo';
import { Seo } from '../../core/seo';
import { NotFoundView } from '../../shared/not-found-view/not-found-view';
import { OptimizedImage } from '../../shared/optimized-image/optimized-image';
import { ArticleProse } from '../../shared/article-prose/article-prose';

const FIGMA_EMBED_ORIGIN = 'https://embed.figma.com';
const FIGMA_EMBED_PATH =
  /^\/(design|slides|board|proto|make|site)\/[a-zA-Z0-9]+\/?$/;

type RenderBlock =
  | { readonly type: 'html'; readonly track: string; readonly html: string }
  | {
      readonly type: 'image';
      readonly track: string;
      readonly path: string;
      readonly alt: string;
    }
  | {
      readonly type: 'figma';
      readonly track: string;
      readonly src: SafeResourceUrl;
      readonly title: string;
    };

type ArticlePhase = 'waiting' | 'missing' | 'failed' | 'ready';

/** Reading view for one article. */
@Component({
  selector: 'app-insight-article',
  templateUrl: './insight-article.html',
  styleUrl: './insight-article.scss',
  imports: [ArticleProse, OptimizedImage, NotFoundView],
})
export class InsightArticle {
  private readonly seo = inject(Seo);
  private readonly sanitizer = inject(DomSanitizer);
  /** Route param. Undefined until the router binds it. */
  protected readonly slug: InputSignal<string | undefined> = input<
    string | undefined
  >();

  protected readonly articlePath: Signal<string> = computed(
    () => STATIC_PAGES.insights.path + '/' + this.slug()
  );

  private readonly article = httpResource<InsightFile>(
    () => {
      const slug = this.slug();
      if (!isContentSlug(slug)) {
        return undefined;
      }
      return `content/insights/${slug}.json`;
    },
    {
      parse: (value: unknown): InsightFile => {
        if (!isInsightFile(value) || value.slug !== this.slug()) {
          throw new Error('Invalid article');
        }
        return value;
      },
    }
  );

  /** Waiting keeps the previous note from flashing a 404 during navigation. */
  protected readonly phase: Signal<ArticlePhase> = computed(
    (): ArticlePhase => {
      const slug = this.slug();
      if (slug === undefined) {
        return 'waiting';
      }
      if (!isContentSlug(slug)) {
        return 'missing';
      }
      const status = this.article.status();
      if (status === 'error') {
        const error = this.article.error();
        return error instanceof HttpErrorResponse && error.status === 404
          ? 'missing'
          : 'failed';
      }
      if (status === 'resolved' || status === 'local') {
        return 'ready';
      }
      return 'waiting';
    }
  );

  /** Render blocks for the resolved article. Empty until then. */
  protected readonly blocks: Signal<readonly RenderBlock[]> = computed(
    (): readonly RenderBlock[] => {
      if (this.phase() !== 'ready' || !this.article.hasValue()) {
        return [];
      }
      return this.renderBlocks(this.article.value());
    }
  );

  constructor() {
    effect(() => {
      const phase = this.phase();
      if (phase === 'ready' && this.article.hasValue()) {
        this.seo.setInsightArticleSeo(this.article.value());
        return;
      }
      if (phase === 'missing') {
        this.seo.setPageSeo('notFound');
      }
    });
  }

  protected retry(): void {
    this.article.reload();
  }

  private renderBlocks(article: InsightFile): readonly RenderBlock[] {
    const blocks: RenderBlock[] = [];
    for (const [index, block] of article.blocks.entries()) {
      const track = `${block.type}:${index}`;
      if (block.type === 'html') {
        blocks.push({ type: 'html', track, html: block.html });
        continue;
      }
      if (block.type === 'image') {
        blocks.push({ type: 'image', track, path: block.path, alt: block.alt });
        continue;
      }
      let embed: URL;
      try {
        embed = new URL(block.embedUrl);
      } catch {
        continue;
      }
      if (
        embed.origin !== FIGMA_EMBED_ORIGIN ||
        embed.username ||
        embed.password ||
        !FIGMA_EMBED_PATH.test(embed.pathname)
      ) {
        continue;
      }
      blocks.push({
        type: 'figma',
        track,
        title: block.title,
        src: this.sanitizer.bypassSecurityTrustResourceUrl(embed.href),
      });
    }
    return blocks;
  }
}
