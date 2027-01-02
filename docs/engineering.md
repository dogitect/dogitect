# Site engineering

Use Bun 1.5.0, Node.js 26 and a local installation of Google Chrome. Run
`bun install --frozen-lockfile`. For an interactive preview, `bun run start`
opens a browser. For automated checks, choose a free loopback port and run
`bun run prestart` followed by `bun run ng serve --open=false --port "$PORT"`.
Restart with freshly generated content after changing sources. Keep the draft
preview local and stop the server after checking it.

## Application boundaries

- [Angular routes](../src/app/app.routes.ts) lazy-load feature views. The shell
  owns the skip link, route focus, shared header and utility-page footer. The
  home page owns the cabin scene. Projects owns the accordion selection.
- [Shared modules](../src/shared/) define document metadata, content formats,
  contact fields and image URLs. Keep them free of Angular and runtime-specific
  dependencies. Keep feature tests beside the code they exercise.
- [The Worker](../workers/dogitect.ts) serves direct requests on both configured
  hosts, including trailing slashes. Canonical URLs use the apex domain and
  slashless paths. Test status, metadata and content on first request and
  after Angular navigation. Unknown slugs and retired Solutions return 404.
- [Static reading content](../src/shared/seo/fallback.ts) supplies a directory,
  project details, published articles and report excerpts without JavaScript.
  The [build](../scripts/content/build-content.ts) converts the listed static
  templates to `content/pages/*.json` for the Worker. Keep these templates
  free of bindings and control flow. Plain `routerLink` becomes `href`.
- Contact posts JSON to `/api/contact`. The Worker validates fields and applies
  rate limits. Only HTTP 204 confirms acceptance. Retry failed confirmation
  navigation without resending. For a lost response, retain the draft and
  warn about duplicate sends.

Follow the [Angular style guide](https://angular.dev/style-guide) and
[Google TypeScript style guide](https://google.github.io/styleguide/tsguide.html).
Angular and the standalone type checks use the same
[compatible TypeScript 6 compiler](https://angular.dev/reference/versions).
The type checks use isolated declarations to check exported types without
emitting files. Keep private implementation types inferred where clear.

## Cabin

The [home component](../src/app/layout/hero-background/hero-background.ts)
owns the clock, weather requests and optional preview. Use the same
[Hong Kong calendar and image paths](../src/shared/seasons.ts) in the app
and Worker. Keep the default social card at `images/social-preview.avif`.

### Opening the home page

The [Worker](../workers/opening.ts) selects an [opening frame](../src/shared/opening.ts)
from the [local solar day](../src/shared/solar-day.ts). Use one timestamp
for both crops and pass it to Angular. Preload after the viewport metadata.
Only `/` gets the two inline WebP thumbnails, the nonce-protected styles
and permission to display data images. Media conditions select one larger
picture at an aspect ratio of 1.11. Place the normal stylesheet after the
picture, before the app. Leave the script-free directory accessible.

The 80 stills in `public/opening/` come from the cabin renderer. Each season
has ten light phases in landscape (2304 × 1296) and portrait (1170 × 2080).
Keep the corresponding small WebPs in [the Worker table](../workers/opening-inline.json).
Regenerate both sets together when the scene changes. Use the same
[framing rules](../src/app/layout/hero-background/framing.css) for the
initial response and the application. The existing `public/seasons/` images
provide a same-season fallback if an opening file fails.

Wait for GPU completion only on the first submission. The live canvas owns
preview changes once ready. In static mode follow the preview date, time
and orientation. Check delayed CSS, scripts, stills and textures separately.
Verify that scrubbing the live clock makes no additional still requests.

### Rendering

The [renderer](../src/app/layout/hero-background/landscape.ts) uses WebGPU
and WGSL. The generated scene artwork includes separate landscape and
portrait masters in `public/masters/`, fallback views in `public/seasons/`
and room, board and lantern layers in `public/porch/`. Preserve registered
dimensions and alpha channels. The landscape masters are 7680 × 4320 and
portrait masters are 3456 × 6144. The [drawing buffer](../src/app/layout/hero-background/density.ts)
adapts to device limits, pixel ratio and sustained load. Reuse fixed layers
across seasons. Load lanterns only for 31 October in the active calendar.
Cancel obsolete requests and release their textures when the date changes.
Pause rendering in hidden tabs. On route exit release timers, listeners,
pending work and GPU resources.

Use [Hong Kong Observatory rise and set times for 2027](https://data.weather.gov.hk/weatherAPI/opendata/opendata.php?dataType=SRS&year=2027&rformat=json)
and calculate times for other years. The [solar model](../src/app/layout/hero-background/solar.ts)
uses [US Naval Observatory solar coordinates](https://aa.usno.navy.mil/faq/sun_approx)
and [horizontal coordinates](https://aa.usno.navy.mil/faq/alt_az). Place
the observer at 22.27556° N, 114.14389° E, 552 m. The camera faces 325°
from true north with a 5.5° upward tilt. Its pose and the ridge are artistic
approximations. Trace direct shadows against simplified porch geometry.
Retain the [HYG 4.1](https://www.astronexus.com/projects/hyg) catalogue's
[attribution and adaptation notes](../public/stars/ATTRIBUTION.txt) with the
data under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

### Weather

The Worker handles same-origin `GET /api/weather` before static assets.
Use fixed [Observatory data feeds](https://www.hko.gov.hk/en/weatherAPI/doc/files/HKO_Open_Data_API_Documentation.pdf).
The regional [weather symbol](https://www.hko.gov.hk/en/textonly/explain/wxicon.htm)
describes the sky. King's Park supplies wind, gusts and rainfall accumulated
over the preceding hour. Cloud cover and branch movement are visual
interpretations. Label the station and observation times separately from
the cabin location.

Bound each request to 4.5 seconds and bypass HTTP caches for the fixed
feed URLs. Refresh complete samples after five minutes or on expiry,
whichever comes first. Retry missing or incomplete feeds after one minute.
The regional sky report expires 95 minutes after the bulletin's `updateTime`.
Use `iconUpdateTime` only if the issue time is absent. An unchanged symbol
can span several bulletins. Rain and wind expire 60 and 40 minutes after
their own observation times. Keep wind and gust from the same sample.
Retain newer, unexpired data across partial responses and flag limited data.
Use fixture responses for local verification.

## Content and images

| Route              | Source                                                                                  | Assets                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `/`                | [Seasons](../src/shared/seasons.ts)                                                     | `public/opening/`, `public/seasons/`, `public/masters/`, `public/porch/`, `public/stars/` |
| `/projects`        | [Catalogue](../content/projects/projects.json)                                          | `public/images/projects/<slug>.avif`                                                      |
| `/projects/<slug>` | [Details](../src/shared/project-details.ts) and [notes](../src/shared/project-notes.ts) | Catalogue artwork                                                                         |
| `/blog/<slug>`     | `content/blog/<slug>.md`                                                                | `public/images/blog/<slug>/<name>.avif`                                                   |
| `/insights/<slug>` | [Report index](../src/shared/insights.ts) and [excerpts](../src/shared/excerpts.ts)     | `public/insights/<slug>.pdf`                                                              |

Keep all eight projects in catalogue order, with their HTTPS links and AVIF
artwork. Only the six entries with project notes have detail routes in the
sitemap. Keep the five existing product sites and Etra contact action on
those pages. Preserve the approved
[product marks](https://www.figma.com/design/2Am2xkjhxJf8MNQiYFs3q4/DOGITECT-Product-Logos)
in `public/marks/`. Preserve report dates, page counts, excerpts and source
notes from the supplied PDFs. Production builds include everything under
`public/insights/`. Check permission before publishing these reports.

On `/projects`, type `Shakespeare` outside an editor to check the silent
tribute. The dialog closes after 15 seconds or on Escape. Enter and Space
leave the performance running. With reduced motion the quotation and
five acts appear together for the same duration. Keep the highlighted initials
in [stage.html](../src/app/features/projects/stage/stage.html) in the order of
the five catalogue entries with a product mark.
The curtain texture uses the five marks as a woven pattern. The signature
keeps the [public domain outline](https://commons.wikimedia.org/wiki/File:William_Shakespeare_Signature.svg)
and animates only the mask. When adjusting timing, let the last stroke finish
before the curtains part.

Keep `/privacy` and `/bot` accessible by direct URL. Exclude both from navigation,
links and the sitemap and serve them with `noindex`. Keep the privacy notice in
sync with analytics, request logging and contact form processing.

Serve Inter from `/inter.woff2` and IBM Plex Mono from `/mono.woff2`. Keep both
licences alongside the font files in `public/`.
Keep [font declarations](../src/styles.scss), [asset headers](../public/_headers)
and Worker policies aligned. Serve fonts from the same origin and preserve
the per-document style nonce.

### Blog

Use `/blog` for short personal or technical notes. Start with the
[original post](../content/blog/hello-world.md). Its filename must match the
lowercase, kebab-case `slug`. The slug `index` is reserved. Supply a title,
description, at least one category and a real publication `date` in
`YYYY-MM-DD` format. Use `summary` for the short list entry. Older posts
without it use `description`, which remains the SEO description. Keep the
original H1 in the Markdown. The list sorts by descending date, then by slug.

Set `draft: true` for unpublished work. Omitting the flag has the same effect
as `draft: false`. Only the explicit local draft build includes drafts.
The public build excludes draft posts, summaries, diagrams and AVIFs before
generating the index, responsive images, sitemap and R2 upload list. Verify
that each draft returns 404 in the production Worker and has no incoming
links or social metadata on published pages. Keep private recordings out of
the public assets.

Set `cover` to `images/blog/<slug>/<name>.avif` or omit it to use
`images/blog/default-cover.avif`. Put inline images in the post's folder
and each Markdown image in its own paragraph. The reader preserves each figure's
aspect ratio and links to the full-size original. Use the project name as a
category to connect an engineering note to its project.

Use a fenced `mermaid` block with a short text alternative after the language
name. The build renders each diagram as a separate SVG and sanitises the
Markdown. A legacy `figma` fence accepts a single validated HTTPS file link.
The reader shows a link because the site disallows iframes.
Run `bun run validate-content` to check the Markdown and diagrams, then
rebuild to preview edits.

### Reading links

[Markdown compilation](../scripts/content/article-markdown.ts) assigns each
H2 and H3 a `user-content-section-` ID across the whole syntax tree. Repeated
IDs take `-2`, `-3` and so on, including across figures. The build separates
the original H1 for the byline and stores `headings` beside `blocks` in the
article JSON. Keep the sanitiser and GFM footnote namespace intact.

The [reader outline](../src/app/shared/reader-outline/reader-outline.ts) and
the Worker use the same headings. Reports use `introduction`,
`executive-summary` and, where present, `source-note`. Link only to sections
in the web excerpt. Keep the page path and query before every fragment to
account for `<base href="/">`. Provide inline links without JavaScript.

The reader handles fragments after the content renders. Keep Angular anchor
scrolling disabled and restore saved history positions first. Place a chosen
section 24px below the visible header. Keep it selected until the reader
scrolls, even when the document ends early. Passive scrolling highlights the
last heading past the visible midpoint without changing history.

### Image preparation

Keep source photographs outside the repository. Run
`bun run images:format <source-directory>` to create AVIF masters in
`public/images/`, preserving the relative directory structure. Review existing
filenames first because the formatter writes to the same destination on reruns.

Each mode generates its own shell, site assets and master snapshot under
`.angular/generated/<mode>/`. Edit only the authored sources.

| Command                                      | Mode        | Output                      | Drafts   |
| -------------------------------------------- | ----------- | --------------------------- | -------- |
| `bun run start`                              | preview     | Local development server    | Included |
| `bun run build:dev` or `bun run build:watch` | development | `dist/development/browser/` | Excluded |
| `bun run build`                              | production  | `dist/dogitect/browser/`    | Excluded |

A per-mode lock prevents overlapping writers. After an interrupted build,
confirm no process is using that mode before removing its empty lock directory.
A malformed front matter delimiter fails validation. Put `---` on its own line.

## Search and analytics

Keep the canonical URL, page title, social preview and structured data in
`src/shared/seo.ts` aligned with the visible page. The Worker sets these fields
on direct requests and Angular replaces them on navigation. Use the publication
date for Blog posts in article metadata and the sitemap.

Only `https://dogitect.com` loads GA4. Angular sends one manual page view when
the page metadata is ready, including the resolved title and canonical URL.
The initial referrer is limited to its origin. Subsequent views use the previous
canonical URL. Drafts and missing pages are excluded.

In the GA4 web stream, turn off **Page changes based on browser history events**
under Enhanced measurement to avoid recording a second view during navigation.
Check the [Google SPA measurement guide](https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications)
and verify the events in DebugView after an authorised release.

## Verification

Run these checks from the repository root in the same order as
[CI](../.github/workflows/quality-check.yml).

```sh
bun run lint
bun run format:check
bun run validate-content
bun run build
bun run type-check
bun run test -- --watch=false
bun run scripts/verification/smoke-production.ts
bun run test:browser
```

The build warns at 370 kB of initial bundles and fails above 400 kB.
The corresponding limits for each component stylesheet are 10 kB and 12 kB.
The smoke test also caps gzip-compressed JavaScript and CSS linked directly
from the home document at 115 kB. These are repository budgets.

[The browser check](../scripts/browser/check-browser.mts) runs a local Worker
and launches the installed Chrome headlessly with an isolated persistent
profile. It exercises navigation, keyboard focus, narrow screens, motion
preferences, article links, the tribute, contact retries, error pages and axe
rules. It serves local fonts, resolves immutable image URLs against local
originals and intercepts contact submissions and project visits. Keep
external traffic blocked. On Linux without a display, use
`xvfb-run -a bun run test:browser`.

Check [the design](../DESIGN.md) independently of the automated suite.

1. Inspect desktop, portrait, short landscape and ultrawide layouts. Check
   the wordmark, image crops, contrast, keyboard and touch operation, 200%
   zoom, reduced motion and direct links. Check the eight panels in order,
   interrupted expansion, arrow keys, Home, End and each external destination.
2. Test the outline on both sides of 1200px. Check repeated headings, long
   titles, deep links with queries, back and forward, the last section,
   footnotes, dialog focus and resizing. Check that **Hello world!** has one
   heading and no outline. Verify each download against the original PDF,
   including status, MIME type, header, page count and bytes.
3. Verify the home page has no weather controls until **X**. Check the
   observations popover, Escape, typing in fields and restoration of live
   values on exit. Check midnight in Hong Kong, the year boundary, rapid
   season changes and repeated entry to and exit from **Halloween**. Check
   the static view, device loss and resource disposal on route changes.
4. With clear skies, compare winter post shadows at 07:54 and 16:50 HKT.
   Expect shadows to the left in the morning and right in the afternoon.
   Watch summer sunset from 18:15 to 18:40. Check that meteors disappear
   behind the ridge. Exercise the rain and wind levels, thunderstorms and
   typhoon. Check roof edges, tree movement and night lighting.

### Foreground performance

For authorised foreground checks use a dedicated Chrome tab on the target
Mac at 100% zoom and native device pixel ratio. Record refresh rate, power
mode, browser version, viewport, drawing buffer and adaptive quality range.
Separate cold loading from steady rendering. Test the intended television
and output hardware separately for 8K.

Measure at least 60 seconds per case in a production build with the page
visible and focused. Cover steady playback, clock scrubbing, season changes,
severe weather and Halloween at night. Timestamp actual frame submissions
in the [render loop](../src/app/layout/hero-background/landscape.ts).
Use uncapped frame intervals. Exclude initialisation, skipped callbacks and
background time. Identify interruptions and any switch to a static view.

Report mean FPS, median, p95, p99 and maximum interval. At 60 Hz estimate
missed frames per interval as `max(0, round(ms / 16.6667) - 1)`. Divide
the total by the number of intervals plus the missed frames. Verify screen
presentation independently of submission timing.

## Production delivery

Cloudflare Workers Builds runs `bun run deploy` on `main`. GitHub Actions
runs independent quality checks. It has no publishing role or deployment credentials.
The [Workers Builds environment](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
identifies the source branch and commit. Both deployment and image synchronisation
require a Cloudflare build for `main`. When Git metadata is present, the checked-out
commit must match the build revision.

Cloudflare validates content and builds once. The production smoke tests check the
exact output, including a separate draft fixture. Wrangler checks the Worker bundle
with a dry run. Only then does the build publish [immutable masters](../public/images/README.md#delivery),
verify their bytes and deploy the Worker with the same static assets.
Never run `images:sync` or `deploy` as local tests.

If an upload or deployment fails, leave prior objects in place. Confirm the
active Worker version before retrying. A rollback to the preceding Worker
uses its original image references. After an authorised deployment compare
the build commit, Worker deployment and served asset URLs, then check affected routes.
