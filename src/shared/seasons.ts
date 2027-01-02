// Copyright 2027 Leon Xia. MIT License.
export const seasons = ['Spring', 'Summer', 'Autumn', 'Winter'] as const;
export type Season = (typeof seasons)[number];
export const images: Record<Season, string> = {
  Spring: '/seasons/spring.webp',
  Summer: '/seasons/summer.avif',
  Autumn: '/seasons/autumn.webp',
  Winter: '/seasons/winter.webp',
};

export function portraitImage(season: Season): string {
  return '/seasons/' + season.toLowerCase() + '-portrait.webp';
}

export function seasonNow(now: Date = new Date()): Season {
  const month = Number(
    new Intl.DateTimeFormat('en', {
      timeZone: 'Asia/Hong_Kong',
      month: 'numeric',
    }).format(now)
  );
  return seasons[Math.floor(((month + 9) % 12) / 3)];
}
