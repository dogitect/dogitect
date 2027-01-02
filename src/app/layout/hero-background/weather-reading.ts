// Copyright 2027 Leon Xia. MIT License.
// Numeric observations, not estimates derived from regional rainfall.
// https://www.hko.gov.hk/en/textonly/explain/wxicon.htm
const descriptions = new Map<number, string>([
  [50, 'Sunny'],
  [51, 'Sunny periods'],
  [52, 'Sunny intervals'],
  [53, 'Occasional showers'],
  [54, 'Showers'],
  [60, 'Cloudy'],
  [61, 'Overcast'],
  [62, 'Light rain'],
  [63, 'Rain'],
  [64, 'Heavy rain'],
  [65, 'Thunderstorms'],
  [70, 'Clear'],
  [71, 'Clear'],
  [72, 'Clear'],
  [73, 'Clear'],
  [74, 'Clear'],
  [75, 'Clear'],
  [76, 'Mainly cloudy'],
  [77, 'Mainly clear'],
  [80, 'Windy'],
  [81, 'Dry'],
  [82, 'Humid'],
  [83, 'Fog'],
  [84, 'Mist'],
  [85, 'Haze'],
  [90, 'Hot'],
  [91, 'Warm'],
  [92, 'Cool'],
  [93, 'Cold'],
]);

export interface WeatherReading {
  code: number;
  label: string;
}

export function weatherAt(
  raw: number | null | undefined,
  night: boolean
): WeatherReading {
  if (raw === null || raw === undefined || !descriptions.has(raw)) {
    return { code: 0, label: 'Sky unavailable' };
  }
  // A regional observation can span sunset or sunrise. Only change the
  // daylight motif, never infer rain or a specific moon phase from it.
  let code = raw;
  if (night && raw === 50) {
    return { code: 50, label: 'Clear' };
  }
  if (night && raw === 51) {
    code = 77;
  }
  if (night && raw === 52) {
    code = 76;
  }
  if (!night && raw >= 70 && raw <= 75) {
    code = 50;
  }
  if (!night && raw === 76) {
    code = 52;
  }
  if (!night && raw === 77) {
    code = 51;
  }
  return { code, label: descriptions.get(code) ?? 'Sky unavailable' };
}
