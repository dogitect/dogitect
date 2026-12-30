# Site engineering

Use Bun 1.5.0, Node.js 26 and a local installation of Google Chrome. Install with
`bun install --frozen-lockfile`. Run `bun run start` to preview drafts and local
photographs. Restart after editing content to regenerate the site data.

## Application boundaries

- [Angular routes](../src/app/app.routes.ts) lazy-load views by feature. The shell
  owns navigation, focus, the home photograph and the footer. Keep feature tests
  beside the code they exercise.
- [Shared modules](../src/shared/) define document metadata, content formats,
  contact fields and image URLs. They run in the build, the Worker and the browser.
  Keep them free of Angular and runtime-specific dependencies.
- [The Worker](../workers/dogitect.ts) resolves the first document request,
  including its HTTP status, metadata and security headers. Angular updates the
  head on subsequent navigations. Keep both paths in sync when changing a route.
  The Worker serves valid paths directly on both configured hosts, including
  a trailing slash. Canonical metadata uses the apex domain and slashless page
  paths. Retired Solutions and project detail URLs return 404 directly.
- The contact form posts JSON to `/api/contact`. Only a 204 response leads to
  `/contact/thank-you`. The Worker enforces validation and rate limits.

Follow the [Angular style guide](https://angular.dev/style-guide) and
[Google TypeScript style guide](https://google.github.io/styleguide/tsguide.html).
Angular and the standalone type checks use the same
[compatible TypeScript 6 compiler](https://angular.dev/reference/versions).
The type checks use isolated declarations to check exported types without
emitting files. Keep private implementation types inferred where clear.

## Content and images

| Public URL     | Authored source                  | AVIF master                             |
| -------------- | -------------------------------- | --------------------------------------- |
| `/projects`    | `content/projects/projects.json` | `public/images/projects/<name>.avif`    |
| `/blog/<slug>` | `content/blog/<slug>.md`         | `public/images/blog/<slug>/<name>.avif` |

Edit [projects.json](../content/projects/projects.json) to maintain the five
project panels in display order. The first entry opens by default. Supply a
unique `title`, a `status`, a two- or three-sentence `description` and an AVIF path
relative to `public/` in `artwork` (for example, `images/projects/arcus.avif`).
Set `mark` to the public path of the approved standalone SVG from
[DOGITECT — Product Logos](https://www.figma.com/design/2Am2xkjhxJf8MNQiYFs3q4/DOGITECT-Product-Logos)
(for example, `/marks/arcus.svg`). For the full project name, set `brandColor`
to a lighter shade of the same hue for contrast on the dark cover.
The tribute uses the original SVG.
Use a 2:3 still life with its focal point about
62% down the frame so the same image works in the open panel and collapsed row.
Set `url` to the project's own HTTPS subdomain, even before the site is deployed.
Visit Project opens that URL in a new tab. Rebuild after editing the catalogue
because it ships with the lazy Projects bundle.

On `/projects`, type `Shakespeare` outside an editor to check the silent
tribute. The dialog closes after 15 seconds or on Escape. Enter and Space
leave the performance running. With reduced motion the quotation and
five acts appear together for the same duration. Keep the highlighted initials
in [stage.html](../src/app/features/projects/stage.html) in catalogue order.
The curtain texture uses the five marks as a woven pattern. The signature
keeps the [public domain outline](https://commons.wikimedia.org/wiki/File:William_Shakespeare_Signature.svg)
and animates only the mask. When adjusting timing, let the last stroke finish
before the curtains part.

Keep `/privacy` and `/bot` accessible by direct URL. Exclude both from navigation,
links and the sitemap and serve them with `noindex`. Keep the privacy notice in
sync with analytics, request logging and contact form processing.

The browser loads Inter from Google Fonts. Keep the stylesheet and font origins in
`public/_headers` and the Worker policy in sync. Angular font inlining is disabled
so the build can run without a Google Fonts connection.

### Blog

Use `/blog` for short personal or technical notes. Start with the
[original post](../content/blog/hello-world.md). Its filename must match the
lowercase, kebab-case `slug`. The slug `index` is reserved. Supply a title,
description, at least one category and a real publication `date` in
`YYYY-MM-DD` format. Keep the article heading in the Markdown. The list sorts
by descending date, then by slug.

Set `draft: true` for unpublished work. Omitting the flag has the same effect
as `draft: false`. Only the explicit local draft build includes drafts.
The public build excludes draft posts, diagrams and their AVIFs before
generating the index, responsive images, sitemap and R2 upload list.

Set `cover` to `images/blog/<slug>/<name>.avif` or omit it to use
`images/blog/default-cover.avif`. Put inline images in the post's folder
and each Markdown image in its own paragraph. The card crops the cover to
a square. The reader preserves each figure's aspect ratio.

Use a fenced `mermaid` block with a short text alternative after the language
name. The build renders each diagram as a separate SVG and sanitises the
Markdown. A legacy `figma` fence accepts a single validated HTTPS file link.
The reader shows a link because the site disallows iframes.
Run `bun run validate-content` to check the Markdown and diagrams, then
rebuild to preview edits.

### Image preparation

Keep source photographs outside the repository. Run
`bun run images:format <source-directory>` to create AVIF masters in
`public/images/`, preserving the relative directory structure. Review existing
filenames first because the formatter writes to the same destination on reruns.

The build regenerates `.angular/index.html` and `.angular/site/`. These contain
the document shell, the sitemap, responsive variants and the JSON consumed by
the site. Edit the authored sources. A production build writes to
`dist/dogitect/browser/`.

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
bun run scripts/smoke-production.ts
bun run test:browser
```

The build warns at 370 kB of initial bundles and fails above 400 kB.
The corresponding limits for each component stylesheet are 10 kB and 12 kB.
The smoke test also caps gzip-compressed JavaScript and CSS linked directly
from the home document at 115 kB. These are repository budgets.

The browser check starts a local Worker and runs headless Chrome with a
temporary profile. It tests navigation, keyboard access, motion preferences,
narrow screens, article links, contact retries, error pages and axe rules.
It serves original images from local files, checks Blog posts and intercepts
the contact API and navigation to project subdomains.
On Linux without a display, run `xvfb-run -a bun run test:browser`. Review photographic contrast
and cropping visually against [the design guide](../DESIGN.md).

Production serves masters from the asset origin and responsive variants from the
Worker. For an authorised release, `bun run deploy` builds the site,
synchronises published masters to R2 and verifies their URLs before deploying.
Both `bun run images:sync` and deployment write to remote infrastructure.
