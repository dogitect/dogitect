---
version: alpha
name: DOGITECT
description: Leon Xia’s photography-led portfolio and insights.
colors:
  background: '#000000'
  primary: '#f5f5f7'
  surface: '#1c1c1e'
  on-surface: '#e5e5e7'
  muted: '#98989d'
  insight-description: '#bfbfc2'
  accent: '#8ab4f8'
  accent-hover: '#aecbfa'
  error: '#ff453a'
  prose:
    text: '#f0f6fc'
    link: '#4493f8'
    muted: '#9198a1'
  bot:
    background: '#ffffff'
    primary: '#1c1c1e'
    surface: '#f5f5f7'
    on-surface: '#323235'
    muted: '#595960'
    accent: '#1459a8'
    accent-hover: '#0b4180'
typography:
  hero:
    fontFamily: Inter
    fontSize: 3rem
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: '-0.02em'
  page-heading:
    fontFamily: Inter
    fontSize: 2.25rem
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: '-0.02em'
  body:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.6
  menu-link:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: 400
  insight-counter:
    fontFamily: Inter
    fontSize: 0.75rem
    fontWeight: 500
  insight-title:
    fontFamily: Inter
    fontSize: 2.25rem
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: '-0.02em'
  insight-subtitle:
    fontFamily: Inter
    fontSize: 1.125rem
    fontWeight: 400
    lineHeight: 1.6
  insight-description:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.6
  form-action:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: 500
  prose:
    fontFamily: Inter
    fontSize: 1.125rem
    fontWeight: 400
    lineHeight: 1.6667
    letterSpacing: '-0.01em'
rounded:
  square: 0px
  focus: 4px
  code: 6px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
  4xl: 80px
components:
  footer-copyright:
    textColor: '{colors.muted}'
    backgroundColor: 'rgb(0 0 0 / 82%)'
  text-link:
    textColor: '{colors.accent}'
  text-link-hover:
    textColor: '{colors.accent-hover}'
  navigation-toggle:
    size: 44px
  navigation-menu-link:
    backgroundColor: '{colors.background}'
    textColor: '{colors.primary}'
    typography: '{typography.menu-link}'
    rounded: '{rounded.square}'
  insight-title:
    textColor: '{colors.primary}'
    typography: '{typography.insight-title}'
  insight-subtitle:
    textColor: '{colors.on-surface}'
    typography: '{typography.insight-subtitle}'
  insight-description:
    textColor: '{colors.insight-description}'
    typography: '{typography.insight-description}'
  insight-action:
    textColor: '{colors.primary}'
    rounded: '{rounded.square}'
  insight-action-hover:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.background}'
  insight-article:
    backgroundColor: '{colors.background}'
    textColor: '{colors.prose.text}'
    typography: '{typography.prose}'
  insight-article-link:
    backgroundColor: '{colors.background}'
    textColor: '{colors.prose.link}'
  insight-footnote:
    backgroundColor: '{colors.background}'
    textColor: '{colors.prose.muted}'
  contact-submit:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.background}'
    typography: '{typography.form-action}'
    rounded: '{rounded.square}'
  contact-submit-hover:
    backgroundColor: '{colors.on-surface}'
    textColor: '{colors.background}'
  contact-error:
    backgroundColor: '{colors.background}'
    textColor: '{colors.error}'
  skip-link:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.background}'
---

# DOGITECT

## Overview

DOGITECT is Leon Xia’s personal site for visitors who want to see what he builds, read his notes, or start a conversation. One photograph fills the opening screen, “Hi” sits near the bottom, and a small menu toggle lets visitors choose where to go. About gives the introduction the same scale with a centered line of text. The Insights index uses that scale for individual cases.

Articles use a continuous reading column and the contact page is a centered, single-column form. Carry the same black canvas, pale type, and quiet navigation between these layouts. The YAML front matter records the site’s design values. Update it alongside the Sass and component sources when those values change.

Give the work the foreground and leave the signature in the margin. The first impression should feel composed. Let visitors discover the technical craft as they use the site, from the way a photograph holds its crop on a phone to the way an insight card settles after a keystroke.

## Colors

- **Canvas and type.** Pure black is the site background. Use `primary` for titles and strong actions, `on-surface` for body copy, and `muted` for secondary information such as dates. In Sass these text roles are `--color-on-background`, `--color-on-surface`, and `--color-on-surface-variant`.
- **Surfaces.** `surface` backs media. Contact fields use a muted bottom rule.
- **Interaction.** `accent` marks ordinary links, the global focus outline and selection. `accent-hover` is `--color-accent-variant`. The contact submit uses a white fill with black text. Use a brighter rule for field focus and a red rule for errors. Keep all rules 1px high and show field errors directly below the affected controls. Associate each error with its control for screen readers.
- **Article body.** Rendered Markdown has a scoped palette for prose, underlined links, and notes. The `#3d444d` article rule marks quotes, footnotes, tables, and code blocks. Keep those roles inside `.article-prose`.

The direct-access DOGITECTBot page uses the Privacy reading column with a fixed light palette, including its menu and footer. All other pages retain the dark palette.

Shared colors live in `@src/styles/_theme.scss`. Article colors live in `@src/styles/_article.scss`.

## Typography

Load Inter from Google Fonts for interface text and prose. Use the system sans-serif fallback while it loads. Use weight 400 for text, 500 for headings and actions, and 600 for emphasis. Keep code monospaced. Use the browser’s default root size so the scale follows reader preferences.

| Role                                             | Desktop  | Tablet   | Phone    |
| ------------------------------------------------ | -------- | -------- | -------- |
| Home greeting, About introduction and error code | 3rem     | 2.5rem   | 2.25rem  |
| Page titles and insight names                    | 2.25rem  | 2rem     | 1.75rem  |
| Card titles                                      | 1.375rem | 1.375rem | 1.25rem  |
| Insight subtitles                                | 1.125rem | 1.125rem | 1rem     |
| Body, form fields and actions                    | 1rem     | 1rem     | 1rem     |
| Navigation, dates, labels and copyright          | 0.875rem | 0.875rem | 0.875rem |
| Insight counter                                  | 0.75rem  | 0.75rem  | 0.75rem  |

Use 600 weight for Insight article titles and headings. Scale the title from 1.75rem to 2.5rem, sections from 1.625rem to 2rem and subsections from 1.3125rem to 1.75rem. Let longer titles wrap into balanced lines. Separate sections with white space. Set prose at 1.125rem with a 1.875rem line height, or 1rem with a 1.625rem line height on phones. Leave 1.5rem between paragraphs.

On stacked Insights cards, keep the right edge of the copy within 61.8% of the viewport width and cap the column at `48rem` including the left inset. In the reading layout, keep subtitles within `28em` with a 1.5 line height and descriptions within `50ch`. Let both wrap in full.

See `@src/styles/_theme.scss`, `@src/index.html`, `@src/styles.scss` and `@src/styles/_article.scss`.

## Layout

| View                 | Composition                                                                                                                                                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Home and About       | Both photographs fill the viewport. Home places the slogan at the lower left on desktop and centers it along the lower edge on tablet and phone. About centers its title and adjusts the crop to keep the hiker and wooden staff in frame. |
| Insights             | Stack viewport-sized cases when the viewport has room for the copy. Frame the image subject to the right. On smaller screens, use a 4:3 image above each case’s text and article link.                                                     |
| Projects             | Fill the viewport with five adjoining panels, each featuring a still life. Expand one horizontally on wide screens or vertically in portrait and below 64rem.                                                                              |
| Articles and Privacy | Center the reading column. Align both edges of Insights titles, prose, figures and captions up to `57rem` wide. Use `53rem` for Privacy. Keep `3.5rem` side padding (`1.25rem` on phones).                                                 |
| Contact              | Center the form in a container up to `56rem` wide. Keep fields and copy left-aligned and make the submit button full-width on phones.                                                                                                      |

The shared container caps at `1440px`, with `16px`, `32px`, and `64px` side gutters for phone, tablet, and desktop. Shared breakpoints are phone through `767px`, tablet from `768px` through `1024px`, and desktop from `1025px`. Keep the fixed navigation, hero text, and footer clear of device safe areas. The copyright is vertical at the lower right on larger screens and horizontal at the lower left on phones. Set it in the muted text color over a small, translucent black backing so the signature stays legible across photo crops. On mobile Insights it follows the last case in the page flow. On phone-sized Contact, Projects, Insights and Privacy pages it stays at the end of the document so scrolling text remains clear. The home page leaves that space to the photograph and slogan.

See `@src/styles/_responsive.scss` and `@src/app/app.html`.

## Elevation & Depth

Create depth through photographs and layering. The navigation menu and contact form are flat. The stacked insight view uses shadow as one case slides over the previous case. The Insights index uses unmasked photographs. Place the case counter directly on the photograph without a background. Keep the menu icon and the text on photographs free of shadows. Check the actual crop and contrast at every affected breakpoint.

## Shapes

Keep menus, cards, form fields, insight actions, and photographs square-edged. Use the small `4px` radius for the default link focus outline, `6px` for article code and code blocks, and the full radius for scrollbar thumbs. Contact fields are transparent with a single bottom rule. The insight action is an outlined rectangle and the contact action is a solid rectangle.

## Motion & Micro-interaction

Use short transitions to show a state change. Ordinary links take `150ms` to change color with `ease`. The menu opens with a small vertical translation and fade over `300ms` with `cubic-bezier(0.4, 0, 0.2, 1)`. The shared image component supports a `320ms` `ease-out` fade. Home and About images opt out.

On About, reserve the final heading width and reveal one character every 85 ms after a 250 ms delay. A thin caret follows the visible text and disappears after the last character. Keep the complete accessible heading available throughout. With reduced motion, show the full introduction immediately and skip route transitions.

Scrolling through the wide Insights view brings the next card up while the current case scales down slightly and dims. Keep inactive cards out of the focus order. Honor `prefers-reduced-motion` in new interactions. In the stacked view, Up moves back one card and Down moves forward one card. With focus on the card region, `k` and `j` perform the same respective actions. Each key transition takes 680 ms, followed by a 30 ms pause before the next press can move another card. With reduced motion, The Insights index uses the same reading layout as phones.

See `@src/styles/_animations.scss` and `@src/app/features/insights/card-animation.ts`.

## Voice & Content Strategy

Write in plain English. Use first person for Leon’s introduction and notes. Give each article a title, a one-line positioning statement, a brief description and a “Read More” link. Keep loading, empty, and error copy short and specific to the content. Offer “Try again” where a retry is available. The contact action reads “Send” and changes to “Sending…” while the Worker handles the message. After a successful submission, show the centered English confirmation on `/contact/thank-you`.

Edit authored content in `content/insights/` and `content/projects/`. Use the [current source and image paths](docs/engineering.md#content-and-images).

## Components

- **Navigation and shell.** Keep the 44px menu toggle in the upper right. The open menu is a compact black list. Keep Privacy accessible by direct URL only, with no links in the site interface. Mark the current route and preserve keyboard traversal, Escape dismissal, and the shell’s skip link. See `@src/app/layout/navigation/navigation.html` and `@src/app/app.html`.
- **Insight case.** Show the title, subtitle and Read More link over the photograph in the stacked layout. In the reading layout, include the description and any available byline and date below the subtitle. Give the destination link an accessible name that includes the insight title. See `@src/app/features/insights/insights.html`.
- **Insight article.** Start the prose directly below the title, optional byline and last updated date. Keep cover photographs and subtitles on the index and PDF covers. Show reading progress in a fixed 3px accent bar along the top of the viewport at every width. Keep the linked contents list with right-aligned, two-digit page numbers on the PDF cover only. Center the Mermaid diagram on black and align the PDF download with the left edge of the prose after the last paragraph. See `@src/app/features/insights/insight-article.html`.
- **Project card.** Start with the first panel open. Show each full project name in its brand colour without a separate mark. Keep all names visible and show the description and bottom Visit Project link only on the open panel. Use mouse movement or the panel button to switch projects. Animate the panel size and reveal the text after it has room. Keep the still life at its open size and clip it to the panel throughout the transition. Fade the close-up on collapsed rows without panning the image. Skip transitions for reduced motion. See `@src/app/features/projects/projects.html`.
- **Contact form.** Keep accessible field labels, associate error descriptions with their fields, and announce delivery errors to assistive technology. Keep error descriptions visually hidden. Only the red rule appears below an invalid field or a failed submission. On the confirmation page, center the heading and reply-time message. Maintain a clear focus treatment and at least 44px of height for text inputs and the submit action. See `@src/app/features/contact/contact.html`.
- **Optimized image.** Use the shared `NgOptimizedImage` wrapper for photographic content. Supply dimensions or an aspect ratio where needed to reserve space, match `sizes` to the rendered layout for responsive candidates, and set the crop by view. Prioritize the main above-the-fold image and lazy-load offscreen media. See `@src/app/shared/optimized-image/optimized-image.html`.
- **Not found.** Reuse the centered white status code and heading for missing routes and content. See `@src/app/shared/not-found-view/not-found-view.html`.

## Do's and Don'ts

- Give a full-bleed image enough space to carry the introduction. Keep extra labels, badges, and calls to action out of the Home and About compositions.
- Preserve the subject and text contrast when selecting a photo or changing its crop. Check focus indicators against the surfaces and images they appear on, and verify WCAG AA contrast for essential text and controls.
- Keep article typography scoped to the reading column. Extend existing theme variables and component styles when applying a shared design decision.
- Keep the phone insight sequence in normal reading order. Preserve access to every case and link through touch and keyboard navigation.
