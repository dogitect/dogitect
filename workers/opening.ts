// Copyright 2027 Leon Xia. MIT License.
import { openingFrame } from '../src/shared/opening';
import thumbnails from './opening-inline.json';

const tiny: Readonly<Record<string, string>> = thumbnails;
const portrait = '(max-aspect-ratio: 111/100)';
const styles = /<style id="cabin-opening">[\s\S]*?<\/style>/;

function preload(src: string, media: string): string {
  return `<link rel="preload" as="image" type="image/webp" href="${src}" media="${media}" fetchpriority="high">`;
}

function base(src: string): string {
  return `url(data:image/webp;base64,${tiny[src]})`;
}

/** Choose both crops at the same instant. Only the matching one is fetched. */
export function withOpening(html: string, home: boolean): string {
  if (!home || !html.includes('<app-root')) {
    return html.replace(styles, '');
  }
  const instant = Date.now();
  const wide = openingFrame(instant, false);
  const tall = openingFrame(instant, true);
  const hints =
    preload(tall, portrait) + preload(wide, 'not all and ' + portrait);
  const picture = `<div id="hero-lcp" data-instant="${instant}" aria-hidden="true">
    <picture class="cabin-frame" style="--wide:${base(wide)};--tall:${base(tall)}">
      <source media="${portrait}" srcset="${tall}">
      <img alt="" fetchpriority="high" decoding="async" src="${wide}">
    </picture><div class="cabin-shade"></div>
  </div>`;

  // A stylesheet in the body blocks only what follows it. Let the opening
  // paint first without inline event handlers or a script-dependent loader.
  const stylesheet = /<link rel="stylesheet" href="[^"]+\.css">/;
  const link = html.match(stylesheet)?.[0] ?? '';
  return html
    .replace(styles, (css) => hints + css)
    .replace(stylesheet, '')
    .replace('<app-root', () => picture + link + '<app-root');
}
