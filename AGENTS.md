# dogitect

## Project layout

- `src/app/`: Angular 22 SPA, with lazy routes in `app.routes.ts`, feature views in `features/`, and shared UI in `shared/`.
- `src/shared/`: Framework-independent content, image, contact and page metadata shared by the app, build scripts and Worker.
- `workers/`: Cloudflare Worker for static assets, HTTP status, and server-side document metadata. When changing routes or SEO, check both the Angular router and Worker; reuse the shared metadata helpers.
- `content/insights/` and `content/projects/`: public content. Write complete articles in `content/insights/<slug>/article.md`. Keep PDFs on the existing public asset host. The Projects route imports its catalog directly from `content/projects/projects.json`. Edit these sources rather than the generated JSON in `.angular/site/content/`. Do not hand-edit the generated image manifests.

## Web design

- Follow the project owner's web design requirements and the site's established design in `DESIGN.md`.

## Angular and TypeScript

- Use strict typing, prefer inference where clear, and narrow `unknown` instead of using `any`.
- Use standalone components, directives, and pipes. Omit redundant `standalone: true` and explicit `OnPush` (the Angular 22 default). Lazy-load feature routes and keep imports limited to the directives and pipes actually used rather than importing `CommonModule`.
- Prefer signals for local state, `computed()` for pure derived state, and `linkedSignal()` for writable state that follows another signal. Update state with `set()` or `update()`.
- Prefer `input()`, `output()`, and `model()` for component APIs; declare host bindings and listeners in decorator `host` metadata. Prefer `inject()` and use `@Service()` for new root singletons.
- Keep components focused and templates simple. Use `@if`, `@for` with stable tracking, and `@switch`, native class/style bindings, and `AsyncPipe` for template observables. Keep substantial templates and styles in component-relative files.
- Prefer Signal Forms for new forms; use Reactive Forms over template-driven forms when Signal Forms are unsuitable for complex validation or dynamic controls.
- Use the existing optimized-image component for content images and `NgOptimizedImage` for eligible static images. Preserve keyboard access, focus management, accessible names, and WCAG AA contrast; check changed UI with axe when available.

## Local verification

- Install with `bun install --frozen-lockfile`. Use `bun run start` for development and `bun run build` for the production build. These entry points generate content and image manifests from the checked-in sources. Draft articles are included by the local start script, not the normal production build.
- Follow the [engineering guide](docs/engineering.md) for the complete CI sequence. Run `bun run scripts/smoke-production.ts` and `bun run test:browser` against a fresh production build. The browser check uses locally installed Chrome.
- Use the repository's `angular-developer` skill for Angular guidance. The `angular-new-app` skill is for scaffolding new apps, not modifying this one.
