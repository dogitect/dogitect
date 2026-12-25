# Content

Authored content lives outside `public/`. Run `bun run content:build` to regenerate the site data after editing content. Use `bun run content:build --drafts` during local preview. Both the development server and the production build run the appropriate command on startup. Generated HTML, sitemap, content JSON and responsive variants live in `.angular/`. Edit the templates in `src/index.html` and `src/sitemap.xml` to change the document structure.

## Insights

The catalog at `content/insights/insights.json` lists articles in display order.
Each `content/insights/<slug>/article.md` produces a summary in
`/content/insights/index.json` and the full article in
`/content/insights/<slug>/article.json`. Mermaid diagrams are adjacent SVGs.
