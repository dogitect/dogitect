// Copyright 2027 Leon Xia. MIT License.
import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  type InputSignal,
  type OutputEmitterRef,
  type Signal,
} from '@angular/core';
import { seasonNow, seasons, type Season, type Sky } from './conditions';
import { sunlight } from './light';

export interface Demo {
  instant: number | null;
  shot: number;
  weather: { sky: Sky; code: number; name: string } | null;
}

interface Choice {
  readonly name: string;
  readonly code: number;
  readonly sky: Sky | null;
}
const presets: readonly Choice[] = [
  { name: 'Live', code: 0, sky: null },
  {
    name: 'Clear',
    code: 50,
    sky: { cloud: 0.09, wind: 0.07, gust: 0.15, rain: 0 },
  },
  {
    name: 'Cloudy',
    code: 60,
    sky: { cloud: 0.91, wind: 0.25, gust: 0.3, rain: 0 },
  },
  {
    name: 'Light rain',
    code: 62,
    sky: { cloud: 0.68, wind: 0.15, gust: 0.3, rain: 0.16 },
  },
  {
    name: 'Moderate rain',
    code: 63,
    sky: { cloud: 0.86, wind: 0.29, gust: 0.5, rain: 0.43 },
  },
  {
    name: 'Heavy rain',
    code: 64,
    sky: { cloud: 1, wind: 0.49, gust: 0.68, rain: 0.85 },
  },
  {
    name: 'Thunderstorm',
    code: 65,
    sky: { cloud: 1, wind: 0.52, gust: 0.93, rain: 0.72, thunder: 1 },
  },
  {
    name: 'Typhoon',
    code: 80,
    sky: { cloud: 1, wind: 1, gust: 1, rain: 1, cyclone: 1 },
  },
  {
    name: 'Light wind',
    code: 80,
    sky: { cloud: 0.24, wind: 0.21, gust: 0.33, rain: 0 },
  },
  {
    name: 'Moderate wind',
    code: 80,
    sky: { cloud: 0.4, wind: 0.49, gust: 0.66, rain: 0 },
  },
  {
    name: 'Strong wind',
    code: 80,
    sky: { cloud: 0.55, wind: 0.84, gust: 1, rain: 0 },
  },
] as const;

const day = 86400000;
const offset = 8 * 3600000;
function midnight(time: number): number {
  return Math.floor((time + offset) / day) * day - offset;
}
function asMinutes(clock: string): number {
  return Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));
}

@Component({
  selector: 'app-scene-preview',
  templateUrl: './scene-preview.html',
  styleUrl: './scene-preview.scss',
})
export class ScenePreview {
  readonly now: InputSignal<number> = input.required<number>();
  readonly ready: InputSignal<boolean> = input.required<boolean>();
  readonly changed: OutputEmitterRef<Demo> = output<Demo>();
  readonly closed: OutputEmitterRef<void> = output<void>();
  protected readonly choices: typeof presets = presets;
  protected readonly seasons: readonly Season[] = seasons;
  protected readonly months: readonly string[] = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  private readonly datePreset = signal<number | 'halloween' | null>(null);
  private readonly clock = signal<number | 'sunset' | 'sunrise' | null>(null);
  private readonly index = signal(0);
  private readonly shot = signal(0);
  private ticket = 0;
  private timeout = 0;
  protected readonly quiet: Signal<boolean>;
  protected readonly shooting: Signal<boolean> = computed(
    () => this.shot() > 0
  );
  protected readonly mode: Signal<number> = computed(() =>
    this.shooting() ? 1 : this.index()
  );
  protected readonly halloween: Signal<boolean> = computed(
    () => this.datePreset() === 'halloween'
  );
  protected readonly month: Signal<number> = computed(() => {
    const preset = this.datePreset();
    if (preset === 'halloween') {
      return 9;
    }
    return preset ?? new Date(this.now() + offset).getUTCMonth();
  });
  protected readonly date: Signal<number> = computed(() => {
    if (this.datePreset() === null) {
      return midnight(this.now());
    }
    const year = new Date(this.now() + offset).getUTCFullYear();
    if (this.halloween()) {
      return Date.UTC(year, 9, 31) - offset;
    }
    const d = this.month() === 8 ? 23 : this.month() === 11 ? 22 : 21;
    return Date.UTC(year, this.month(), d) - offset;
  });
  protected readonly season: Signal<Season> = computed(() =>
    seasonNow(new Date(this.date()))
  );
  private readonly ephemeris = computed(() => sunlight(this.date()));
  protected readonly riseAngle: Signal<number> = computed(() =>
    Math.round(this.ephemeris().sunriseAzimuth)
  );
  protected readonly angle: Signal<number> = computed(() =>
    Math.round(this.ephemeris().sunsetAzimuth)
  );
  protected readonly live: Signal<boolean> = computed(
    () =>
      this.clock() === null && this.datePreset() === null && !this.shooting()
  );
  protected readonly minute: Signal<number> = computed(() => {
    if (this.shooting()) {
      return 22 * 60;
    }
    const selected = this.clock();
    if (selected === 'sunset') {
      return asMinutes(this.ephemeris().set);
    }
    if (selected === 'sunrise') {
      return asMinutes(this.ephemeris().rise);
    }
    return selected ?? Math.floor((this.now() - midnight(this.now())) / 60000);
  });
  protected readonly time: Signal<string> = computed(() =>
    new Date(this.date() + offset + this.minute() * 60000)
      .toISOString()
      .slice(11, 16)
  );
  protected readonly dayOfMonth: Signal<number> = computed(() =>
    new Date(this.date() + offset).getUTCDate()
  );

  constructor() {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const quiet = signal(mq.matches);
    this.quiet = quiet;
    const sync = (): void => quiet.set(mq.matches);
    mq.addEventListener('change', sync);
    inject(DestroyRef).onDestroy(() => {
      mq.removeEventListener('change', sync);
      window.clearTimeout(this.timeout);
    });
    effect(() => {
      if ((!this.ready() || quiet()) && this.shooting()) {
        this.cancel();
      }
    });
    effect(() => {
      const pick = presets[this.mode()];
      this.changed.emit({
        instant: this.live() ? null : this.date() + this.minute() * 60000,
        shot: this.shot(),
        weather: pick.sky ? { ...pick, sky: pick.sky } : null,
      });
    });
  }
  protected chooseMonth(month: number): void {
    this.cancel();
    this.datePreset.set(month);
  }
  protected showHalloween(): void {
    this.setTime(19 * 60 + 30);
    this.datePreset.set('halloween');
  }
  protected setTime(value: number | 'sunset' | 'sunrise' | null): void {
    this.cancel();
    this.clock.set(value);
    if (value === null) {
      this.datePreset.set(null);
    }
  }
  protected chooseWeather(index: number): void {
    this.cancel();
    this.index.set(index);
  }
  private cancel(): void {
    window.clearTimeout(this.timeout);
    this.shot.set(0);
  }
  protected meteor(): void {
    if (this.shooting()) {
      this.cancel();
      return;
    }
    if (!this.ready() || this.quiet()) {
      return;
    }
    this.shot.set(++this.ticket);
    this.timeout = window.setTimeout(() => this.cancel(), 5400);
  }
}
