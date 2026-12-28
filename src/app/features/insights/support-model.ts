// Copyright 2026 Leon Xia. MIT License.

import {
  Component,
  input,
  signal,
  type InputSignal,
  type WritableSignal,
} from '@angular/core';
import {
  returns,
  scenarioLabels,
  scenarios,
} from '../../../shared/support-model';

@Component({
  selector: 'app-support-model',
  styleUrl: './support-model.scss',
  templateUrl: './support-model.html',
})
export class SupportModel {
  readonly exhibit: InputSignal<number> = input.required<number>();
  protected readonly labels: readonly string[] = scenarioLabels;
  protected readonly scenarios: typeof scenarios = scenarios;
  protected readonly returns: typeof returns = returns;
  protected readonly selected: WritableSignal<(typeof returns)[number]> =
    signal(returns[1]);
}
