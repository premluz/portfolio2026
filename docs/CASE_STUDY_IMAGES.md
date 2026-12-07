---
title: Case study detail images from a live product
type: guide
status: active
owner: Prem
updated: 2026-12-06
summary: How to capture product UI and compose 3200x2400 detail-page images on #191919, and where they go in the catalog. Worked example is Vodafone IoT.
tags: [area/images, area/project-detail, kind/process]
related: [MEDIA_ASSETS.md, CONTENT_MODEL.md]
---
# Case study detail images from a live product

This is how the Vodafone IoT images (`dist/assets/ui/vodafoneiot/vodiot-asset-01..07.png`) were made. Follow it for any case study whose screenshots come from a runnable app. [MEDIA_ASSETS.md](../MEDIA_ASSETS.md) covers what happens after the PNGs exist (regeneration, build, check).

## The house style

Look at the references before composing: `dist/assets/ui/tracr/`, `dist/assets/ui/playstation/`, `dist/assets/ui/merlin/`, `dist/assets/ui/gala/`.

- **Canvas** 3200x2400 PNG, background `#191919`.
- **Panes, not screenshots.** Each card, dialog or window is its own pane. Only the dark background shows between panes, never the app's grey page background. Capture each card as a separate element and place it. Do not crop a region that contains several cards.
- **Every pane is rounded** (40px radius on the canvas), even if the element is square in the product, such as a side drawer. White fill and a soft shadow: `box-shadow: 0 60px 160px rgba(0,0,0,.55)`.
- **Oversized to read crisp.** Show the UI at 2.6x to 3.4x its CSS size. Wide panes may run off the right or bottom edge as a strategic close-up. Small panes, such as a single dialog, are centred.
- **Text must be legible** at the size the detail page shows the image. If a label is unreadable in a contact sheet at 800px wide, scale up or crop tighter.
- **Research or diagram images** that only exist as a picture can be rebuilt in HTML inside one light pane on the same canvas, so type stays sharp (image 02 in Vodafone IoT).

## 1. Capture, at 4x density

Use the product's own Playwright and Vite, imported by absolute path. Do not add a dependency to the portfolio.

```js
const P = '/abs/path/to/Product'
const { chromium } = await import(P + '/node_modules/playwright/index.mjs')
const { createServer } = await import(P + '/node_modules/vite/dist/node/index.js')
const server = await createServer({ root: P, server: { port: 0 }, logLevel: 'error' }); await server.listen()
const base = server.resolvedUrls.local[0].replace(/\/$/, '')
const page = await (await chromium.launch()).newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 4 })
```

- **Window shots** use `page.screenshot()`. They are the 1440x900 viewport, for a full dashboard or a page with a dialog open.
- **Element shots** use `locator.screenshot()` on each card or dialog. Find cards by their visible heading. For example, the Vodafone Platform uses `page.locator('[data-slot="card"]').filter({ has: page.getByText('Network health', { exact: true }) })`.
- **Wait on real conditions**: a heading or text visible, then about 1–3 s for charts to settle. Do not wait for `networkidle`.
- **Hide dev chrome** with `page.addStyleTag`. The Vodafone Platform's scenario switcher is `details.fixed{display:none!important}`. Load `?scenario=default` for stable demo data.
- **Drive multi-step flows by role and name**, not coordinates. The Vodafone change-state drawer is reached by clicking:
  1. the checkbox "Select all SIMs on this page"
  2. the button "Select all"
  3. "Actions"
  4. "Change state"
  5. "New state"
  6. "Active.Live"

  Then wait for the text `SIMs valid for action (`.
- **Log each shot as `ok` or `FAIL`.** A failed element shot must not stop the run silently.

Write the raw captures to a scratch folder, not to the repo.

## 2. Compose, one HTML page per image

For each image, write an HTML file, then load it with `page.goto(fileURL)` at a 3200x2400 viewport and screenshot it. `page.setContent` will not decode `file://` images, so always write a file and `goto` it. Before the screenshot, wait for `Promise.all([...document.images].map(i => i.decode()))`.

The one helper everything uses places a CSS-pixel region of a 4x capture at a canvas position and scale:

```js
const S = 4 // capture density
// region {x,y,w,h} in the product's CSS px; scale = canvas px per CSS px
const crop = (file, { x = 0, y = 0, w, h }, left, top, scale) =>
  `<div class="pane" style="left:${left}px;top:${top}px;width:${w*scale}px;height:${h*scale}px">
     <img src="${fileURL(file)}" style="transform-origin:0 0;transform:scale(${scale/S});left:${-x*scale}px;top:${-y*scale}px">
   </div>`
```

```css
body { width: 3200px; height: 2400px; margin: 0; background: #191919; position: relative; overflow: hidden }
.pane { position: absolute; overflow: hidden; border-radius: 40px; background: #fff; box-shadow: 0 60px 160px rgba(0,0,0,.55) }
.pane img { position: absolute; max-width: none }
```

The inline styles here belong to a throwaway composition page, not to the site, so the portfolio's no-inline-style rule does not apply.

Vodafone IoT layouts, as starting points:

| Image | Content | Placement |
| --- | --- | --- |
| 01 | Dashboard window | `crop(win-dash, 1440x900)` at (260,300), scale 2.6. Bleeds right and bottom. |
| 02 | Research: roles to Novice and Power user | HTML rebuild in one light pane, (240,240), 2720x1920 |
| 03 | Two cards side by side | Each 374x455 at scale 3.4, 72px gap |
| 04 | Table with Actions dialog | `crop(win-actions, x:180, 1260x900)`, scale 2.6 |
| 05 | Change-state drawer | 716x712 at scale 2.9, centred |
| 06 | 4 KPI tiles, map card below | Tiles 274x269 at scale 2.9, 64px gaps. Map 1168x557 below. Bleeds right. |
| 07 | Two list cards stacked | Each 1168 wide at scale 2.6, 64px gap |

Measure each element's CSS size from the capture (pixel width ÷ 4) before setting `w` and `h`. Crop height to where the content ends, not to the element's box, if the element has empty space below.

## 3. Check before shipping

- Build a contact sheet of all outputs: a 3-column grid at 800px each on grey. Look at it once.
  - No grey gutters between panes.
  - Every corner is rounded.
  - No column or label cut mid-word unless the bleed is deliberate.
  - Text is readable.
- Confirm every file is 3200x2400 with `sips -g pixelWidth -g pixelHeight *.png`.

## 4. Where the files go

1. **Originals:** `dist/assets/ui/<projectslug>/<prefix>-asset-NN.png`, for example `dist/assets/ui/vodafoneiot/vodiot-asset-01.png`. Replacing a file with the same name needs no catalog change.
2. **Asset entries:** `content/catalog/assets.json` has one entry per image: `id` (for example `vodiot-asset-01`), `url` (`assets/ui/vodafoneiot/vodiot-asset-01.png`) and descriptive `alt` text. Add new entries next to the project's other assets.
3. **Placement:** in `content/catalog/projects/<slug>.json`, `blocks`. An image block references the asset by `mediaId`. Wide images take `layout: { span: 2, width: "page" }`. Group images in a `section` block with `items`, and put a text block (`label`, `title`, `paragraphs`) before each group. Block shapes are in `dist/content-blocks.js` and [CONTENT_MODEL.md](../CONTENT_MODEL.md).
4. **Regenerate and verify:**
   1. `npm run images`. If Homebrew's python3 lacks Pillow, run `/usr/bin/python3 scripts/optimise-images.py`, then `node scripts/build-backgrounds.mjs`.
   2. `npm run build`.
   3. `npm run check`.

   Never edit `dist/assets/optimised/` or `dist/content/` by hand.

## Keep the scripts

Scratch folders are cleared. If the product UI will change again, save the capture and compose scripts next to the product (for example `<Product>/scripts/portfolio-shots/`) so the next agent can re-run them rather than rebuild them.
