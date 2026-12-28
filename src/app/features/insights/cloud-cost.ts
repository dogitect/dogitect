// Copyright 2026 Leon Xia. MIT License.

import { Component, computed, signal, type Signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';

const fields = [
  {
    label: 'Records submitted (millions)',
    initial: 1,
    min: 0.01,
    max: 100,
    step: 0.01,
  },
  { label: 'Attempts per record', initial: 1.05, min: 1, max: 10, step: 0.01 },
  {
    label: 'Output tokens per attempt',
    initial: 500,
    min: 1,
    max: 16000,
    step: 1,
  },
  { label: 'Records reviewed (%)', initial: 0.5, min: 0, max: 100, step: 0.01 },
  {
    label: 'Successful records (%)',
    initial: 98,
    min: 0.01,
    max: 100,
    step: 0.01,
  },
  { label: 'VMs running continuously', initial: 1, min: 1, max: 100, step: 1 },
] as const;

const baseline: number[] = fields.map((field) => field.initial);

// Exhibit 10 uses the published 30-day assumptions, including retries and review.
function comparison([
  millions,
  attempts,
  output,
  review,
  success,
  machines,
]: number[]): {
  successful: number;
  managed: number;
  hosted: number;
  shared: number;
  api: number;
  vm: number;
  parity: number;
  bare: number;
  rate: number;
  parityRate: number;
} {
  const submitted = millions * 1e6;
  const seconds = 720 * 3600;
  const attemptPrice = (2000 * 0.09 + output * 0.36) / 1e6;
  const shared =
    400 + millions * 270 + submitted * (review / 100) * (2 / 60) * 36;
  const api = submitted * attempts * attemptPrice;
  const vm = machines * 4.49993 * 720;
  const parityAttempts = (vm + 1200) / attemptPrice;
  return {
    successful: (submitted * success) / 100,
    managed: shared + api,
    hosted: shared + vm + 1200,
    shared,
    api,
    vm,
    parity: parityAttempts / attempts / 1e6,
    bare: vm / attemptPrice / 1e6,
    rate: (submitted * attempts) / seconds,
    parityRate: parityAttempts / seconds,
  };
}

@Component({
  imports: [CurrencyPipe, DecimalPipe],
  selector: 'app-cloud-cost',
  styleUrl: './cloud-cost.scss',
  templateUrl: './cloud-cost.html',
})
export class CloudCost {
  protected readonly fields: typeof fields = fields;
  private readonly values = signal(baseline);
  protected readonly invalid: Signal<number> = computed(() =>
    this.values().findIndex((value) => !Number.isFinite(value))
  );
  protected readonly result: Signal<ReturnType<typeof comparison> | undefined> =
    computed(() =>
      this.invalid() < 0 ? comparison(this.values()) : undefined
    );

  protected update(index: number, input: HTMLInputElement): void {
    const value = input.validity.valid ? input.valueAsNumber : NaN;
    this.values.update((values) =>
      values.map((current, i) => (i === index ? value : current))
    );
  }

  protected reset(): void {
    this.values.set(baseline);
  }
}
