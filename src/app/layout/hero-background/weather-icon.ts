// Copyright 2027 Leon Xia. MIT License.
import { Component, input, type InputSignal } from '@angular/core';

@Component({
  selector: 'app-weather-icon',
  templateUrl: './weather-icon.html',
  styleUrl: './weather-icon.scss',
})
export class WeatherIcon {
  readonly code: InputSignal<number> = input.required<number>();
  readonly night: InputSignal<boolean> = input.required<boolean>();
}
