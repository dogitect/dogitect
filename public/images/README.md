# Images

Compress images locally and commit the AVIF masters directly in this
directory. The build generates smaller AVIFs for project artwork, Blog
covers and figures. Keep the [cabin layers and seasonal stills](../../docs/engineering.md#cabin)
in their own directories under public, outside this AVIF pipeline.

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
For example, `projects/arcus.jpg` and `blog/hello-world/cover.png` produce
`projects/arcus.avif` and `blog/hello-world/cover.avif` under `public/images/`.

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
├── logo.avif
├── social-preview.avif     # Open Graph and Twitter
├── projects/
│   └── <name>.avif         # Project artwork
└── blog/
    ├── default-cover.avif
    └── <slug>/<name>.avif  # Cover or figure for a single post
```

`images/logo.avif`, `images/social-preview.avif` and
`images/blog/default-cover.avif` are required, together with the eight
artworks in the [catalogue](../../content/projects/projects.json).

## Delivery

Development uses local AVIFs. Production serves masters from the `assets`
R2 bucket at `https://assets.dogitect.com/images/<sha256>/<relative-path>`.
Responsive variants ship with the Worker. The production build records each
published original's size, digest and immutable key in
`.angular/generated/production/masters.json`, outside the public output.

The Cloudflare build checks the frozen files before uploading. Matching objects
are reused. Unexpected bytes or a failed request stop publication. The Worker
switches only after all uploads pass read-back verification. Keep previous
objects for rollback. Draft-only and unused images are excluded.
See [production delivery](../../docs/engineering.md#production-delivery).

Use the separate `documents/` prefix for future public PDF downloads, such as
`https://assets.dogitect.com/documents/<filename>.pdf`. Set the content type to
`application/pdf` and the content disposition to `attachment` when publishing
a PDF intended to download.
