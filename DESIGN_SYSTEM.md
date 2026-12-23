---
title: Design system
type: spec
status: active
owner: Prem
updated: 2026-10-29
summary: Tokens, type scale, mono text, glass surfaces and card/media rules.
tags: [area/design-system]
related: [FRAMEWORK.md, MOTION.md]
---
# Portfolio design system

`dist/tokens.css` owns the foundation tokens. `dist/design-system.css` maps them
to the interface. Text size, spacing, letter spacing and line spacing offer
Small / Medium / Large presets. Header and body weight are independent and each
offers Thin (300), Regular (400), Medium (500) and Bold (600). Defaults are Medium size and
spacing, with Regular weight. Settings persist locally through
`dist/design-system.js`; existing shared text-weight settings migrate to both
new weight controls.

| Control | Root attribute | Tokens |
| --- | --- | --- |
| Text size | `data-type-size` | `--type-scale`, semantic `--font-size-*` roles |
| Spacing | `data-space-size` (xsmall .6, small .8, medium 1, large 1.2, xlarge 1.45, xxlarge 1.75) | `--space-density`, 4px spacing scale, semantic gaps |
| Section spacing | `data-rhythm-size` (xsmall .5, small .75, medium 1, large 1.35, xlarge 1.75, xxlarge 2.25) | `--rhythm-scale`, multiplying the `--space-page-rhythm-*` gaps between sections on top of Spacing |
| Logo size | `data-logo-size` (small .75, medium 1, large 1.4) | `--logo-scale`; the logo strip sizes from `--space-base`, so Spacing never changes it. Centred, the strip sits on the middle four of six columns like the heading |
| Header weight | `data-heading-weight` | `--font-weight-heading` |
| Body weight | `data-body-weight` | `--font-weight-body` |
| Letter spacing | `data-type-tracking` | heading, card, body and label tracking |
| Line spacing | `data-type-leading` | heading, card, body, reading and label leading |

The Medium composition uses a native system sans, regular headings and body,
a restrained
type scale, 66-character reading measures and a 4px spacing unit. Home and detail
headings share size, weight, tracking and leading. Labels sit close to titles;
larger gaps separate content sections. Small and Large vary one axis at a time.

Navigation uses the same eyebrow scale for quiet inactive labels and utility
icons. `--nav-item-hover` is the lighter interaction wash; `--nav-active` is a
slightly denser selected surface, with both values adapted to light and dark
themes. The bottom liquid dock uses its own `--dock-outline` token so its
perimeter stays much quieter than the glass fill and reflections; its outline
does not add a second drop shadow.

Control styling lives in **Design → Controls**: Ghost, Outline or Glass globally,
with Inherit or an explicit variant for Navigation, Project controls, Carousels,
Assistant suggestions and Utilities. Precedence is element/enclosing-group
`data-control-style="ghost|outline|glass"`, then the saved group override, then
the global choice. `control-style.js` applies `.control-ghost`, `.control-outline`
or `.control-glass` to current and newly rendered controls. Components keep
their sizing and rounding; all variants share focus and press feedback.
Ghost is transparent at rest with visible hover/focus feedback, Outline uses
the quiet nav hairline, and Glass uses the illuminated glass material. Composite
navigation applies its material to the outer silhouette and feedback to its
links. Composer inputs retain their readable input surface. **Glass cards** is
independent. Migration and rationale are recorded in [ADR-012](docs/decisions/ADR-012-controls-have-inherited-variants.md).
Control ink follows the surface that is actually painted. Always dark glass applies
its light-on-dark palette to Outline and Glass, which paint smoked glass (denser
over a light page, and extended to the header Go Back/Previous/Next buttons);
Ghost paints no surface, so it keeps the theme ink. Ghost navigation borrows the
Outline surface while one of its menus is open, so the menu never sits bare on
page content. In both themes every control label holds 4.5:1 and every icon
3:1 in all three variants. Controls share the cards' material and read by
tone, never by a line: light Outline is the composer's own glass
(`--control-surface-rgb`/`--control-surface-alpha` resolve to `--nav-glass-rgb` and
`--dock-glass-alpha` in both themes, so the nav and composer are one material), with
`--control-glass-ink` secondary ink dense enough to hold 4.5:1 over black; light Glass
keeps the neutral card-grey glass-button body with `--muted` ink. The current or
hovered item lifts to the lighter `--panel` tone. No control edge is stronger than the card edge: Outline uses
`--image-edge` in both themes and Glass has no border. The label or icon
identifies each control, so no 3:1 edge is needed or wanted. The menu re-measures its
width whenever an item resizes, so the reader text size never clips the last
item. All of this is checked by `tests/visual/control-contrast.spec.mjs`.
Connected items (the menu links and buttons, and the Theme and Text size groups)
share one selection pill, an independent element behind the labels
(`selection-pill.js`, `.selection-pill`). It marks the selection only: it rests on
the current item and glides to a newly selected one over
`--selection-pill-duration`. Hover and keyboard focus on any other item show a
faint wash of the same fill on that item (`--selection-hover-opacity`), so the
pill never leaves the selection. The pill moves without animation under reduced
motion or with site animation off.
**Reverse** (`.button-reverse`, tokens `--button-reverse-*`) is a section's one primary action: an ink fill with page-coloured text, so it flips with the theme. It overrides whichever control variant its group uses. Mark the primary action with `data-section-cta`; **Design → Controls → Reverse primary buttons** (`prem-section-cta-reverse`, off by default) paints it as Reverse. Primaries: Contact's LinkedIn; each home hero project brief's prototype action, or Read more without one; each project page's View prototype, or Watch prototype without one. Measured contrast is 14.9:1 light and 17.2:1 dark at rest, at least 10.5:1 on hover. Like the nav, every one of these buttons scales to `--card-hover-scale` on hover and `--glass-button-press-scale` while pressed (the shared `control-surface` behaviour). The `#system` specimen shows it under Buttons, and `tests/button-reverse.mjs` covers it.
Footer contact controls follow the global/Utilities variant. Their text-labels-versus-icons option changes presentation only, including for older saved profiles.

Project details use an unlabeled three-sentence context introduction, followed
by Role, Highlights and Key work. `--space-detail-context` separates it from
the shared summary; `--space-detail-sections` separates the introduction from
the project facts. Both default to 32px and follow the spacing preset.

Temporary navigation layers live in fixed `.motion-viewport` containers with
paint containment. Their retained pages, morphs and offscreen motion cannot
increase document scroll bounds. The live page clips displaced cards during
route changes; touch devices suppress scrollbar indicators for that interval.
Normal vertical scrolling remains available, and horizontal page overflow is
clipped without creating a nested scroller.

Image padding, card gap, card rounding and page-edge sliders
remain independent fine adjustments. Preset changes remeasure the current layout
and images without replacing card nodes. Changes are held while a card transition
is active. Hover physics, theme palettes and glass materials are unchanged.

Image size presets have been removed. Landscape images use a fixed maximum
width of 1000px and align to the card text edge. Portrait images use a maximum
width of 600px and maximum height of 700px, centred in their holding frame.
Detail frames follow the source ratio and stop at the same cap as the image, so
unused vertical space is not left above or below it. All images preserve their
source ratio and fit within the available container. The still, hover video,
edge and liquid canvas share the same bounds. Image padding defaults to zero;
the padding sliders remain available for intentional spacing. Masonry includes
the image frame in its placement height.

Nested card shapes follow `inner radius = max(0, outer radius − padding)`.
The card's computed rounding and smallest configured inset define the holding
frame; full-bleed frames share the outer radius. Image padding is subtracted
once more for the screenshot. Letterbox space does not count as padding, so
centred portraits retain their rounding. The image, its single subtle edge and
the liquid canvas share these bounds and radius, including during morphs and
Escape reversals. Image radii are clamped to half the shortest image dimension.

Image corner rounding is a separate `--image-rounding` control, defaulting to
6px with a persisted 0–32px slider. It directly controls screenshot rounding,
independent of card rounding and padding. The holding frame's background keeps
its nested radius, while native screenshots, their subtle edges and liquid masks
share the selected image radius. The holding frame does not clip these elements
again, including in full-bleed mode and detached transition frames. Screenshot
radii are clamped only to half the shortest image dimension.

The supplied Tracr JPEG has white matte corners baked into its source. Its
34px source corner mask scales with the fitted image and provides a minimum
radius for that asset alone. Native images, video previews, hairlines and liquid
masks share it, including cloned motion frames. Other images keep the exact
rounding slider value; larger selected radii still apply to Tracr.

Portfolio documents can include an optional `videoUrl`, for example
`videoUrl: 'assets/sony-content-pipeline.mp4'`. The shared card/detail renderer
keeps the image as the still poster and adds a native muted, looping video over
it. A relative asset path or hosted video URL works. The source is assigned only
on hover (or keyboard focus on a device supporting hover); no idle preload or
WebGL video renderer is added. Both media keep their source proportions and
share image padding and rounding. Leaving the card restores the image; entering
again restarts the preview. Navigation, dragging, hidden tabs and disposal pause
playback. Motion snapshots omit video elements, and reduced-motion preferences
keep the still image. Only one hover preview plays at a time.

## The specimen page (`#system`)

`?dev=1#system` draws each component with the real renderers from synthetic fixtures with worst-case content (`dist/system-specimen.js`): six cards (a very long title and unbroken text, hero ratios 0.46, 1.0 and 1.6, a card with no media, a card with only a title), five project pages, and six page blocks (text, a huge metric, a long quote, a wide table, a wide and a tall captioned image). The media are four SVGs in `dist/assets/specimen/` at exact ratios (0.46, 1.0, 1.6, 2.33), so nothing depends on real projects. It is a route in the single page (ADR-011), only in developer mode: without `?dev=1` the hash falls back to Work. Nothing links to it and no fixture is a document. `tests/system-specimen.mjs` checks the fixtures; `tests/visual/system-specimen.spec.mjs` checks zero console errors and keeps one element-scoped baseline per component in `tests/visual/system-specimen.spec.mjs-snapshots/` (macOS only; the capture hides fixed chrome and uses reduced motion). Regenerate them on purpose with `npx playwright test tests/visual/system-specimen.spec.mjs --update-snapshots` after rebuilding, and check the count (17).

## Type scale, mono text and spacing tokens

**Type floors (setting `prem-type-floor`, off by default).** With it on, `dist/type-floor.css` sets caption and note sizes to at least 12px, makes `--font-size-reading` 16px at the Medium text size (it still follows the Text size and visitor text-size steps: 14.6px at Small, 17.8px at Large), uses tabular figures on years, metrics and times, and leads the sans stack with `system-ui`. The values are tokens (`--type-floor-min`, `--type-floor-reading`, `--type-floor-reading-min`, and `--type-scale-medium`, which twins the default `--type-scale`); `tests/type-floor.mjs` checks them. No literal font size was replaced with a role token: the role tokens scale with the Text size, so no literal equals one at every step.

**Text size** (Small / Medium / Large in Type and spacing) sets three root variables. `--type-scale` scales UI body and small text; `--reading-scale` scales project-detail and article reading prose (`--font-size-reading`, with `--font-size-detail-intro` at 0.91× reading for the description under the project title); `--heading-scale` scales hero, section and footer headings. Medium is the default.

| Text size | `--type-scale` | `--reading-scale` | `--heading-scale` | UI body | Reading prose | Detail intro | Hero heading at 1440px |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Small | .82 | 1.1 | .6 | 13.1px | 14.4px | 13.1px | 24.7px |
| Medium | .9 | 1/.9 | .68 | 14.4px | 16px | 14.6px | 28px |
| Large | 1 | 1.375 | .78 | 16px | 22px | 20px | 32.1px |

The body floor is 13px. The project detail and footer headings share the hero size.

**Heading size** (Type and spacing) sets `--heading-scale` on its own: Auto (default, follows Text size), Small .6, Medium .68, Large .78, Extra large 1.1, Display 1.5. Display gives a hero-style title (about 55px at 1280px with editorial headings). Its rules come after the Text size rules in `design-system.css`, so any choice other than Auto wins.

**Hero and project title alignment and space.** "Hero heading centred" (Home -> Hero; `data-hero-heading-align="center"`) centres the Home hero block (badge, `h1`, strapline and description, not in the split layouts) and also centres the project detail caption when the title sits above the picture (never when beside it). "Details title centred" (Project details; `data-detail-heading-align="center"`) centres the project detail caption above the picture on its own. "Details title space" (Project details; `data-detail-heading-space`) is Default, Roomy (`--space-detail-heading-roomy`), Spacious (`--space-detail-heading-spacious`), Extra spacious (`--space-detail-heading-grand`) or Stage (`--space-detail-heading-stage`) of room above the caption, with half as much below. All three are off by default and read by `project-media-focus.css`.

**Card titles as headings** (Cards -> Card content; `data-card-heading-style="heading"`, on by default). When on, `.project-card h3` and `.spatial-gallery-copy h3` use `--heading-article-size`, `--font-weight-heading`, `--line-height-card` and `--letter-spacing-card`; when off (`data-card-heading-style="body"`), they use the regular body text tokens (`--font-size-body`, `--font-weight-body`, `--line-height-body`, `--letter-spacing-body`).

**Eyebrow text role.** `.text-eyebrow` is the small uppercase label above a value: caption size, light weight, label tracking and the eyebrow ink (`--eyebrow-ink`, with a dark value). Detail-page fact labels (`[data-detail-fact] dt`) and the card tag row use it. The older `.eyebrow` class and the `.description dt` rules still exist and give the same look; new labels should use `.text-eyebrow`.

**Gradient text role.** `.text-gradient` is a reusable two-stop tint (`--text-gradient-from` / `--text-gradient-to`, with light and dark values in `tokens.css`). The About page's `.about-highlight` and the card results line (when Card details is on) use it; the declarations live once in `design-system.css`.

**Mono text role.** Monospace glyphs are wider than sans at the same size, so mono has its own step: `--font-size-mono` is 0.85× body (minimum 11px) and follows Text size. The `.text-mono` class applies the role (`--font-family-mono`, uppercase, label tracking and line height); no component uses it at present (the At a glance columns moved to the eyebrow role for titles and body text for items). The family is the system monospace stack, so the face differs by browser (SF Mono in Safari, Menlo in Chromium on macOS, Consolas on Windows).

**Other tokens added in `tokens.css`:** `--note-cards-offset`, `--note-cards-gap`, `--note-card-aspect`, `--note-card-padding`, `--note-card-radius`, `--note-card-fill` and `--note-card-media-width` (the note cards);  `--hero-gap`; `--brand-avatar-size`; `--dock-top`; `--overview-column-gap`, `--overview-list-gap` and `--overview-label-width`; `--feature-stage-padding-block` and `--feature-stage-fade`; `--stage-reveal-card-duration` and `--stage-reveal-backdrop-duration`. `--motion-lift`, `--hero-entrance-scale` and `--backdrop-enter-scale` are CSS twins of values in `motion-tokens.js`; `tests/motion-tokens.mjs` fails if they drift apart.
