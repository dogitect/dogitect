// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Calendar dates for the Blog. */

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Blog cards show a short month. The reader also shows the day. */
export function formatBlogDate(
  iso: string,
  precision: 'month' | 'day' = 'day'
): string {
  const date = parseDate(iso);
  if (!date) {
    return iso;
  }
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: precision === 'day' ? 'numeric' : undefined,
    timeZone: 'UTC',
  });
}

function parseDate(iso: string): Date | null {
  if (!DATE_RE.test(iso)) {
    return null;
  }
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
    ? date
    : null;
}

/** Rejects dates that would roll over into another UTC month. */
export function isArticleDate(iso: unknown): iso is string {
  return typeof iso === 'string' && parseDate(iso) !== null;
}
