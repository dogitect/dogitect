// Copyright 2027 Leon Xia. MIT License.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const START = '2027-01-02T13:00:00+08:00';
const MINUTE = 60_000;
const ROOT = 'https://data.weather.gov.hk/weatherAPI/';
const SKY = ROOT + 'opendata/weather.php?dataType=rhrread&lang=en';
const RAIN = ROOT + 'opendata/hourlyRainfall.php?lang=en';
const WIND = ROOT + 'hko_data/regional-weather/latest_10min_wind.csv';
const URL = 'https://dogitect.com/api/weather';
const upstream = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();

function observations(url: string): Response {
  switch (url) {
    case SKY:
      return Response.json({ iconUpdateTime: START, icon: [53] });
    case RAIN:
      return Response.json({
        obsTime: START,
        hourlyRainfall: [
          { automaticWeatherStationID: 'RF000', unit: 'mm', value: '22' },
          { automaticWeatherStationID: 'RF024', unit: 'mm', value: '0' },
        ],
      });
    case WIND:
      return new Response(
        'Date,Station,Direction,10-Minute Mean Speed(km/hour),10-Minute Maximum Gust(km/hour)\r\n' +
          "202701021300,Other,SE,22,32\r\n202701021300,King's Park,SE,16.5,28\r\n"
      );
    default:
      throw new Error('Unexpected weather source');
  }
}

describe('Cabin weather', () => {
  let handleWeather: (request: Request) => Promise<Response>;

  beforeEach(async () => {
    vi.resetModules();
    ({ handleWeather } = await import('./weather'));
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(START));
    upstream.mockReset().mockImplementation(async (url) => observations(url));
    vi.stubGlobal('fetch', upstream);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function report(): Promise<unknown> {
    return (await handleWeather(new Request(URL))).json();
  }

  it('merges concurrent reads of the three fixed sources without forwarding visitor input', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    const [response, other] = await Promise.all([
      handleWeather(
        new Request(URL + '?weather=typhoon&date=2027-10-31', {
          headers: { Cookie: 'test=local' },
        })
      ),
      report(),
    ]);
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('Content-Type')).toContain('application/json');
    const data: unknown = await response.json();
    expect(data).toEqual({
      source: 'Hong Kong Observatory',
      station: "King's Park",
      windStation: "King's Park",
      observed: START,
      rainTime: START,
      windTime: START,
      icon: 53,
      cloud: 0.43,
      rainMm: 0,
      windKmh: 16.5,
      gustKmh: 28,
      stale: false,
    });
    expect(other).toEqual(data);
    expect(upstream.mock.calls.map(([url]) => url)).toEqual([SKY, RAIN, WIND]);
    expect(timeout.mock.calls).toEqual([[4500], [4500], [4500]]);
    for (const [, init] of upstream.mock.calls) {
      expect(init).toEqual({
        cache: 'no-store',
        redirect: 'manual',
        signal: expect.any(AbortSignal),
      });
    }
    vi.setSystemTime(Date.parse(START) + 5 * MINUTE - 1);
    expect(await report()).toEqual(data);
    expect(upstream).toHaveBeenCalledTimes(3);
  });

  it('keeps the current regional bulletin when its icon has not changed since yesterday', async () => {
    vi.setSystemTime(Date.parse('2027-01-03T00:53:00+08:00'));
    upstream
      .mockResolvedValueOnce(
        Response.json({
          updateTime: '2027-01-03T00:02:00+08:00',
          iconUpdateTime: '2027-01-02T18:00:00+08:00',
          icon: [76],
        })
      )
      .mockResolvedValueOnce(
        Response.json({
          obsTime: '2027-01-03T00:30:00+08:00',
          hourlyRainfall: [
            { automaticWeatherStationID: 'RF024', unit: 'mm', value: '0' },
          ],
        })
      )
      .mockResolvedValueOnce(
        new Response(
          'Date time,Automatic Weather Station,10-Minute Mean Wind Direction(Compass points),10-Minute Mean Speed(km/hour),10-Minute Maximum Gust(km/hour)\r\n' +
            "202701030040,King's Park,North,8,15\r\n"
        )
      );
    expect(await report()).toMatchObject({
      observed: '2027-01-03T00:02:00+08:00',
      icon: 76,
      cloud: 0.78,
      rainMm: 0,
      windTime: '2027-01-03T00:40:00+08:00',
      windKmh: 8,
      gustKmh: 15,
      stale: false,
    });
  });

  it.each(['2027-01-02T11:24:59+08:00', '2027-01-02T13:05:01+08:00', 'bad'])(
    'rejects an invalid bulletin timestamp %s even if the icon time looks recent',
    async (updateTime) => {
      upstream.mockResolvedValueOnce(
        Response.json({ updateTime, iconUpdateTime: START, icon: [76] })
      );
      expect(await report()).toMatchObject({
        observed: '',
        icon: null,
        stale: true,
      });
    }
  );

  it('refreshes a wind sample that expires during the usual five-minute interval', async () => {
    upstream.mockImplementation(async (url) =>
      url === WIND
        ? new Response(
            'Date,Station,Direction,10-Minute Mean Speed(km/hour),10-Minute Maximum Gust(km/hour)\n' +
              "202701021221,King's Park,North,8,15"
          )
        : observations(url)
    );
    expect(await report()).toMatchObject({ windKmh: 8, stale: false });
    upstream.mockImplementation(async (url) => observations(url));
    vi.setSystemTime(Date.parse(START) + MINUTE + 1);
    expect(await report()).toMatchObject({ windKmh: 16.5, stale: false });
    expect(upstream).toHaveBeenCalledTimes(4);
    expect(upstream.mock.lastCall?.[0]).toBe(WIND);
  });

  it('retries only the failed feed after a minute and never rolls an observation back', async () => {
    await report();
    vi.setSystemTime(Date.parse(START) + 5 * MINUTE);
    upstream.mockImplementationOnce(async () =>
      Response.json({ iconUpdateTime: '2027-01-02T12:59:00+08:00', icon: [50] })
    );
    expect(await report()).toMatchObject({
      observed: START,
      icon: 53,
      stale: true,
    });
    vi.setSystemTime(Date.parse(START) + 6 * MINUTE - 1);
    expect(await report()).toMatchObject({ stale: true });
    expect(upstream).toHaveBeenCalledTimes(6);
    vi.setSystemTime(Date.parse(START) + 6 * MINUTE);
    upstream.mockImplementationOnce(async () =>
      Response.json({ iconUpdateTime: '2027-01-02T13:06:00+08:00', icon: [80] })
    );
    expect(await report()).toMatchObject({
      icon: 80,
      cloud: null,
      stale: false,
    });
    expect(upstream).toHaveBeenCalledTimes(7);
    expect(upstream.mock.lastCall?.[0]).toBe(SKY);
  });

  it('expires wind, rain and sky on their own observation clocks during an outage', async () => {
    await report();
    upstream.mockRejectedValue(new Error('Unavailable'));
    for (const [age, expected] of [
      [40 * MINUTE, { windKmh: 16.5, rainMm: 0, icon: 53 }],
      [
        40 * MINUTE + 1,
        { windTime: '', windKmh: null, gustKmh: null, rainMm: 0, icon: 53 },
      ],
      [60 * MINUTE + 1, { rainTime: '', rainMm: null, icon: 53 }],
      [95 * MINUTE + 1, { observed: '', icon: null, cloud: null }],
    ] as const) {
      vi.setSystemTime(Date.parse(START) + age);
      expect(await report()).toMatchObject({ ...expected, stale: true });
    }
  });

  it('keeps a gust when the mean is missing and rejects future or malformed measurements', async () => {
    upstream
      .mockResolvedValueOnce(
        Response.json({
          iconUpdateTime: '2027-01-02T13:05:01+08:00',
          icon: [50],
        })
      )
      .mockResolvedValueOnce(
        Response.json({
          obsTime: START,
          hourlyRainfall: [
            { automaticWeatherStationID: 'RF024', unit: 'mm', value: ['4'] },
          ],
        })
      )
      .mockResolvedValueOnce(
        new Response(
          'Date,Station,Direction,10-Minute Mean Speed(km/hour),10-Minute Maximum Gust(km/hour)\n' +
            "202701021300,King's Park,SE,N/A,25"
        )
      );
    expect(await report()).toMatchObject({
      observed: '',
      icon: null,
      rainTime: '',
      rainMm: null,
      windTime: START,
      windKmh: null,
      gustKmh: 25,
      stale: true,
    });
  });

  it('retries an incomplete wind row without polling other valid sources', async () => {
    upstream.mockImplementation(async (url) =>
      url === WIND
        ? new Response(
            'Date,Station,Direction,10-Minute Mean Speed(km/hour),10-Minute Maximum Gust(km/hour)\n' +
              "202701021300,King's Park,North,8,N/A"
          )
        : observations(url)
    );
    expect(await report()).toMatchObject({
      windKmh: 8,
      gustKmh: null,
      stale: true,
    });
    upstream.mockImplementation(async (url) => observations(url));
    vi.setSystemTime(Date.parse(START) + MINUTE);
    expect(await report()).toMatchObject({
      windKmh: 16.5,
      gustKmh: 28,
      stale: false,
    });
    expect(upstream).toHaveBeenCalledTimes(4);
    expect(upstream.mock.lastCall?.[0]).toBe(WIND);
  });

  it('reports missing data when the feeds are oversized, unreadable or unavailable', async () => {
    upstream
      .mockResolvedValueOnce(
        new Response(
          ' '.repeat(256 * 1024) +
            JSON.stringify({ iconUpdateTime: START, icon: [50] })
        )
      )
      .mockResolvedValueOnce(new Response('{'))
      .mockResolvedValueOnce(new Response('Unavailable', { status: 503 }));
    expect(await report()).toMatchObject({
      observed: '',
      rainTime: '',
      windTime: '',
      icon: null,
      rainMm: null,
      windKmh: null,
      gustKmh: null,
      cloud: null,
      stale: true,
    });
  });

  it('does not follow a redirect or parse its body as an observation', async () => {
    upstream.mockResolvedValueOnce(
      new Response(JSON.stringify({ iconUpdateTime: START, icon: [65] }), {
        status: 302,
        headers: { Location: 'https://example.invalid/sky' },
      })
    );
    expect(await report()).toMatchObject({
      icon: null,
      rainMm: 0,
      windKmh: 16.5,
      stale: true,
    });
    expect(upstream).toHaveBeenCalledTimes(3);
  });

  it('does not contact the Observatory for HEAD or unsupported methods', async () => {
    const head = await handleWeather(new Request(URL, { method: 'HEAD' }));
    expect(head.status).toBe(200);
    expect(head.body).toBeNull();
    const denied = await handleWeather(new Request(URL, { method: 'POST' }));
    expect(denied.status).toBe(405);
    expect(denied.headers.get('Allow')).toBe('GET, HEAD');
    expect(upstream).not.toHaveBeenCalled();
  });
});
