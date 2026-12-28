# Images

Compress images locally and commit the AVIF masters directly in this
directory. The build generates smaller AVIFs for the home and About backgrounds,
project artwork, Blog covers and figures, and Insights photographs.

## Rules

- AVIF only. PNG, JPEG, WebP, and GIF are rejected.
- Keep one master per picture. The build generates the `srcset` candidates.
- Lossy. The long edge is at most 2560 pixels. `social-preview.avif` is at
  most 1280.
- Each file is at most 2 MB. `bun run validate-content` checks the extension
  and the byte limit.
- Camera originals stay outside the repo.

## Format masters

Keep the source directory outside the repository and mirror the layout below.
For example, `bg.jpg` and `solutions/ai-work-agent.png` produce `bg.avif` and
`solutions/ai-work-agent.avif` under `public/images/`.

```sh
bun run images:format ~/Pictures/dogitect-originals
bun run validate-content
```

The command uses Sharp to auto-orient and resize JPEG, PNG, WebP, and GIF
stills without cropping or enlarging them. It lowers AVIF quality as needed
to meet the byte limit. It replaces matching masters and leaves source files
and unrelated masters untouched. Use one source per output path.

## Layout

```
public/images/
├── bg.avif                 # Home hero
├── about.avif              # About background
├── logo.avif
├── social-preview.avif     # Open Graph and Twitter
├── projects/
│   └── <name>.avif         # Project artwork
├── insights/               # Historical image keys for Blog
│   ├── default-cover.avif
│   └── <slug>/<name>.avif  # Cover or figure for a single post
└── solutions/
    └── <slug>.avif         # Public Insights photograph
```

`images/bg.avif`, `images/about.avif`, `images/logo.avif`, and
`images/social-preview.avif` are required. Insight photographs use the
existing `images/solutions/` path. Match the slugs in
`content/insights/insights.json`.

## Delivery

Local development serves originals at `/images/...`. Production serves
them from the `assets` R2 bucket at `https://assets.dogitect.com/images/...`.
R2 keys mirror the paths under `public/`, so the first Insights photograph is
`images/solutions/ai-work-agent.avif`. Responsive variants build into
`.angular/site/images-responsive/` and ship with the Worker. The generated HTML contains the image candidates and measured social image sizes.

The production build and R2 upload include the required site images, project stills, and the images referenced by published Blog posts and Insights. Draft-only assets and unreferenced files are excluded. This does not remove previously uploaded objects.

Use `bun run deploy` as the release command, including in Cloudflare Workers
Builds. It builds the site, uploads the AVIFs to R2, checks their public URLs,
and deploys the Worker. Wrangler's release credentials need **Workers R2
Storage Write** for the image upload in addition to access to deploy the Worker.

Use the separate `documents/` prefix for future public PDF downloads, such as
`https://assets.dogitect.com/documents/<filename>.pdf`. Set the content type to
`application/pdf` and the content disposition to `attachment` when publishing
a PDF intended to download.
