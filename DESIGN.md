---
version: alpha
name: DOGITECT
description: Leon Xia’s seasonal cabin, project catalogue and publications.
colors:
  background: '#0c1012'
  primary: '#f1f3f2'
  on-surface: '#cad1d2'
  muted: '#9faeaf'
  error: '#efb6a4'
  prose:
    background: '#0c1012'
    surface: '#141b1e'
    text: '#cad1d2'
    link: '#a7d7c6'
    muted: '#9faeaf'
    rule: '#293135'
typography:
  display:
    fontFamily: Inter
    fontWeight: 500
    letterSpacing: '-0.062em'
  menu-link:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
  label:
    fontFamily: IBM Plex Mono
    fontSize: 11px
    fontWeight: 400
    lineHeight: 16px
  article-heading:
    fontFamily: Inter
    fontSize: 2.9375rem
    fontWeight: 500
    lineHeight: 3.3125rem
    letterSpacing: '-0.055em'
  body:
    fontFamily: Inter
    fontSize: 1.1875rem
    fontWeight: 400
    lineHeight: 2rem
  form-action:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: 400
rounded:
  square: 0px
  code: 0px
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
  navigation-toggle:
    size: 44px
  article:
    backgroundColor: '{colors.prose.background}'
    textColor: '{colors.prose.text}'
    typography: '{typography.body}'
  article-link:
    backgroundColor: '{colors.prose.background}'
    textColor: '{colors.prose.link}'
  article-footnote:
    backgroundColor: '{colors.prose.background}'
    textColor: '{colors.prose.muted}'
  contact-submit:
    backgroundColor: transparent
    textColor: '{colors.primary}'
    typography: '{typography.form-action}'
    rounded: '{rounded.square}'
  contact-error:
    textColor: '{colors.error}'
  skip-link:
    backgroundColor: '{colors.prose.background}'
    textColor: '{colors.primary}'
---

# DOGITECT — The cabin

Leon Xia is an AI & Cloud Solutions Architect. The [home page](src/app/layout/hero-background/hero-background.html)
opens directly on a cabin at Victoria Peak. Keep the wordmark, menu and **Hi**
in the DOM so navigation works independently of WebGPU.

## Navigation

Use the same [header](src/app/layout/navigation/navigation.html) on every page.
Place the white DOGITECT wordmark at the upper left and a three-line menu
button at the upper right. Use Inter at weight 650 and 18px on desktop, 16px
up to 760px. At 1440 × 900 align the wordmark and greeting about 49px from
the left edge. On phones use a 22px inset. Allow for device safe areas.

Keep [site links](src/shared/seo/pages.ts) in the order Overview, Projects,
Insights, Blog, About and Contact. Show GitHub as a secondary link in the
menu. Overview matches only the root. Mark the current section with heavier
text, including on its detail pages. Escape dismisses the menu and returns
focus to the toggle.

Preserve the skip link, tab order and 44px primary controls. Keep keyboard
and pointer focus free of outlines and colour changes. Check WCAG AA contrast
over actual image crops.

## Home

Fill the viewport with the same cabin through four seasons. Switch to the
portrait composition at aspect ratios up to 1.11. Keep the front door,
doorstep and roof aligned as the still gives way to the rendered scene.
Start with a tiny rendering of the current light, then show the matching
high-resolution still at full opacity. Do not cover it with a grey wash,
spinner or progress line. Only the live canvas fades in, over 380ms after
its first frame finishes. Skip the fade for reduced motion. Match the
static and live crops so the roof, firewood and doorway stay in place.

Set **Hi** in white at the lower left. Keep the live scene responsive to
weather even when the weather controls are absent.

- Follow Hong Kong time. Morning light comes from the right and evening light
  from the left. The Sun can be outside the frame or behind the ridge.
  Keep the porch shadows, indoor lamplight, stars and reflections consistent.
- Let clouds, branches and rain respond to observations. Keep trunks, eaves
  and furniture steady. Swifts enter from outside the frame. Occasional
  meteors pass behind the treeline in clear night skies.
- On 31 October in Hong Kong, place two carved pumpkins of different sizes
  in front of the firewood. Show the rind in daylight and two independent
  flames with reflected light on the boards at night.
- With reduced motion, keep changes in daylight and still compositions.
  Suppress continuous movement, lightning and meteor playback. If WebGPU
  is unavailable, show the seasonal still with the same framing and dates.

Only **X** on the home page reveals the [preview controls](src/app/layout/hero-background/scene-preview.html)
and the weather symbol immediately left of the menu. Include Hong Kong in its
accessible name. The symbol opens the live observations and their times.
Separate preview values from live readings and indicate missing observations.
Remove the symbol and its popover when the preview closes.
Centre the time track on the viewport, with
equal space for the time and **Live**. Keep the native range input 44px high
and support dragging and arrow keys. Use a 3px track and a 14px thumb.
Use one row above 1180px. From 761px through 1180px place the timeline above
the date and seasons. At 760px and below stack date, timeline and seasons.
Weather and time each have a **Live** control.
**Halloween** selects 31 October at 19:30 HKT and keeps the chosen weather.
The time slider, **Sunrise** and **Sunset** retain that date. Choosing an
ordinary month or season leaves it. **Meteor** plays once and restores the
previous selection. Escape closes an open popover first. Press **X** again or use
**Close preview** to restore live time and weather.

## Projects

The [full-screen accordion](src/app/features/projects/projects.html) follows
[the catalogue](content/projects/projects.json) in order. Arcus opens first.
Expand each panel in place with its own artwork, brand colour, name, status
where supplied, description and external link. Keep the other seven names
visible on narrow vertical strips. At widths up to 760px stack horizontal
rows and allow scrolling on short screens.

Open a panel on deliberate hover, click, tap or keyboard activation. Keep a
stationary pointer from changing selection as panels move. Arrow keys move
between projects. Home and End select the first and last. Keep collapsed
links out of the tab order. Skip panel transitions for reduced motion.

Keep the [six existing detail pages](src/shared/project-details.ts) available
by direct URL. Show the project artwork beside the text on desktop and above
it on phones. Include a return link to Projects, the next project and any
related engineering note. Preserve the five product links and Etra's
**Contact Leon** action. Identify Krios traffic as simulated.

## About and contact

Keep Leon's name and both introductory paragraphs on About. Preserve
`/services` for direct visits only. Place text, the form and confirmation
on the shaded side of the winter cabin still. Use one column on phones.

Keep [contact fields](src/app/features/contact/contact.html) transparent with
a bottom rule. Show associated error text and focus the first invalid field.
Announce delivery errors and keep the message visible if delivery is uncertain.
After acceptance, let **View confirmation** retry navigation without resending.

## Reading

Use the spring portrait for Blog and the autumn portrait for Insights.
Pair each cover with an ordered list. Each row links its date, category,
title and short summary together. Separate adjacent
entries with a single rule. Let copy wrap and highlight the title only
on hover. Stack the cover above the first entry on phones.

Use local Inter for headings and prose, and IBM Plex Mono for labels and
code. Limit the [reading column](src/app/features/blog/_reader.scss) to 690px.
At a 16px root size use 19/32px body text and a 47/53px H1 on desktop,
17/28px and 34/39px on phones. Use left alignment, underlined links and
natural wrapping. Keep code and tables scrollable within the column.
Preserve figure proportions, captions, full-size links and footnote returns.

Place Leon's name, date, category and any **Draft** label near the original
article heading. Label each report **Report excerpt** and show its date,
topic and full page count. Provide **Download PDF** below the outline and a
link to read the complete report after the excerpt.

At 1200px and above, put **On this page** in a 268px sticky column on the
right, 38px below the header. Indent H3 links by 16px. Highlight the current
section without reflow. Below 1200px open the same outline in a bottom
dialog up to 86dvh high. Move focus to Close on opening and return it to
the trigger on dismissal. Omit the control and column for short posts with
no sections. See [reading links](docs/engineering.md#reading-links).

Keep the [dark palette](src/styles/_theme.scss) through loading, errors,
autofill, script-free pages and the centred 404. Privacy and DOGITECTBot
retain direct URLs and the utility footer.
