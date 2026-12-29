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
  The former short post at `/insights/hello-world` has a single compatibility
  route. The Worker serves its Blog metadata without an HTTP redirect, and
  Angular opens `/blog/hello-world`. Only the Blog URL belongs in the sitemap.
- The contact form posts JSON to `/api/contact`. Only a 204 response leads to
  `/contact/thank-you`. The Worker enforces validation and rate limits.

Follow the [Angular style guide](https://angular.dev/style-guide) and
[Google TypeScript style guide](https://google.github.io/styleguide/tsguide.html).
Angular and the standalone type checks use the same
[compatible TypeScript 6 compiler](https://angular.dev/reference/versions).
The type checks use isolated declarations to check exported types without
emitting files. Keep private implementation types inferred where clear.

## Content and images

| Public URL         | Authored source                      | AVIF master                                 |
| ------------------ | ------------------------------------ | ------------------------------------------- |
| `/projects`        | `content/projects/projects.json`     | `public/images/projects/<name>.avif`        |
| `/blog/<slug>`     | `content/blog/<slug>.md`             | `public/images/insights/<slug>/<name>.avif` |
| `/insights/<slug>` | `content/insights/<slug>/article.md` | `public/images/solutions/<slug>.avif`       |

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
sync with analytics, request logging and contact form processing. Only `/bot`
uses a light colour scheme. Check that the dark scheme returns on navigation.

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

Keep the established `images/insights/` keys for Blog artwork. Set `cover`
to an AVIF in the post's own folder or omit it for the default cover. Put
inline images in the same folder and each Markdown image in its own paragraph.
The card crops the cover to a square. The reader preserves each figure's
aspect ratio. Both sections use the same sanitised Markdown and static Mermaid
renderer. A legacy `figma` fence accepts a single validated HTTPS file link.
The reader shows a link because the site disallows iframes.

### Insights

Set the order of Insights in [insights.json](../content/insights/insights.json).
Each folder contains an [article.md](../content/insights/ai-work-agent/article.md).
The build excludes `draft: true` entries from public output. Keep the existing
`images/solutions/` keys for the cover artwork.
The folder name sets the URL. Set `title`, `subtitle`, `description`, `imageAlt`
and `updated` in the front matter. Set `updated` to the date of the last
content change in `YYYY-MM-DD` format. Use `author` for the byline and
`seoTitle` for a supplied search title. For a dedicated social preview, supply
`ogDescription` and a 1200 × 630 `social.jpg` beside the Markdown. Set `ogTitle`
only if it differs from the headline. The index loads only the summaries.

Write the introduction in Markdown and start sections with `##`. For an
architecture diagram, use a fenced `mermaid` block with a short text alternative
after the language name. The build renders each diagram to a separate SVG
alongside the generated article JSON. Run `bun run validate-content` to check
the Markdown and diagrams, then rebuild to preview edits.

For an original exhibit, put a standalone Markdown image such as
`![Diagram description](exhibits/01.svg)` in the manuscript. Use consecutive
two-digit numbers (`exhibit-01.svg` also works) and include the narrow drawing
with the same filename under `exhibits/mobile/`. The two drawings can have
different proportions. Use static, self-contained SVGs and include the Inter
licence beside drawings with embedded Inter. An italic paragraph starting
with `Exhibit 1.` supplies the caption. Otherwise the site uses the numbered
text alternative. A matching `exhibits/01.md` adds an expandable methods
section. The compiler resolves footnotes across the entire manuscript before
it separates diagrams from sanitised prose.

Use US dollars for all example prices, including chart labels and assumptions.
Level-two and level-three headings keep stable fragment links, including
duplicate headings across exhibits. The web article shows reading progress
at the top of the viewport.

### Insights PDF downloads

The content build prints the same compiled article, figures, methods and notes
as the web edition. The [print template](../scripts/insight-pdf.ts) runs offline
in the installed Chrome with a temporary profile. Its [A4 stylesheet](../scripts/insight-pdf/print.css)
uses a local copy of the Inter font embedded in the exhibits. The first print
locates each level-two heading through its PDF link destination. The second
prints those page numbers on the cover, counting the cover as page one.
The build stops if a cover link is missing or a section moves between prints.

Rebuild after editing a manuscript or exhibit, even if the date has not
changed. `bun run start` includes drafts. `bun run build:dev` generates local
downloads for published articles. Both use `.angular/site/solutions/` and
ignore old proofs in `tmp/insights-pdf/`. Keep the preview on loopback.
The article JSON includes the SHA-256 of the PDF, which versions the download
URL. Check the article and click **Download PDF** to review the result.

`bun run build` stages current public reports in `.angular/insight-pdfs/`,
outside the Worker bundle. Local builds and GitHub Actions print with Chrome.
Cloudflare Workers Builds (`WORKERS_CI=1`) reads the approved editions from R2.
It checks the manuscript and full print HTML against the source digest in
[`reports.json`](../content/insights/reports.json), then verifies the PDF
digest and cover links. A missing or stale edition stops the build.

For an authorised report update, run `bun run build` locally and review the
printed files. Upload each changed PDF to
`assets/solutions/releases/<pdfSha256>/<slug>.pdf` with type `application/pdf`.
Use the matching entry from `.angular/insight-pdfs/reports.json` in
`content/insights/reports.json`. Retain the entries for unchanged editions.
Check the pinned set with `WORKERS_CI=1 bun run build` before pushing.
Keep PDF binaries out of Git.

Production keeps the existing public keys at
`https://assets.dogitect.com/solutions/<slug>.pdf`. Only an explicitly
authorised release runs `bun run deploy`. It checks the staged reports against
the production article data, synchronises the images and reports, then
verifies the served PDF bytes and attachment headers before deploying the site.
Running `bun run images:sync` alone still uploads images only.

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
on direct requests and Angular replaces them on navigation. Keep the lists on `/insights`
and `/blog` separate. Use the Markdown update date for Insights and publication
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
It serves original images from local files, verifies full articles with public
PDF links and intercepts the contact API and navigation to project subdomains.
On Linux without a display, run `xvfb-run -a bun run test:browser`. Review photographic contrast
and cropping visually against [the design guide](../DESIGN.md).

Production serves masters from the asset origin and responsive variants from the
Worker. For an authorized release, the existing deployment script builds the
site, synchronizes published masters and reports to R2 and verifies their
URLs before deploying. Both image sync and deployment write to remote infrastructure.
