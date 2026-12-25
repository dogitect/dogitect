# Images

Compress images locally and commit the AVIF masters directly in this
directory. The build generates smaller AVIFs for the home and About backgrounds,
project stills, and blog covers.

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
For example, `bg.jpg` and `blog/hello-world/cover.png` produce `bg.avif` and
`blog/hello-world/cover.avif` under `public/images/`.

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
│   └── <case>.avif         # One still per case slug
└── blog/
    ├── default-cover.avif
    └── <slug>/
        └── cover.avif
```

`images/bg.avif`, `images/about.avif`, `images/logo.avif`, and
`images/social-preview.avif` are required. Case stills must match the slugs
in `content/projects/projects.json`. A blog post without `cover` uses
`images/blog/default-cover.avif`.

## Delivery

Local development serves originals at `/images/...`. Production serves
them from the `assets` R2 bucket at `https://assets.dogitect.com/images/...`.
R2 keys mirror the paths under `public/`, so the Hermit project still is
`images/projects/hermit.avif`. Responsive variants build into
`.angular/site/images-responsive/` and ship with the Worker. The generated HTML contains the image candidates and measured social image sizes.

The production build and R2 upload include the required site images, project stills, and the covers and inline images referenced by published posts. Draft-only assets and unreferenced files are excluded. This does not remove previously uploaded objects.

Use `bun run deploy` as the release command, including in Cloudflare Workers
Builds. It builds the site, uploads the AVIFs to R2, checks their public URLs,
and deploys the Worker. Wrangler's release credentials need **Workers R2
Storage Write** for the image upload in addition to access to deploy the Worker.

Use the separate `documents/` prefix for future public PDF downloads, such as
`https://assets.dogitect.com/documents/<filename>.pdf`. Set the content type to
`application/pdf` and the content disposition to `attachment` when publishing
a PDF intended to download.
