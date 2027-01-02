// Copyright 2027 Leon Xia. MIT License.
import type { ElementRef } from '@angular/core';
import {
  afterNextRender,
  Component,
  DestroyRef,
  DOCUMENT,
  inject,
  linkedSignal,
  signal,
  type Signal,
  type WritableSignal,
  computed,
  viewChild,
} from '@angular/core';
import { openingFrame } from '../../../shared/opening';
import { viewBearing } from './sky-view';
import { sunlight, type Sunlight } from './light';
import {
  images,
  portraitImage,
  readReport,
  refreshReport,
  seasonNow,
  toSky,
  type Sky,
  type Report,
} from './conditions';

import { ScenePreview, type Demo } from './scene-preview';
import { weatherAt, type WeatherReading } from './weather-reading';
import { WeatherIcon } from './weather-icon';

@Component({
  imports: [WeatherIcon, ScenePreview],
  host: { '(document:keydown)': 'key($event)' },
  selector: 'app-hero-background',
  templateUrl: './hero-background.html',
  styleUrl: './hero-background.scss',
})
export class HeroBackground {
  private readonly destroyRef = inject(DestroyRef);
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('landscape');
  // Reuse the response's selection even if a solar phase changes during bootstrap.
  private readonly document = inject(DOCUMENT);
  private readonly opened =
    Number(this.document.getElementById('hero-lcp')?.dataset['instant']) ||
    Date.now();
  protected readonly bearing: number = viewBearing;
  protected readonly now: WritableSignal<number> = signal(Date.now());
  private previewOrigin: HTMLElement | null = null;
  protected readonly previewOpen: WritableSignal<boolean> = signal(false);
  protected readonly demo: WritableSignal<Demo | null> = signal(null);
  private readonly instant = computed(() => this.demo()?.instant ?? this.now());
  protected readonly observed: Signal<Sunlight> = computed(() =>
    sunlight(this.now())
  );
  private readonly season = computed(() => seasonNow(new Date(this.instant())));
  protected readonly sun: Signal<Sunlight> = computed(() =>
    sunlight(this.instant())
  );
  protected readonly halloween: Signal<boolean> = computed(() =>
    this.sun().date.endsWith('-10-31')
  );
  protected readonly staticScene: WritableSignal<boolean> = signal(false);
  protected readonly report: WritableSignal<Report | null> =
    signal<Report | null>(null);
  protected readonly pending: WritableSignal<boolean> = signal(true);
  private readonly sky: Signal<Sky> = computed(
    () => this.demo()?.weather?.sky ?? toSky(this.report())
  );
  protected readonly weather: Signal<WeatherReading> = computed(() =>
    weatherAt(
      this.demo()?.weather?.code ?? this.report()?.icon,
      this.sun().isNight
    )
  );
  protected readonly actual: Signal<WeatherReading> = computed(() =>
    weatherAt(this.report()?.icon, this.observed().isNight)
  );
  protected readonly ready: WritableSignal<boolean> = signal(false);
  private readonly portrait = signal(
    typeof matchMedia !== 'undefined' &&
      matchMedia('(max-aspect-ratio: 111/100)').matches
  );
  protected readonly plateTall: WritableSignal<boolean> = signal(
    this.portrait()
  );
  private readonly stillTime = computed(() =>
    this.staticScene() ? this.instant() : this.opened
  );
  private readonly frame = computed(() =>
    openingFrame(this.stillTime(), this.portrait())
  );
  // A failed still is replaced only for its own phase and orientation.
  protected readonly photo: WritableSignal<string> = linkedSignal(() =>
    this.frame()
  );
  protected readonly emergency: Signal<boolean> = computed(
    () => this.photo() !== this.frame() && this.sun().light.daylight < 0.5
  );

  protected useFallbackPhoto(): void {
    const season = seasonNow(new Date(this.stillTime()));
    this.photo.set(this.portrait() ? portraitImage(season) : images[season]);
  }

  constructor() {
    this.destroyRef.onDestroy(() =>
      this.document.getElementById('hero-lcp')?.remove()
    );
    afterNextRender(() => {
      const controller = new AbortController();
      const { signal: abort } = controller;
      const framing = matchMedia('(max-aspect-ratio: 111/100)');
      // Keep the current aspect through transient resize events. Move the
      // decoration with the decoded image, never with a pending request.
      let resize = 0;
      framing.addEventListener(
        'change',
        () => {
          window.clearTimeout(resize);
          resize = window.setTimeout(() => {
            this.portrait.set(framing.matches);
          }, 160);
        },
        { signal: abort }
      );
      let previous = 0;
      let inFlight = false;
      const update = async (): Promise<void> => {
        if (document.hidden || abort.aborted) {
          return;
        }
        const now = Date.now();
        this.now.set(now);
        this.report.update((report) => readReport(report, now));
        if (
          inFlight ||
          Date.now() - previous <
            (this.report()?.stale === false ? 300000 : 60000)
        ) {
          return;
        }
        inFlight = true;
        previous = Date.now();
        try {
          const response = await fetch('/api/weather', {
            signal: AbortSignal.any([abort, AbortSignal.timeout(8000)]),
            cache: 'no-store',
          });
          if (!response.ok) {
            throw new Error('Weather unavailable');
          }
          const report: unknown = await response.json();
          if (!abort.aborted) {
            this.report.update((last) =>
              refreshReport(last, report, Date.now())
            );
          }
        } catch {
          if (!abort.aborted) {
            this.report.update((last) => refreshReport(last, null, Date.now()));
          }
        } finally {
          inFlight = false;
          if (!abort.aborted) {
            this.pending.set(false);
          }
        }
      };
      void update();
      document.addEventListener('visibilitychange', update, { signal: abort });
      // Align to quarter-minute boundaries so local midnight rolls over too.
      let timer = 0;
      const schedule = (): void => {
        timer = window.setTimeout(
          () => {
            void update();
            schedule();
          },
          15000 - (Date.now() % 15000)
        );
      };
      schedule();
      const canvas = this.canvas().nativeElement;
      void import('./landscape')
        .then(({ runScene }) =>
          runScene(
            canvas,
            () => ({
              season: this.season(),
              halloween: this.halloween(),
              ...this.sky(),
              ...this.sun().light,
              instant: this.demo()?.instant ?? Date.now(),
              shot: this.demo()?.shot ?? 0,
              previewing: (this.demo()?.instant ?? null) !== null,
            }),
            abort,
            (name) => {
              this.staticScene.set(name === 'Photograph');
              this.ready.set(name !== 'Photograph');
            }
          )
        )
        .catch(() => {
          this.ready.set(false);
          this.staticScene.set(true);
        });
      this.destroyRef.onDestroy(() => {
        controller.abort();
        window.clearTimeout(timer);
        window.clearTimeout(resize);
      });
    });
  }

  protected key(event: KeyboardEvent): void {
    if (
      event.repeat ||
      event.isComposing ||
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey
    ) {
      return;
    }
    if (event.key === 'Escape' && this.previewOpen()) {
      if (
        typeof HTMLElement.prototype.showPopover === 'function' &&
        document.querySelector(':popover-open')
      ) {
        return;
      }
      this.closePreview();
    } else if (event.key.toLowerCase() === 'x') {
      if (
        event
          .composedPath()
          .some(
            (target) =>
              target instanceof HTMLElement &&
              (target.isContentEditable ||
                target.matches(
                  'textarea,select,input:not([type=range]),[role=textbox],[contenteditable]:not([contenteditable=false])'
                ))
          )
      ) {
        return;
      }
      event.preventDefault();
      if (this.previewOpen()) {
        this.closePreview();
      } else {
        const active = this.document.activeElement;
        this.previewOrigin =
          active instanceof HTMLElement && active !== this.document.body
            ? active
            : null;
        this.previewOpen.set(true);
      }
    }
  }

  protected closePreview(): void {
    this.now.set(Date.now());
    this.demo.set(null);
    if (this.document.activeElement?.closest('app-hero-background')) {
      const origin = this.previewOrigin?.isConnected
        ? this.previewOrigin
        : this.document.getElementById('main-content');
      origin?.focus({ preventScroll: true });
    }
    this.previewOrigin = null;
    this.previewOpen.set(false);
  }

  protected photoLoaded(image: HTMLImageElement): void {
    this.plateTall.set(image.naturalHeight > image.naturalWidth);
    this.document.getElementById('hero-lcp')?.remove();
  }
}
