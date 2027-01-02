// Copyright 2027 Leon Xia. MIT License.

/** @fileoverview Public observations for the cabin, from the Hong Kong Observatory.
 * https://www.hko.gov.hk/en/weatherAPI/doc/files/HKO_Open_Data_API_Documentation.pdf
 */

const ROOT = 'https://data.weather.gov.hk/weatherAPI/';
const STATION = "King's Park";
const MINUTE = 60_000;
const TIMEOUT = 4500;
const MAX_FEED_BYTES = 256 * 1024;

// Visual density for HKO's regional icon, never a measured cloud fraction.
// https://www.hko.gov.hk/en/textonly/explain/wxicon.htm
const CLOUD: Readonly<Partial<Record<number, number>>> = {
  50: 0.05,
  51: 0.28,
  52: 0.53,
  53: 0.43,
  54: 0.67,
  60: 0.82,
  61: 1,
  62: 0.88,
  63: 0.95,
  64: 1,
  65: 1,
  70: 0.05,
  71: 0.05,
  72: 0.05,
  73: 0.05,
  74: 0.05,
  75: 0.05,
  76: 0.78,
  77: 0.24,
};

interface Sky {
  time: string;
  icon: number;
}

interface Rain {
  time: string;
  rainMm: number;
}

interface Wind {
  time: string;
  windKmh: number | null;
  gustKmh: number | null;
}

function reading(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? value : null;
  }
  if (typeof value !== 'string' || !/^\d+(\.\d+)?$/.test(value.trim())) {
    return null;
  }
  return Number.isFinite(Number(value)) ? Number(value) : null;
}

function parseSky(text: string): Sky | null {
  const data: unknown = JSON.parse(text);
  if (
    !data ||
    typeof data !== 'object' ||
    !('icon' in data) ||
    !Array.isArray(data.icon)
  ) {
    return null;
  }
  const icon = reading(data.icon[0]);
  if (icon === null || !Number.isInteger(icon) || icon < 50 || icon > 93) {
    return null;
  }
  // HKO can repeat the same icon across several current bulletins. Date the
  // regional report by its issue time, not the last change to the symbol.
  const time =
    'updateTime' in data
      ? data.updateTime
      : 'iconUpdateTime' in data
        ? data.iconUpdateTime
        : null;
  if (
    typeof time !== 'string' ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(time)
  ) {
    return null;
  }
  return { time, icon };
}

function parseRain(text: string): Rain | null {
  const data: unknown = JSON.parse(text);
  if (
    !data ||
    typeof data !== 'object' ||
    !('hourlyRainfall' in data) ||
    !Array.isArray(data.hourlyRainfall) ||
    !('obsTime' in data) ||
    typeof data.obsTime !== 'string'
  ) {
    return null;
  }
  // RF024 identifies King's Park regardless of the apostrophe used in the name.
  const rows: readonly unknown[] = data.hourlyRainfall;
  for (const row of rows) {
    if (
      row &&
      typeof row === 'object' &&
      'automaticWeatherStationID' in row &&
      row.automaticWeatherStationID === 'RF024' &&
      'unit' in row &&
      row.unit === 'mm' &&
      'value' in row
    ) {
      const rainMm = reading(row.value);
      return rainMm === null ? null : { time: data.obsTime, rainMm };
    }
  }
  return null;
}

function parseWind(text: string): Wind | null {
  const [header, ...lines] = text.trim().split(/\r?\n/);
  if (
    !header.includes(
      '10-Minute Mean Speed(km/hour),10-Minute Maximum Gust(km/hour)'
    )
  ) {
    return null;
  }
  for (const line of lines) {
    const [stamp, station, , speed, gust] = line
      .split(',')
      .map((value) => value.trim());
    if (station !== STATION || !/^\d{12}$/.test(stamp)) {
      continue;
    }
    const time = stamp.replace(
      /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)$/,
      '$1-$2-$3T$4:$5:00+08:00'
    );
    const windKmh = reading(speed);
    const gustKmh = reading(gust);
    if (windKmh !== null || gustKmh !== null) {
      return { time, windKmh, gustKmh };
    }
  }
  return null;
}

async function load(path: string): Promise<string> {
  const response = await fetch(ROOT + path, {
    // The latest wind CSV has a stable URL. Only the per-feed snapshot
    // below should cache a reading, never an intermediary HTTP cache.
    cache: 'no-store',
    // Reject 3xx below without following an off-site redirect.
    redirect: 'manual',
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!response.ok || !response.body) {
    await response.body?.cancel();
    throw new Error('HKO feed unavailable');
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let text = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) {
        return text + decoder.decode();
      }
      bytes += value.byteLength;
      if (bytes > MAX_FEED_BYTES) {
        await reader.cancel();
        throw new Error('Oversized HKO feed');
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

// Each isolate keeps only public values and timestamps. Never await another
// request's fetch or retain its streams. A short lease also recovers if the
// Worker cancels the request that started the refresh.
function feed<T extends { time: string }>(
  path: string,
  parse: (text: string) => T | null,
  minutes: number,
  complete: (value: T) => boolean = () => true
): { refresh(): Promise<void>; read(): (T & { stale: boolean }) | null } {
  let sample: T | null = null;
  let failed = false;
  let retryAt = 0;
  let refreshingUntil = 0;

  function fresh(value: T): boolean {
    const age = Date.now() - Date.parse(value.time);
    return age >= -5 * MINUTE && age <= minutes * MINUTE;
  }

  async function refresh(): Promise<void> {
    const now = Date.now();
    if (now < retryAt) {
      return;
    }
    if (now < refreshingUntil) {
      // Poll the public snapshot with bounded back-off on the caller's timer.
      const deadline = refreshingUntil;
      for (
        let delay = 16;
        refreshingUntil === deadline && Date.now() < deadline;
        delay = Math.min(256, delay * 2)
      ) {
        await new Promise<void>((resolve) =>
          setTimeout(resolve, Math.min(delay, deadline - Date.now()))
        );
      }
      return;
    }
    const lease = now + TIMEOUT;
    refreshingUntil = lease;
    try {
      const next = parse(await load(path));
      if (refreshingUntil !== lease) {
        return;
      }
      if (
        !next ||
        !fresh(next) ||
        (sample && Date.parse(next.time) < Date.parse(sample.time))
      ) {
        failed = true;
      } else {
        sample = next;
        failed = !complete(next);
      }
    } catch {
      // A missing source must not erase a still-valid observation or change its time.
      if (refreshingUntil === lease) {
        failed = true;
      }
    } finally {
      if (refreshingUntil === lease) {
        const finished = Date.now();
        // A successful read may already be near the end of its lifetime.
        retryAt =
          failed || !sample
            ? finished + MINUTE
            : Math.min(
                finished + 5 * MINUTE,
                Date.parse(sample.time) + minutes * MINUTE + 1
              );
        refreshingUntil = 0;
      }
    }
  }

  return {
    refresh,
    read: () =>
      sample && fresh(sample)
        ? { ...sample, stale: failed || refreshingUntil !== 0 }
        : null,
  };
}

const sky = feed('opendata/weather.php?dataType=rhrread&lang=en', parseSky, 95);
const rain = feed('opendata/hourlyRainfall.php?lang=en', parseRain, 60);
const wind = feed(
  'hko_data/regional-weather/latest_10min_wind.csv',
  parseWind,
  40,
  (value) => value.windKmh !== null && value.gustKmh !== null
);

/** Serve the same live readings regardless of the visitor's preview controls. */
export async function handleWeather(request: Request): Promise<Response> {
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    headers.set('Allow', 'GET, HEAD');
    return new Response(null, { status: 405, headers });
  }
  headers.set('Content-Type', 'application/json; charset=utf-8');
  if (request.method === 'HEAD') {
    return new Response(null, { headers });
  }
  await Promise.all([sky.refresh(), rain.refresh(), wind.refresh()]);
  // Re-check all observation ages after the slowest source has settled.
  const report = sky.read();
  const rainfall = rain.read();
  const breeze = wind.read();
  return Response.json(
    {
      station: STATION,
      observed: report?.time ?? '',
      windStation: STATION,
      windTime: breeze?.time ?? '',
      rainTime: rainfall?.time ?? '',
      icon: report?.icon ?? null,
      rainMm: rainfall?.rainMm ?? null,
      windKmh: breeze?.windKmh ?? null,
      gustKmh: breeze?.gustKmh ?? null,
      cloud: report ? (CLOUD[report.icon] ?? null) : null,
      stale:
        !report ||
        !rainfall ||
        !breeze ||
        report.stale ||
        rainfall.stale ||
        breeze.stale,
      source: 'Hong Kong Observatory',
    },
    { headers }
  );
}
