# Content

Authored content lives outside `public/`. Run `bun run content:build` to regenerate the site data after editing content. Use `bun run content:build --drafts` during local preview. Both the development server and the production build run the appropriate command on startup. Generated HTML, sitemap, content JSON and responsive variants live in `.angular/`. Edit the templates in `src/index.html` and `src/sitemap.xml` to change the document structure.

## Solutions

```
content/projects/
├── projects.json                 # Ordered case slugs
└── [case]/
    └── metadata.json             # Case title, subtitle, description, url
```

The `/solutions` page and the Worker both read `/content/projects/cases.json`.

- **Images** are compressed AVIF files in `public/images/`. Production serves
  those bytes directly. The long edge is at most 2560 pixels
  (`images/social-preview.avif` is at most 1280). Camera originals stay
  outside the repo. Each case still is `images/projects/<case>.avif`. The
  about page background is `images/about.avif`.
- **Links** are the official project sites in `metadata.json` `url`. Omit `url` to show a disabled Visit Solution button.
- A case has no `date` and no `slideCount`.
- Add a case by listing its slug in `content/projects/projects.json` and adding the matching folder and a display-master AVIF.

## Insights

Articles are Markdown files in `content/blog/<slug>.md`. The build writes `/content/blog/index.json` for the `/insights` card list and `/content/blog/<slug>.json` for the rendered blocks. A `draft: true` post is visible in local preview and omitted from the published site. A post without `cover` uses `images/blog/default-cover.avif`.
