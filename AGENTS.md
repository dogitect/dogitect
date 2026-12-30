# DOGITECT website

## Project Overview

Maintain the public portfolio, articles and project catalogue. Follow the approved [site design](DESIGN.md). Preserve the distinction between draft previews and public content. A site edit grants no authority to change a featured product, its deployment or access.

## Architecture

- [Angular routes](src/app/app.routes.ts) lazy-load feature views. Keep the shell in `src/app/`, feature views under `features/` and shared UI under `shared/`.
- Keep `src/shared/` free of Angular and runtime dependencies. The app, build scripts and [Worker](workers/dogitect.ts) share content formats, image URLs, contact fields and page metadata. For route or SEO changes check both the first HTTP response and subsequent Angular navigation.
- Edit Blog posts in `content/blog/<slug>.md` and the catalogue in [projects.json](content/projects/projects.json). Keep each post's images in `public/images/blog/<slug>/`. Regenerate site data from source. Never hand-edit `.angular/generated/` or image manifests.

## Development & Verification

Use Bun and Node as specified in the [engineering guide](docs/engineering.md). Install with `bun install --frozen-lockfile`.

- `bun run start` prepares draft content and opens a browser. Reserve it for interactive development. For an agent preview run `bun run prestart`, then `bun run ng serve --open=false --port "$PORT"` with a verified free local port. Restart with fresh content after source changes. Do not change the developer's default script.
- Follow the complete [CI sequence](.github/workflows/quality-check.yml). Run `bun run build` for a fresh production build without drafts. Check the result with `bun run scripts/verification/smoke-production.ts` and `bun run test:browser`. Verify performance budgets, affected routes, keyboard use, motion preferences, narrow screens and axe results. Inspect image crops and contrast directly.
- Local browser checks simulate selected requests. Distinguish them from live delivery. Cloudflare Workers Builds runs `bun run deploy` automatically on `main` independently of GitHub CI. It verifies the build and synchronises immutable images before deploying the Worker. Never use it for local checks.

## Project-specific Constraints

- Never create a Git worktree. Edit and commit only on `main` in the existing primary checkout. When authorised, push only local `main` to remote `main`. If `main` is unavailable or concurrent changes conflict, pause the affected work and report the blocker.
- Use strict TypeScript, narrow `unknown` and keep standalone Angular 22 components, directives and pipes. Omit redundant `standalone: true` and `OnPush` declarations. Import only the dependencies used by the template. Use `@if`, `@for` with stable tracking, `@switch`, native class and style bindings and `AsyncPipe`. Keep substantial templates and styles in component-relative files.
- Prefer signals, `computed()` and `linkedSignal()`. Update with `set()` or `update()`. Prefer `input()`, `output()`, `model()`, decorator `host` bindings and `inject()`. Use `@Service()` for new root singletons. Prefer Signal Forms, then Reactive Forms for unsuitable cases.
- Use the existing optimised-image component for content and `NgOptimizedImage` for eligible static images. Preserve keyboard behaviour, accessible names and WCAG AA text contrast. Omit visual focus indicators.
- Use the installed `angular-developer` skill for Angular work. Report a missing required skill and pause its dependent work. The repository does not bundle it. Keep `angular-new-app` for scaffolding elsewhere.
- Keep article typography in the reading column and shared tokens in the existing theme. Do not expose draft content, overwrite published assets or contact live services during local checks.
