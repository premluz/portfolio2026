---
title: Progress log
type: log
status: active
owner: Prem
updated: 2026-10-26
summary: Append-only record of meaningful work, what was verified, and what is left, newest first.
tags: [area/docs, kind/process]
related: [TASKS.md, PROJECT_STATE.md]
---
# Progress log

## 2026-11-29 Hero project carousel for Merlin (TASK-074)
Click-driven scene picker on Merlin's hero stage, behind a new setting (off). Scroll still explodes the first scene; clicking *Asset detail* collapses the portfolio onto its ground, cross-fades the flat grounds and explodes Zenith's asset page from the same footprint (700 ms, reversible mid-swap, instant under reduced motion). Second scene loads only after the first has exploded or when the picker is reached. `exploded-view.js` split into pure geometry and `exploded-stage.js` (DOM) to stay under 200 lines.
Evidence: tests/exploded-view.mjs passes; headless check described in TASK-074. `npm run check`: 163 of 185 pass; the 22 failures are content and component tests (categories, years, logos, serviceArtMotions, transitions, module-graph budget) unrelated to the exploded view, consistent with the owner-edit failures in PROJECT_STATE.md.
Risk: picker placement over the slab edge and the hover tint in one captured panel are owner calls; slow phones untested with two sets.

## 2026-11-28 Merlin's hero always dark (TASK-071)
On owner request Merlin's hero project shows its dark captures whatever the site theme. New optional scene field `scheme` ('light' | 'dark', validated in `resolveScene`); `sceneTheme(scene,document)` returns it, or the site theme when absent, and replaces `siteTheme` in `ExplodedView`'s build and theme swap. Merlin's scene has `scheme:'dark'` and `edge:'dark'` on every layer (Bastion and Tracr already use dark edges). Documented under Themes in docs/EXPLODED_VIEW.md.
Evidence: tests/exploded-view.mjs passes with new checks (unpinned follows the site, pinned dark stays dark on a light site, unknown scheme throws, every Merlin layer has a dark twin and dark edge); `mirrorScene` keeps the pin. Headless Chromium at 1440x900 on the light site: all 7 Merlin layer images are the `.dark.` captures.

## 2026-11-28 Larger, lighter Bastion card shadow; subtler exploded shadows (TASK-071)
On owner request: the Bastion payment card's shadow was too small and heavy. It is now wider and reaches further below the card (`inset` 18% 10% -14% → 14% 3% -22% in `bastion-card.css`), softer (`--bastion-card-shadow-blur` 26px → 44px) and lighter (`--bastion-card-shadow` .35 → .24 alpha). Exploded panel shadows are slightly lighter (`--exploded-shadow` .13 → .10 alpha).
Evidence: tests/bastion-card.mjs and tests/exploded-view.mjs pass. Headless Chromium at 1440x900, Bastion fully exploded: the card's shadow is a wide, soft pool below it.

## 2026-11-28 Exploded shadows use a real blur (TASK-071)
The owner still saw hard grey rectangles behind lifted panels after the box-shadow retune. Cause: an outer `box-shadow` paints only outside the shadow rectangle, so the solid core (`--exploded-shadow`) kept a hard edge where it met the blur; with spread below blur it even showed a step. The shadow rectangle now uses `filter:blur(var(--exploded-shadow-blur))` (36 capture px, gaussian), which feathers both sides of the edge; `--exploded-shadow-spread` is removed. This corrects the entry below: the hard columns under Vodafone's stat cards were these shadow cores seen through the gaps between cards, not the slab edges (hiding the edges in that check had also changed which layers were in view, so it proved nothing).
Evidence: tests/exploded-view.mjs passes. Headless Chromium at 1440x900, 2x crops: Vodafone under the stat cards shows a soft haze and no columns; Merlin behind Risk and Allocation shows no hard rectangles.
Risk: `filter:blur` on each shadow costs more to paint than a box-shadow; there are about six to ten per scene, moved by transform only.

## 2026-11-28 Softer shadows under exploded panels (TASK-071)
On owner request lifted panels cast softer shadows: `--exploded-shadow-blur` 22px → 64px, with a separate `--exploded-shadow-spread` of 8px (it was 22px, the same as the blur), so the shadow spreads as a soft pool rather than a solid core (`exploded-view.css`, `tokens.css`).
Evidence: tests/exploded-view.mjs passes. Headless Chromium at 1440x900, Vodafone fully exploded, cropped under the stat cards with shadows on and off: the shadow is a soft haze.
Open: the hard grey vertical columns the owner saw under Vodafone's stat cards are not shadows. They stay with shadows hidden and go when `.exploded-layer-edge` is hidden, so they come from the slab edge walls. The walls are built at `thickness` (10 capture px), shorter than the columns look; cause not found yet.

## 2026-11-28 Hero projects slant later and slower (TASK-071)
On owner request the plane's tilt into its slant starts later and spreads over more of the scroll: `EXPLODED_DEFAULTS.timing.pose` [.08,.6] → [.2,.92], and the lift `explode` [.32,.88] → [.4,1] so it still follows the slant and finishes as the section's top reaches the top of the viewport. Still tied to scroll position (no smoothing or lag). No scene overrides timing, so all four projects follow.
Evidence: tests/exploded-view.mjs passes, including "the slant leads the lift". `scenePose` for Vodafone, by entry progress: rx 0 until .2, 1.2° at .3, 8.3° at .5 (was 19.9°), 17.1° at .7, 22° from .9 (was from .6). A headless-browser probe of the plane's computed transform read a constant value at every scroll position and was inconclusive; the engine's own function above is the evidence.
Risk: the explosion now ends exactly at full entry, so a section that never fully reaches the top (the last one at the page bottom) may stop short of fully exploded.

## 2026-11-28 Softer image reveal on scroll
The owner found images fading in too abruptly. The cause was the curve: `settle` front-loads opacity, so a 420ms fade read as a pop. "Fade images in" now runs 650ms on `gentle`, and the image's `.visual` frame rises 12px while the image fades (`media-reveal.css`, tokens `--duration-media-reveal`, `--media-reveal-rise`). The frame rises rather than the image, so the clipped, rounded frame never shows a strip. Featured-stage frames are excluded because they already rise. Animation off and reduced motion still skip it: `media-loading.js` never marks images in those cases, and the CSS fallbacks cover the frame too.
Evidence: tests/media-loading.mjs and tests/motion-tokens.mjs pass. In headless Chromium at 1440x900 with rAF sampling, a waiting image holds at opacity 0 with its frame 12px low, then opacity and rise settle together over about 600ms (opacity 0.5 at about 100ms, 0.94 at 370ms, frame 12px to 0px), with no jump. Before/after recordings were made for the owner to judge.
Risk: how the timing feels is the owner's call; `:has()` on `.visual` is evaluated for every frame on the page.

## 2026-11-28 Ask clip no longer ends blurred (TASK-071)
The owner saw the clip's held final frame blurred: Merlin blurs its answer in as it arrives (about 5.8 s into the flow) and the clip stopped at 6.4 s, mid-reveal, so the hold froze a blurred frame. The clip now keeps 8 s of recording (2× speed, 1.2 s hold): 5.24 s, with the answer and both charts sharp for the last ~1.3 s and in the held frame (checked by eye; an SSIM check against the still cannot tell the two apart because of the 1× softness). Owner said a longer loop is fine.

## 2026-11-28 Merlin's Ask pane plays as a short looping clip (TASK-071)
On owner request (not full videos: short snippets, a few seconds, 2–3 explosions; then narrowed to Merlin only, the pane showing the message, the thinking and the result, looped). A layer can now carry `clip:{src,darkSrc}`: a muted looping video over its still, which stays as the poster. Capture: `scripts/exploded-clips.mjs` records the flow in a fresh browser and cuts the panel with ffmpeg; the recipe's `clips` entry says where it starts (`from`), how much (`seconds`), how fast (`speed`), and how long to hold the finished answer (`hold`). Merlin's real sequence runs about 6 s (question and Thinking, steps unfolding, "5 reasoning steps" and the answer with two charts at about 5.8 s), so the clip was first 6.4 s at 2× plus a 1 s hold (4.24 s, about 95–102 KB per theme; see the later entry for the longer final version). A clip that barely moves stops the capture. To keep scripts under 200 lines the recipes moved to `scripts/exploded-recipes.mjs` and the shared steps to `scripts/exploded-capture-shared.mjs`. Resolution is 1×: Chromium records at CSS pixels whatever size or device scale is requested (tried Playwright's recorder at 2× size, with and without a 2× device scale, and CDP screencast), so a clip is softer than its 2× still. Engine: `clipSource`, a `<video>` on the layer, play while the section is near the screen, pause when it leaves, swap with the theme, none under reduced motion. Evidence: tests/exploded-view.mjs; Chromium: plays (advanced 0.91 s over 0.9 s), loops, pauses off screen and resumes, `ask.mp4` ⇄ `ask.dark.mp4` on theme flip, reduced motion builds 0 videos and keeps 7 stills, no errors. Only Merlin has a clip; Bastion, Tracr and Vodafone are unchanged.

## 2026-11-28 Tracr's Transfer drawer lifts as one rounded object (TASK-071)
Tracr's scene had been rebuilt (18:42, outside this session) around the Transfer drawer, with its header, stepper and three eligibility cards lifting out of it. On owner request it now matches Merlin's Ask pane: the recipe captures only the whole drawer, and the scene rounds it to 12 and lifts it to depth 150. Tracr is 2 layers (base, drawer). Removed the unused images of the earlier table-rows version (created this session). The six `drawer-*` images from the 18:42 rebuild are now unused but were left in dist/assets/exploded/tracr for the owner to remove. Evidence: tests/exploded-view.mjs; Chromium at 1440×900: 2 layers, mirrored, no errors, no horizontal overflow. Tracr's dev server was restarted for the capture (port 5177, as 5173 was taken) and stopped afterwards.

## 2026-11-28 Merlin's Ask pane lifts as one rounded object (TASK-071)
On owner request the Ask pane no longer has separate lifts for its two asset cards and composer: the recipe captures only the whole pane, so its image contains them, and the scene rounds it to 12px like Merlin's cards (the pane's own edge is square) and lifts it to depth 150. Merlin is 7 layers in light and dark (the six sub-layer images, created this session, removed). Evidence: tests/exploded-view.mjs; Chromium at 1440×900: 7 layers, no errors, no horizontal overflow.

## 2026-11-28 Fourth hero project: Tracr (TASK-071)
`tracr` scene from `~/Tracr/apps/shell` (the polished-inventory page; dark only, so no dark twin needed). Tracr is one dense table, so the layers are its structure: sidebar, header strip, tabs, toolbar, column header and footer lift a little, and four story rows (1.500ct all clear, 2.610ct Locked, 2.220ct Missing check, 1.830ct Transferring) rise highest and slide out like drawers. New layer option `overSlot` (engine, tested): slides a lifted layer down the plane by depth × tan(rx) so it hovers over the slot it left instead of over the rows above; a number cancels that share (Tracr uses .6 because perspective pushes lifted layers outward). Tracr is fourth, so it is mirrored; its catalog prototype link shows View prototype. Its dev server is configured for 5173, but another local app held 5173 and Vite moved Tracr to 5177: the recipe keeps 5173 and the title identity (`Tracr`) refuses the other app, so pass `--origin` with the port Vite prints. Evidence: tests/exploded-view.mjs; Chromium at 1440×900 and 390×844: 11 layers loaded, mirrored, no errors, no horizontal overflow. Open: the owner has not judged whether the thin dark rows read strongly enough.

## 2026-11-28 Hero projects follow the site theme; Merlin has a dark set (TASK-071)
On owner request. `schemes:['light','dark']` in a capture recipe runs the capture once per colour scheme (browser context `colorScheme`), writes `<id>.dark.webp` and records `darkSrc`; the script stops if a dark panel's position or size differs from light by more than 1px (Merlin: all 10 layers match). The engine loads only the current theme's images (`layerSource`) and swaps them when `data-theme` changes (MutationObserver); a layer without a twin shows its single image in both themes, so Bastion (dark only) and Vodafone (the owner will build its dark mode) are unchanged. Dark values for the lifted layers' edges and the rim added to the dark block of `tokens.css` (they showed as white outlines on a dark page). Evidence: tests/exploded-view.mjs (layerSource, twin files exist, all-or-none per project); Chromium: through the site's own theme choice and a reload, dark persists and the hero requests only the 10 dark images (light: 10 light, none dark-named); flipping `data-theme` at runtime swaps 10/10 and back; Vodafone and Bastion render 7/7 and 5/5 under a dark site; no errors. Cost: Merlin's layers 356 KB → 692 KB on disk, one set downloaded per visitor. The site's boot seeds `prem-theme` as light from its published defaults, so a test must switch theme through the page's own control.

## 2026-11-28 Merlin hero: collapsed sidebar and the Ask pane as its own explosion (TASK-071)
On owner request Merlin is recaptured at 1760×990 with the sidebar collapsed and the Ask pane open on "hottest crypto this week" (a scripted scene in Merlin, so deterministic). The whole pane is its own slab (depth 110, overhanging the base on the right) and its Zenith Protocol and Brightlane DAO cards and the composer lift further out of it. The capture script now hides each panel as soon as it is photographed, so listing children before their parent makes nested explosions; `type` steps take `into` (an accessible name) for pages with several text boxes. The analyst-consensus layer is dropped (it collided with the pane; its image, created this session, removed); Merlin gets a larger `fit` because the wider capture otherwise renders smaller. Evidence: tests/exploded-view.mjs; Chromium at 1440×900: 10 layers, all images loaded, View prototype still shown, no errors, no horizontal overflow. Light theme kept (the app's default); the owner's reference screenshot was dark.

## 2026-11-28 Hero projects start straight and ease into their slant (TASK-071)
On owner request each interface now enters straight-on and turns into its slant as it scrolls in, instead of starting laid back (rx 50–58°) and low. `resolveScene` defaults `pose.from` to straight at the final height; the three scenes now give only `pose.to`. Evidence: tests/exploded-view.mjs (default start); Chromium at 1440×900: Vodafone rx/ry/rz 0/0/0 as it enters → 22/22/−4 (mirrored) by halfway, Bastion 0/0/0 → 16/−24/6, no errors.

## 2026-11-28 Third hero project: Bastion, a phone with its own 3D card (TASK-071)
`bastion` scene: the app's home screen at iPhone 15 size (393×852, 3×) as the device (base radius 56), the Money, Investments and mortgage-alert cards lifting, and the assistant's finished "Send $50 to Daniel for coffee" transfer floating beside it. Bespoke `decor:'bastion-card'` (`dist/bastion-card.js`, `.css`, `--bastion-card-*` tokens): a matte black card with Bastion's copper hairline, three-layer thickness, gloss that follows a fine pointer, idle drift, rising with the explosion; loaded only with Bastion through `DECOR` in hero-projects.js and the engine's new `onPaint(e)` hook. Capture script: `device` options, scripted `steps` (press, type, choose, wait) to run the assistant flow, visible-only matching (the app keeps a zero-size copy of the card), panels centred in their scroller before their photo and every scroller restored afterwards (the first attempt scrolled the home screen and broke the base shot), and a title identity that is waited for (Vodafone sets its title after load, which caused an earlier intermittent failure; three reruns now pass). Engine: `update` does nothing before the section is built (a decor arriving early crashed it, `this.layers is not iterable`). Merlin and Vodafone recaptured with identical geometry. Evidence: tests/bastion-card.mjs and tests/exploded-view.mjs; Chromium at 1440×900 and 390×844: 5 layers, card tilts with the mouse (ry −15.6° → +1.7°), no errors, no horizontal overflow. docs/EXPLODED_VIEW.md updated.

## 2026-11-28 Hero projects scroll freely and alternate their lean (TASK-071)
On owner request the sections no longer pin: each is one viewport tall and the explosion follows how far it has entered the viewport (`explodedProgress` is now 0 as its top enters at the bottom and 1 as it reaches the top; `--exploded-travel` removed). Every second hero project is mirrored (`mirrorScene`: turn, roll, light and sideways shifts flip; positions stay) and its title moves right. How it all works is documented for agents in docs/EXPLODED_VIEW.md. Evidence: tests/exploded-view.mjs (new progress and mirroring cases); Chromium at 1440×900: stage scrolls with its section, Merlin ry −4 → −24 and Vodafone 0 → +22 across entry, title right-aligned on Vodafone, no errors, no horizontal overflow.

## 2026-11-28 Second hero project: Vodafone IoT (TASK-071)
`vodafone-iot` scene after Merlin: the platform's Analytics screen as the ground slab, the global footprint card and the four KPI cards lifting in steps, and the dashboard's Total SIMs card floating in from the left. No prototype link in the catalog, so no button. The capture script gained what a second, differently built app needed: `route` (a hash or a path; was `hash`), `identity` as a selector or a document title, `hide` for overlays (the app's floating Scenario widget), `headingSelector` for exact card-title matching ("Data usage" also starts "Data usage by service profile"), and measuring from the top of the page so a panel taller than the screen (the footprint card) does not shift the others. Recapturing Merlin gave identical layer geometry. Evidence: tests/exploded-view.mjs (shipped scenes resolve and every layer image exists); Chromium at 1440×900: 7 layers, pinned stage, no errors, no horizontal overflow.

## 2026-11-28 Hero projects open the live prototype (TASK-071)
A hero stage whose project has `prototype.url` shows a View prototype button under its title. It opens the project page's own full-screen prototype dialog (`project-media-focus.js`), growing from the stage's ground layer; Merlin is framed from its deployment, not built into the portfolio. `ProjectMediaFocus.open` now takes `source` and `visual` for callers without a `.detail` (defaults unchanged); `openMediaAction` in app.js passes them for a click from a hero stage. Evidence: tests/exploded-view.mjs and tests/project-media-focus.mjs pass; in Chromium the button opens the dialog with the prototype iframe, hides the scene, and Escape restores the scene and page with no errors.

## 2026-11-28 Hero projects: exploded interface views (TASK-071)
New home section under the hero, off by default (Content → Home → Hero projects): each selected project is a full-viewport stage that pins for one viewport of scroll while its interface slants and comes apart in depth. Three parts, so another project needs a capture and a scene rather than new code. `scripts/capture-exploded-layers.mjs <project>` photographs a running app with Playwright: named panels are captured one by one, then hidden, and the screen is captured without them, so at rest the layers reassemble the real interface; it writes `dist/assets/exploded/<project>/*.webp` and the generated `dist/exploded-captures.js` (positions, sizes, corner radius). `dist/exploded-scenes.js` gives each layer a depth, thickness and optional shift, and the scene its two poses. `dist/exploded-view.js` is the engine: pure geometry plus `ExplodedView`, which builds nothing until the section nears the screen, then writes one transform per layer per frame; slab edges reuse `extrusionFaces` from gallery-extrusion.js and only faces that can face the viewer are built. `dist/hero-projects.js` is the home section (wording and link from the project document); `home-layout.js` imports it on demand the first time the section is shown, so the first load grows by 637 bytes (979,961 → 980,598; tests/module-graph.mjs was already over its 902,282 budget). Tokens `--exploded-*`; styles in `exploded-view.css`. `fitHeroToViewport` now treats the hero projects as what follows the hero when they are on.

Merlin is the first scene: the Portfolio screen as the ground slab with four lifted cards, plus the price chart and analyst consensus from the Zenith Protocol entity page. Merlin's dev server was on `[::1]:5175` while another app held `127.0.0.1:5175`; the script checks the app's identity and takes `--origin`.

Evidence: tests/exploded-view.mjs; browser measurements in TASK-071. `npm run check`: 161 of 182, the same 21 files that fail in a copy without this change. tests/home-sections.mjs and tests/content-widths.mjs list every home section, so each gained `hero-projects`. Risk: composition is unreviewed by the owner; panels are matched by leading heading text because the app gives them no stable id, so a renamed heading stops the capture; layer images are outside the catalog image pipeline (single 2× WebP each, about 275 KB in total).

## 2026-11-20 Card hover "Bottom blur caption" variant
New Card hover option `caption` (dev settings): no colour change; the lower band of the card image blurs progressively and shows the card's title and description. `hover-caption.js` mounts the caption inside each card's `.visual` from the card's own copy; styles in `surface-hover.css`, tokens `--hover-caption-*`. Evidence: tests/hover-caption.mjs passes; Playwright on a dev server showed opacity 0 at rest and 1 on hover across 20 cards, no page errors, setting survives reload; `npm run check` 160 of 181, the same 21 failures as a clean HEAD worktree (159 of 180). Same day, after review: the caption now carries the image frame's radius (the frame does not clip, so the band's corners were square), and the blur is a pre-blurred copy of the card image whose opacity fades, not `backdrop-filter`. Chrome frame trace (headless, Metal, 6 hovers per variant): on the Gala card, which has a hover video, backdrop blur dropped 21 and 28 frames with ~80ms gaps in 2 of 6 runs; the copy had no gap over 20ms on two cards. While a hover video plays the copy steps aside and only the shade remains. Risk: the card's own copy below the image still shows, so text appears twice unless the title and description are hidden.

## 2026-11-19 Review fixes: glow, logo strip, focus return (TASK-069)
From a whole-site review. The card hover glow moved by `left`/`top` every frame, which reflowed and registered as layout shift; it now moves by `translate` (dist/surface-hover.css), same variables, same reach. The logo strip is paused while home sits retained under a project page (dist/hero-logos.css). A card opened with Enter or Space gets focus back when the visitor returns (new dist/focus-return.js, mounted in app.js); pointer opens are untouched so Escape shows no ring for mouse users. Evidence: tests/focus-return.mjs passes; in Chromium, hover gave 0 layout shifts (0.25 before), the strip read paused on `#bastion` and running on `#work`, and focus returned to the Bastion card. `npm run check`: 159 of 180 pass; the 21 failures predate this work and none reads the changed files (hero-logos fails earlier, on the DeBeers viewBox). Left for the owner in TASK-070: the open `POST /api/site-config`, the hidden mascot's load cost, contrast, analytics consent. Risk: the glow's size still animates by width/height while it travels between cards of different sizes.

## 2026-11-19 Extending content sets can reorder documents
A set with `"extends"` can now give `"order": ["id", ...]` in its `index.json`: those documents lead in that order and the rest keep their place, so a site's set can reorder its projects without restating them. Together with a set's own `assets.json`, each domain can serve its own order and media folders while the live set is still picked in the dev panel. Unknown, removed or repeated ids stop the build. Evidence: tests/content-source.mjs passes with four new cases; content build unchanged (catalog and catalog2, 29 documents each). Left: no per-site set exists yet; the owner names the site and its asset folders.

## 2026-11-18 Card rail adopts the shared drag; stuck drags fixed (TASK-068, phase 3)
The Services rail (also used for About traits) now drags through `carousel-drag.js`: a mouse drag follows 1:1 from the first pixel, a fling coasts with the shared decay while snapping is held off, and the rail then settles on the next card in the direction of travel, so it never pulls back. Cards press to 0.93, the Drag cursor shows on hover devices in carousel mode only, and touch stays native. Owner report: a mouse drag sometimes stayed attached after release, so it could not be thrown. `CarouselDrag` now also ends a drag on a mouse move with no button held, on `lostpointercapture` and on window blur, keeping the throw speed. `card-infinite.js` is excluded because it is a 2D flight space, not a carousel. Evidence: see TASK-068. Risks: a mouse click on a rail card now moves it by any jitter before release (spec: mouse drags start at once); the click still lands under 10px of travel.

## 2026-11-18 Card gallery adopts the shared drag (TASK-068, phase 2)
The home and About card gallery (Scroll, Perspective and Circular) now takes pointer input from `carousel-drag.js`: 1:1 drag, a coast that decays by 0.95 per 16 ms frame, a press that catches a moving ring, no click after a drag or a fling, the 0.93 press scale and the Drag cursor on hover devices. The circular ring no longer snaps after a drag: it stops where the coast runs out. Arrows, keys, the wheel and opening a project still centre a card. On the scroll variants a mouse fling coasts and then centres the nearest card; touch there stays native scrolling. This is a default change at the owner's request, an exception to ADR-005 like TASK-067. Evidence: see TASK-068. Risks: `CarouselMomentum` in `carousel-momentum.js` has no caller left (only `carouselMotion` is still used); it is kept, with its test, because `patches/CAROUSEL-SNAP-ATTEMPTS.md` restores it. The `card-gallery.mjs` drag assertions only run once its two failing content assertions (Porter card, About timeline) are fixed. I ran them in a copy with those two lines removed, and they pass.

## 2026-11-18 Hero carousel becomes a draggable filmstrip (TASK-068, phase 1)
The retired Hero carousel setting (`prem-hero-carousel`, still off by default) now shows a full-bleed filmstrip of the project covers under the hero, rendered twice back to back. The row drifts left one set per 150 s, follows a drag 1:1, coasts on release, never pauses on hover and has no arrows, pause button or fly-into-grid. A portrait cover takes the narrow card, judged from its pixel size; every current cover is 4:3, so all use the standard card. The new shared `dist/carousel-drag.js` and `dist/drag-cursor.js` carry the drag feel the other carousels will adopt. New tokens: `--duration-drag-press`, `--duration-drag-cursor`, `--duration-filmstrip-reveal`, `--duration-filmstrip-reveal-delay`. Evidence: see TASK-068. Risks: the "Show description under cards" knob (`copy`) no longer affects anything; `app.js` still passes `carouselState` and `heroCarouselSettings`, which `HomeLayout` now ignores; the `.home-carousel-active` rule in `mobile.css` no longer matches anything. All three are left for the owner because `app.js` has uncommitted owner edits.

## 2026-11-16 Return to Home no longer flashes the project
- The morph restores its source's visibility when it ends, but the retained project layer is disposed only after `activeTransition.wait()`, so the project surface (hero image, h1) showed for about 2 frames as Home settled. `fadeRest` in `retained-home.js` now also holds the source at opacity 0 through a tracked single-keyframe animation; a reversal returns it to its own opacity.
- Evidence: per-frame sampling of a Galachain → Home return shows no visible retained surface after the first frame (it was visible at 507 and 516ms before); back then forward mid-return leaves the project at opacity 1. home-return-stage, home-hero-return, morph-video and project-media-focus pass.
- Risk: card-return-lifecycle now fails on `serviceArtMotions is not defined`, which comes from an owner edit to `cleanup()` in app.js that the test harness doesn't stub. It is unrelated to this fix.

## 2026-11-16 Project slide keeps its ambient glow
- During a route transition `#main` clipped both axes, cutting the incoming project's ambient glow (it reaches about 170px past main's sides) at main's edge while sliding. It now clips vertically only; html and body already clip sideways, so no horizontal scroll appears.
- Evidence: mid-slide crop (Rios → Gala) shows a hard edge with the old rule and a continuous glow with the new; scrollWidth equals the viewport mid-slide; 15 transition and style tests pass.

## 2026-11-16 Dragging a page image no longer sets the room background
- Chrome reports an image dragged from the page (header avatar, About photos) as a file, so a small drag set it as the room background, saved in IndexedDB. `environment.js` now ignores drops from drags that began on the page.
- Evidence: synthetic drag from the avatar leaves the room unset; a dropped outside file still sets it.

## 2026-11-16 About, Contact and Home enter like a project (TASK-067)
- About and Contact stream their h1 and fade their content in; Home's h1 streams back with the logos after any page. The old slide sits behind Motion → Page slide, off by default at the owner's request.
- Evidence: in-browser sampling of heading stream and opacity on each route; related tests pass.
- Risk: departs from ADR-005 by owner request; first-load budget still over (module-graph).

## 2026-11-16 One control size; nav knobs removed (TASK-066)
- Added Settings → Design system → Control size (Default / Small / Medium / Large), so nav items, buttons and arrows share one height on desktop; Default keeps today's sizes. Removed the nav item padding, container padding and font size knobs; the nav keeps the published values and the global body text size.
- Evidence: headless measurements at 1280px and 390px; 25 related tests pass.
- Risk: the knob is desktop-only (≥651px); phones keep 44px touch targets. The size is not in the published settings until it is chosen and published.

## 2026-11-15 First visible images load first (TASK-065)
`MediaLoader.lead` loads the two images with the most visible area at once, at high priority, once per view (`LEAD_IMAGES`). Ranking by visible rather than full area keeps a square centred carousel photo ahead of wider neighbours that are mostly off screen. Also put Home's project order into `layouts.json`, which drives the grid and project navigation; the earlier reorder had only changed `home.json`. Evidence: tests/media-loading.mjs, request priorities in headless Chrome on Home and About, `npm run check` 159 of 179 with no new failures. Left: images still start only after the app's JS has rendered the page; a static preload would have to guess the home layout, which follows settings.

## 2026-11-15 Images fade in on load and on scroll (TASK-064)
New setting "Fade images in" (off by default, `prem-media-reveal`). `media-loading.js` marks a freshly loaded content image `data-media-fade` and holds below-fold images with `data-media-waiting` until a second IntersectionObserver sees them; `media-reveal.css` runs one opacity animation (`--duration-media-reveal`, `--ease-settle`), an animation rather than a transition so each image keeps its own transitions. `image-handoff.js` clears both markers so a morph never dips. Evidence: tests/media-loading.mjs and a headless run on Home and About (all images reached full opacity). Also updated tests/header-spacing.mjs for the centred About intro. Risk: `npm run check` has 20 other failures, from content edits and the first-load budget (tests/module-graph.mjs, 957,867 bytes against 902,282); this change adds under 2 KB of it.

## 2026-11-15 Earlier design-system work recorded (TASK-060 to TASK-063)

An earlier session left four changes without entries; they are recorded from the code as it stands. Spacing in six steps (in commit 4e416c3), and three that are still uncommitted: Section spacing (`--rhythm-scale` and `--space-hero-exit`), Logo size (`--logo-scale`, sized from `--space-base` so Spacing leaves it alone) and Chat width (`prem-chat-width`).
Evidence: tests/design-system.mjs, content-widths.mjs, header-spacing.mjs and settings-transfer.mjs pass, 2026-11-15.
Left: no test asserts Section spacing or Logo size. Two other fixes reported from that session, the back-transition overlap and the hyphenated title wrap, could not be found in the diff or recent commits, so they have no entry.

## 2026-11-15 Stage reveal can play once per visit (TASK-059, WP-17 item 4)

Changed: `dist/feature-stage-reveal.js` (a `once` option, with played stages remembered by card id for the page load), `dist/home-layout.js` (`setStageRevealOnce`), `dist/app.js` (the flag and its control), `dist/index.html` (`#stageRevealOnce`), `dist/default-settings.js` (`false`), `dist/settings-transfer.js`; added tests/feature-stage-reveal.mjs and scripts/measure-stage-reveal.mjs.
Evidence: over 6 stages and 3 scroll passes, off gives 18 reveals and on gives 6, stable over two runs each; the unit test passes; `npm run check` shows 160 of 178, with the same 18 failures as earlier today.
Risk left: Featured stage itself is a retired control, hidden and reset on the first visit, so a visitor cannot reach the new control either; it matters only once Featured stage comes back. Switching the setting while stages are on screen replays them once.

## 2026-11-15 WebGL contexts on home do not scale with cards (TASK-058, WP-17 item 3)

Changed: added `scripts/measure-webgl-contexts.mjs` and FACT-013; no product code changed.
Evidence: 11 home layouts, 16 cards, two identical runs with effects on. Default settings give 1 live context (the mascot) everywhere. With ripple and blur on, the peak is 3 (the mascot plus at most 2 from `liquid-image.js`) and up to 7 are created, so contexts are released after motion. Card renderers come from layout reflows, not from scrolling or hover.
Risk left: carousel drag momentum and the `#work` card world (three.js) were not measured.

## 2026-11-15 Blur budget measured (TASK-057, WP-17 item 2)

Changed: added `scripts/measure-blur-budget.mjs` and FACT-012; no product code changed.
Evidence: peak in-view `backdrop-filter` layers, two identical runs. Desktop 1440×900: home 6, project 6, assistant 5. Phone 390×844: home 4, project 3, assistant 5. All layers are 22px; the largest viewport coverage is 14.9% (phone assistant: three suggestion chips, the composer and the dock). Of the 31 to 33 blurred elements in the DOM, most are off-screen or hidden.
Cap, applied as a test after owner approval (tests/visual/blur-budget.spec.mjs, with the shared counter in tests/visual/blur-layers.mjs; passes 6 of 6 twice; a copy with the cap at 5 fails on exactly the two desktop routes that peak at 6): at most 6 blurred layers in view on any route and viewport, blur radius at most `--dock-glass-blur` (22px), and no single blurred layer above 25% of the viewport. Enforce it as a browser test built on the counter in the script. Everything measured today passes, so the test would only stop growth. Not measured: transient states (an open project menu, the settings panel, a card in flight), which could exceed the cap.
Left: `#rios` falls back to home (the owner's content change, also behind the tests/project-menu.mjs failure).

## 2026-11-15 Layout-animating rules measured; menu preview moves on translate (TASK-056, WP-17 item 1)

Changed: `dist/project-menu-preview.js` and `.css` now position the preview with `translate` (left and top fixed at 0) and transition `translate` instead of `top` and `left`. `dist/site.css` is regenerated. The `durations` ceiling in `tests/token-leaks.mjs` drops from 133 to 132. Added `scripts/measure-layout-motion.mjs`.
Evidence: on the `--dev` server, card open and return each take 14 to 16ms of layout against 110 to 160ms of style recalculation; a six-row menu hover takes about 4ms of layout. Placement is unchanged (preview centre 470 equals row centre 470). Headless frame times swing between runs, so the counters are the evidence, not the frame times. There is no before/after comparison of the hover on the same server: the first baseline ran on the built copy, which serves `dist/client`.
Left: `.flow-shell` and `.motion-afterglow` write layout on every frame; a transform version would need a rewrite of `liquid-surface.js`, and the measured cost doesn't justify it. `.context-shape` (style.css) matches no element. `.selection-pill` still animates width and height. `npm run check`: 18 failures in files unrelated to this change (content assertions, a first-load budget 42KB over, `serviceArtMotions` undefined).

## 2026-11-15 Footer text centred in the screen at the end of the page
The footer was `min-height:90svh` (80svh under 600px), so at the end of the page its centred text sat about 48px below the middle of the screen. It is now `100svh` at every width (style.css), so the footer fills the last screen and its content lands in the middle. Evidence: scrolled to the bottom in Chromium the footer text centre is within 1px of the screen centre on Home and About at 1780x968, a project at 1440x900 and Home at 390x844. I could not reproduce the text sitting at the top of the screen that the report described; that view looked like a footer with no minimum height, so a stale built copy (dist/client, port 3000) is the likely cause and needs `npm run build`. tests/footer-switch.mjs fails at its own line 18 (it expects `footer.hidden=!showFooter;` but app.js also hides the footer on Contact), so the two assertions I added at its end have not run.

## 2026-11-15 Testimonials, headings style: smaller gap
The quotes in the No cards, headings style are spaced by `--space-page-rhythm-sm` (48px at 1440px and 390px) instead of `--space-page-rhythm-md`, half of before. The Cards and No cards layouts keep their gap, since there it is also the column gap. Evidence: measured 48px between quotes at both widths in Chromium; about-page, header-spacing, token-leaks and card-rail pass; the new assertion in tests/home-sections.mjs cannot run until that file's testimonial-count failure is fixed.

## 2026-11-15 Testimonials heading switch
New checkbox "Testimonials heading" beside Testimonial style (`prem-testimonial-heading`, default on, exported as `testimonialHeading`). Off hides the section's h2 (`data-heading="false"`, display none; the section keeps its aria-labelledby name). Same wiring as the other testimonial switches: default-settings, settings-transfer, card-rail, app, index.html, home-sections.css. Evidence: card-rail, default-settings, settings-transfer, site-settings, about-page, header-spacing, token-leaks pass; in Chromium toggling the checkbox flips the h2 between block and none and persists the value. About-page testimonials follow the same setting.

## 2026-11-15 Testimonials, headings style: no card behind the quotes, section heading size
With "First testimonial dark" off, the all-grey override (specificity 0,4,0) painted a card behind the first quote in No cards styles, beating the no-cards rule. It now applies only under `[data-card-background="true"]`. The headings style sets the quotes at `--heading-article-size`, the same as the "Testimonials" section heading (34.56px at 1440px), not the page title size. Evidence: in Chromium every testimonial background computes transparent in No cards and headings styles with the switch on and off, and the quotes measure 34.56px; card, settings and token tests pass. The new assertions in tests/home-sections.mjs still cannot run (the file stops earlier on the testimonial count).

## 2026-11-15 Testimonials: top aligned again, and a three-way style
Testimonial cards are top aligned again (the minimum height stays). The "Testimonial card backgrounds" checkbox became "Testimonial style": Cards, No cards, No cards with headings (one column, each quote set at the page title size, the author and role on one quiet line). It is one enum setting, `prem-testimonial-style` (default No cards, as the old default was), exported as `testimonialStyle`. The old `prem-testimonial-card-background` is read as a fallback by `readTestimonialStyle`, and the old export key `testimonialCardBackground` is migrated in `parseSettings` and allowed as a legacy control in `site-settings.js`, so the published profile (cards) still loads. Evidence: card-rail, default-settings, settings-transfer (new migration cases), site-settings, about-page, header-spacing and token-leaks pass; in Chromium the three styles measured cards 409px, no cards 123px, headings 61.8px type, and the headings screenshot matches the reference. Not run: the new assertions in tests/home-sections.mjs (the file stops earlier on the testimonial-count failure from content edits).

## 2026-11-15 Testimonial cards: service card height, content at the bottom
`--home-content-card-min-height` (home-sections.css) is a service card's height: padding and border, the 330:230 art at `--service-card-width` (now shared with the carousel's `grid-auto-columns`), its gap and three text lines. Testimonial cards use it as their minimum and `justify-content:flex-end`. The mobile and no-card-background rules still set min-height 0. Evidence: at 1440px service and testimonial cards both measure 409px, at 1100px both 339px; the screenshot shows quotes and authors at the bottom. At about 780px the service text wraps to three lines (329px against a 303px minimum), so the cards differ there. tests/home-sections.mjs gained assertions but still stops earlier on the unrelated testimonial-count failure, so they have not run in that file.

## 2026-11-15 Services carousel: arrows above the cards, mouse drag
The carousel section is now a one-column grid so the arrows share the heading row, bottom-aligned at the content's right edge, `--space-3` above the cards (they were pinned to the top of the heading). `CardRail` gained mouse dragging (`down`/`drag`/`drop`): past 6px the cards follow the pointer with snapping held off (`data-card-rail-dragging`, grab/grabbing cursor), and on release it settles on the next or nearest card through the existing swipe settle. Touch keeps native scrolling; a grid layout does not drag. Applies to About's traits too (same rail). Evidence: tests/card-rail.mjs (new drag cases) and the related tests pass; in Chromium a mouse drag moved the rail 0 → 429 (a card start) and back to 0, and the arrows measured 14px above the cards at 1440px; a phone-width screenshot shows no overlap with the heading.

## 2026-11-15 Services: heading wraps like About, no gap under the card title
The Services heading now takes the same half content width as About, with balanced wrapping (full width at 1000px and below), via `content-widths.css`. The service card title lost its 12px bottom margin, so title and description sit together like the project cards, which stack title and summary in consecutive rows with no margin or gap (the same card rule serves About's traits). Evidence: content-widths (new assertions), about-page, token-leaks and header-spacing pass; at 1440px the heading wraps in 5 balanced lines inside the left half and the card gap is tight. tests/home-sections.mjs still fails on the testimonial count from content edits.

## 2026-11-15 Section headings smaller than the page title
Section h2s (Home sections incl. "From rough brief to shipped detail", Approach, About page sections, card gallery blocks) read `--heading-article-size` instead of `--heading-title-size`, so they follow the existing secondary step: body size in the body heading style, `--font-size-section-heading` (20–26px × `--heading-scale`) in editorial. Page titles and h1s, the footer heading and article titles keep `--heading-title-size`. The services rail controls' height follows the h2 size. No new token. Evidence: header-spacing, about-page, card-gallery, token-leaks and design-system tests pass (header-spacing and home-about assertions updated to the new token); at 1440px the section h2s measure 34.56px against the hero h1 at 61.78px. tests/home-about.mjs fails at line 11 (`lists.includes(years)`) on the working tree's content edits and passes at HEAD; it stops before the heading assertions, which I checked by hand.

## 2026-11-15 Testimonials: dark first card or all the same grey
New checkbox in the card settings, "First testimonial dark (off: all the same grey)" (`prem-testimonial-featured`, default on, so nothing changes until it is switched off; included in settings export). It sets `data-featured` on the testimonials section; off, `.is-featured` uses the card surface and body ink like the others. Files: index.html, app.js, card-rail.js, home-sections.css, default-settings.js, settings-transfer.js, tests/card-rail.mjs. Evidence: card-rail, default-settings, settings-transfer, token-leaks and about-page tests pass; in Chromium the first card computed dark with light text when on, and identical grey cards when off. Testimonials are hidden on Home by default, and the card backgrounds setting must be on for either look to show.

## 2026-11-15 Service card art: hover loop, play once in view on touch
The service illustrations used to transition to their pose on hover and hold it. The new `dist/service-art-motion.js` takes over (mounted from `syncCardGalleries` and destroyed in `cleanup`). With a hover pointer, a hovered card swings rest ↔ pose (`DURATION.serviceArtLeg`, 900ms per leg, staggered by step) and eases back from wherever it is when the pointer leaves. Without hover, each card plays rest → pose → rest once, the first time it is 60% in view, so later cards in the mobile carousel wait until they are scrolled to. Reduced motion and Animation off keep the art still. The CSS hover transition in `home-sections.css` is gone. Evidence: tests/service-art-motion.mjs passes. In Chromium via Playwright, 1440px hover showed an infinite animation that turned into a one-shot return and then cleared. On an iPhone 13 profile, only the first card played, then the second after the carousel scrolled. Not behind a setting: it replaces existing hover motion at the owner's request. tests/home-sections.mjs already fails on the testimonial count (2 vs 4) after content edits, which is unrelated.

## 2026-11-15 Glimmer: one sweep, not one and a half
The page-heading glimmer swept once and then a second band entered and stopped mid-word. `text-glimmer-ltr/rtl` moved `background-position` 100% → -100%, which is 3 heading widths, but the 250% tile repeats every 2.5 widths. The keyframes now run 133.33% → -33.33%, exactly one tile, so the band starts and ends off the text (up to the 45% spread maximum) and repeated plays join seamlessly. This also fixes the jump at each loop of the Thinking label, which now runs about 17% slower per cycle. Evidence: tests/text-effects.mjs passes; dist/site.css rebuilt. Not checked in a browser.

## 2026-11-13 Heading reveal: the project title lands like the thinkingisfree headings
The project title stream used the assistant's rate-based stream, which suits arriving answers, not headings: 79 characters took about 650 ms. PremLab gained TextReveal (studio-ui TASK-041), which shares StreamingText's edge but is paced by elapsed time, with the thinkingisfree theme's letter-reveal timing and no per-letter elements. Ported here: `revealGap`, `revealEdge`, `revealDuration` and `revealShown` in text-stream-engine.js; `streamEdgeText` takes optional reveal `timing`; new `reveal*` text-effect settings (Feather, text ink, character, 220/100/25/140 ms) in a "Heading reveal" settings group, exported with the other text effects; the project title uses them through `headingRevealOptions`, so the assistant's Classic effect no longer applies to it. Evidence: tests/project-title-stream.mjs checks the timings against PremLab's values; `npm run check` has only the 14 known failures; with the owner's settings at 1440×900 the 79-character title streamed from 295 to 569 ms (expected 266 ms), Feather in text ink, box constant at 428.4/583.2/309, glimmer from 590 ms. Follow-up: opened by a card click from Home, the morph shows a clone of the page while the live page is hidden, and the clone was cloned with the whole title, so it looked finished while the stream played unseen. `bindDetailContentReveal` now mirrors a streaming title's markup and stream attributes onto the clone each frame; traced with the owner's settings, the clone streams from 298 ms (79 characters left) to 448 ms and hands off to the plain live title at 574 ms. Not covered by a unit test (the fake DOM in the reveal tests has no markup); verified in the browser only. First load is 919857 bytes (+2956), against the 902282 budget already exceeded.

## 2026-11-13 Project title can stream in on page enter
New Motion switch "Project title streams in on page enter" (`prem-project-title-stream`, default off, exported). When on, and card text does not travel into the page, the project title takes no fade: at its stagger slot it streams with `streamEdgeText`, styled by the assistant text-effect settings (Classic streams as Feather, which never reflows, so a centred title stays put). Escape and cleanup finish the stream to plain text. Files: detail-content-reveal.js, app.js, index.html, settings-transfer.js, default-settings.js; tests/project-title-stream.mjs new; tests/card-return-lifecycle.mjs stubs the new flag. Evidence: the related tests pass; with the owner's settings at 1440×900 the title streamed over 96 frames with a constant box (left 428.4, width 583.2), and ended as exact plain text after a full entry and after Escape at 300 ms. Follow-up: with Page glimmer on, the title's text-clipped sweep painted the letters the stream had not reached, so only the edge moved over already-visible text. The sweep now excludes `.edge-stream` (text-effects.css), so it plays after the stream lands; measured with the owner's settings: stream from 251 to 899 ms with no gradient, sweep from 1075 ms, done at about 3.3 s; tests/text-effects.mjs updated. Risk: first load is now 916901 bytes against the 902282 budget (tests/module-graph.mjs was already over; this adds about 2.8 KB).

## 2026-11-13 Centred project title stays centred when leaving a project
With "Hero heading centred" on and animated transitions, going back from a project snapped its centred title to the left for the length of the morph. The morph moves the title into a positioned copy outside its caption, so the copy lost the inherited `text-align`. `createStaticCopy` (shared-copy.js) now applies the measured alignment, which `snapshot` (app.js) and the return-target copy (liquid-surface.js) record. Evidence: tests/shared-copy.mjs passes with a new case; with the owner's 2026-11-13 settings imported, the outgoing title copy is centred in all 56 morph frames at 1440×900. Unrelated failures in `npm run check` (14 files, content, bundle budget and token ceiling) were already present.

## 2026-11-13 The selection highlight is one pill that glides
The owner asked for the selected background in the menu and in connected buttons to stop switching abruptly: always present as its own element, following hover, returning to the current item on hover out. New `dist/selection-pill.js` inserts one `.selection-pill` per group (the dock menu; Theme and Text size) and reports the target item's box as custom properties; `control-style.css` draws it with the variant's item fill and makes the items themselves bare. The target is the pointed item, else the keyboard-focused one, else the current one; it is re-placed on class/state changes and item resizes, and placed without sliding the first time or after the group was hidden. Evidence: `tests/visual/selection-pill.spec.mjs` passes its three checks; `npm run check` 156 of 170, the same 14 as HEAD; control-contrast 5 of 5; control-styles, dock-liquid and empty-navigation fail only as on HEAD. Fixed the same day after the owner saw the menu shift on hover: the text-size ResizeObserver was also watching the pill, so every glide re-measured the menu with the hovered item at its hover scale and narrowed it by 1–2px; it now skips the pill, and the spec asserts the menu's frame is unchanged mid-glide and once settled. Risk: `tests/module-graph.mjs` (first-load budget, already failing on HEAD) is now at 914233 bytes against 902282, about 3 KB of it from this module; Ghost's item fill is a 2.5% wash, so its pill is barely visible. TASK-049.

## 2026-11-14 One light glass for the composer and the nav; optional caption title on images and videos
The owner saw the light composer more transparent than the header navigation. The light Outline nav used the card grey at 90–97%; the composer used white glass at 30–37%. Both now use one material: `--dock-glass-alpha` is .70 in light and `--control-surface-rgb`/`--control-surface-alpha` resolve to `--nav-glass-rgb` and `--dock-glass-alpha` in both themes. Measured over solid black with the glass not always-dark: the idle nav label is 3.83:1 at 60% and 5.11:1 at 70%, so 70% is the lowest value that holds 4.5:1; 30% gave 1.33:1. Light Outline secondary ink is the new `--control-glass-ink`; always-dark glass keeps `--muted`. Light Glass is unchanged. `tests/visual/control-contrast.spec.mjs` passes 5 of 5, but its dark-photograph test runs with always-dark glass on at the Tracr route, so it does not exercise the light glass; the 70% choice rests on the direct measurement above. The composer is denser than before in light mode, which is the owner's chosen middle density; not looked at against a photograph by eye.
Also: an image block's `title` now renders under the image, as a bold line just above its caption, instead of as a heading above it (the owner's playstation.json image uses `title: "PlayStation"`). Video titles ("Product in motion", eight projects) are unchanged and stay headings above the video. Changed `dist/content-blocks.js`, `dist/page-blocks.js`, `dist/article.css`, `CONTENT_MODEL.md`; `tests/page-blocks.mjs` asserts it. An earlier `captionTitle` field in this change was dropped as redundant. A text block with no heading directly under a heading-only section now sits 19px below it (`--space-4`, as a headed text block's paragraph does) instead of 48px; measured on the playstation page, the only page with that pattern (`dist/article.css`). The article Markdown directives are unchanged.
Verification: `node tests/page-blocks.mjs` passes; `npm run check` builds and validates content, then stops only on the memory index until re-indexed. The full browser suite shows 24 failures in 11 spec files; six of those files are already listed as failing on HEAD in TASK-050 (card-padding, card-sphere, carousel-glow, dock-liquid, errors, mascot-settings). Not listed there, and not separated from this work: card-motion, card-secondary-colour (a card placement intercepts the hover), control-styles (press scale 1, expected .92), detail-shape, empty-navigation (dock stays visible). None of them reads the glass opacity or caption fields, but there is no clean baseline to prove it.

## 2026-11-13 Controls take the cards' material; heavy outlines and tinted glass removed
The owner rejected the entry below on sight: a 3:1 outline is far heavier than anything else on the page, and the denser light glass showed its lavender body tint. The mistake was treating WCAG 1.4.11 as requiring a 3:1 edge; the label or icon already identifies each control. Now controls read by tone, as in the owner's reference: light Outline and Glass fill with the neutral card grey (`--control-surface-rgb` = `--card-surface-rgb`, 90–97% and 88–94% opaque), the current or hovered menu item lifts to `--panel`, Outline's edge is the card edge `--image-edge` in both themes, and Glass has no border again. `--control-outline-border` and `--control-glass-border` are gone. Evidence: `tests/visual/control-contrast.spec.mjs` (five checks) passes, now asserting that Outline's edge equals the card edge and that the light fill has no colour cast, alongside label contrast in both themes, over black, and at three text sizes; `npm run check` 156 of 170, the same 14 as HEAD; control-styles 4 of 5 with its Glass-border assertion restored; dock-liquid and empty-navigation fail as on HEAD. Risk: with Hide card colour on, cards and therefore controls are lighter than the page rather than darker; a control placed on a card has the card's own tone; `--glass-button-*` are shared, so every light glass button is now neutral grey. TASK-048.

## 2026-11-13 Milky light controls, visible edges, dark-theme links and a menu that follows text size
Follow-up to the entry below, from the owner's second set of screenshots (clipped Settings icon, faint outlined arrows, grey glass over a photograph beside a milky reference). Light Outline now fills at 85–92% white and light Glass at 75–85% with a 20px blur, and painted light surfaces use `--muted` for secondary ink, so Go Back, arrows and links hold 4.5:1 even over solid black. Outline has its own edge token, `--control-outline-border`, at 3:1 against the page in both themes (it was the 6% dock hairline); Glass gets a quieter `--control-glass-border` in the light theme; smoked glass keeps its quiet edge. Dark `--nav-link-ink` goes from .58 to .64 (TASK-047). The menu width was only measured on load, resize and nav-setting changes, so Large text overflowed it by 5px and clipped the Settings icon; a ResizeObserver on the menu items now re-measures it (`app.js`). Evidence: `tests/visual/control-contrast.spec.mjs` has five checks (both themes, outline edge and carousel arrows, labels over black, text sizes), all passing, and the text-size check fails without the observer; `npm run check` 156 of 170, the same 14 as HEAD; control-styles 4 of 5, dock-liquid and empty-navigation fail as on HEAD. The control-styles check no longer requires Glass to have a transparent border. Risk: the 3:1 outline and the milkier glass are visible changes for the owner to judge by eye; `--glass-button-*` are shared, so every light glass button is milkier; Ghost over a dark photograph and dark-theme surfaces over a light photograph are not covered. TASK-048.

## 2026-11-13 Light-theme controls are legible in Ghost, Outline and Glass
The owner's screenshots showed pale navigation, Go Back and settings-menu text on the light page. Measured against the pixels behind each label: 1.1–2.0:1 in Ghost and Glass, and 2.6–4.1:1 for Outline's Go Back, arrows and menu options. Cause: Always dark glass (on by default) set light-on-dark ink for the dock and header controls in every variant, while only Outline painted a dark surface; the header buttons also never received the dark glass tokens. Now the smoked palette skips Ghost, which keeps the theme ink (`style.css`); Outline and Glass are denser over a light page with lighter secondary ink, and the header buttons share the dock's dark glass tokens (`tokens.css`); light `--nav-link-ink` goes from .68 to .55 and `--nav-item-ink` to .52 lightness; Ghost navigation borrows the Outline surface while a menu is open (`control-style.css`). After: every label is 4.6:1 or more and every icon 3.4:1 or more, with Always dark glass on or off. Evidence: new `tests/visual/control-contrast.spec.mjs` passes four runs in a row and fails on HEAD's CSS; `tests/header-spacing.mjs` updated for the new token; `npm run check` 156 of 170, the same 14 failures as with these files at HEAD (they come from other uncommitted or recent work, not listed in PROJECT_STATE); control-styles 4 of 5, dock-liquid and empty-navigation fail the same way on HEAD. Risk: the menu over large hero text in Ghost (the owner's narrow-window case) now sits on blurred glass but was not reproduced headlessly, so its worst-case contrast is unmeasured; the look of the denser smoked Glass and the darker idle links is a taste call for the owner. Dark-theme idle links are 3.9–4.4:1 (TASK-047). TASK-046.

## 2026-11-13 Testimonial quotes wrap plainly
The owner's screenshot showed the longest testimonial in each row (the one that sets the row's height) running out of its card, author and role included. Not reproducible in Chromium or Playwright's WebKit at 900–1700px with normal or large text; the owner's Mac runs Safari 26.6.2. Likely cause: `text-wrap:pretty` on the quotes, which Safari 26 can draw with more lines than the grid measured. Quotes now use `text-wrap:wrap`. Evidence: tests/testimonial-wrap.mjs; no overflow in either engine across the sweep. Unverified in Safari 26 itself (driving it needs Remote Automation, a system setting); five other `text-wrap:pretty` uses remain where nothing shares a measured row.

## 2026-11-13 About, Contact and Lab share the hero's spacing; scrolling header keeps its container
About and Contact now start their heading where the home hero does (`--page-content-top`, or the hero's heading-space preset when set; the main's 48px top padding is dropped on these pages) and, with the Lab, use the hero's heading-to-text gap, a new token `--space-hero-heading-gap` (= `--space-4`) shared with the hero heading. Before: heading at 127px (hero 194px) and a 29px gap (hero 19px). Evidence: tests/page-hero-spacing.mjs, tests/lab-page.mjs updated (Contact = About = Lab = hero); in Chromium at 1440px and 390px all four pages put the heading at 194px / 120px with a 19px gap, and with the spacious preset at 144px. Also fixed a regression from the scrolling brand: the header lost its centring (it used a translate) and sat at the window edge instead of the nav content width; it is now centred with auto margins, the fixed Go Back takes the header's container offset (as the top dock does), and the assistant sidebar layout has its own rule. In Chromium, brand, dock and Go Back match the pinned header exactly at 1920px and 1440px for page, 960, 1340 and 1440 widths, home and project.

## 2026-11-13 Phones keep the menu at the bottom
With Navigation › Position set to Top, phones (600px and narrower, the app's phone breakpoint) still show the menu at the bottom; the saved choice is unchanged and returns on wider screens. `data-nav-position` now carries the effective side (`effectiveNavPosition()` in `app.js`), so the CSS, the agent and media focus follow it; the project-page header swap (Go Back in the header) and both menus' open-below direction use it too, and crossing the breakpoint re-syncs at once. Evidence: tests/nav-phone-bottom.mjs; in Chromium with Position Top, 390px shows the dock at the bottom (attribute bottom, saved top), resizing to 1440px moves it to the top and back again, a phone project page shows Go Back in the bottom dock (desktop: in the header), and the index menu opens above the dock on a phone.

## 2026-11-13 The brand scrolls with the page; only the menu stays fixed
At the owner's request the header's avatar, name and description scroll away with the page by default (`:root.brand-scrolls header{position:absolute}`), while the menu dock stays fixed. "Pin the logo, name and description with the menu" (Settings › Navigation › Header, `prem-pin-brand`, off by default, exported) restores the fixed header. On project pages with the nav on top, Go Back and Previous/Next are navigation, so they stay fixed in the same place (`position:fixed` with an explicit height, as `bottom:0` would reach the viewport bottom). Evidence: tests/brand-scroll.mjs; in Chromium at 1440px and 390px the brand starts where it did and moves up exactly the scroll distance, the dock (bottom or top) and Go Back do not move, and pinned matches the old behaviour.

## 2026-11-13 Card status is its own setting
The status pill moved out of "Card details" into a new Cards toggle, "Card status" (`prem-card-status`, `body.card-status-shown`), off by default and included in settings export. "Card details" now covers only the gradient results line and the discipline tags. Files: index.html, app.js, card-details.css, default-settings.js, settings-transfer.js, FRAMEWORK.md, PROJECT_STATE.md, tests/card-details.mjs (TASK-045). Evidence: card-details, settings-transfer and home-sections tests pass; in the dev page each toggle showed only its own element and survived a reload. Left: the published preset has no `cardStatus` value, so it follows the default (off); a fresh visitor gets the published preset's `cardDetails` (off) on first load, as before.

## 2026-11-13 Services: six isometric illustrations, three cards hidden
Services now shows Product design, Webdesign, Prototyping in code, Design systems, Accessibility audit and Brand and motion, each with an isometric illustration in the cards' own classes (TASK-044). Interim design lead, Hiring and Coaching are hidden with a new optional `hidden` flag on `info-card`, not deleted. Evidence: tests/home-sections.mjs passes with a hidden-card assertion; all six cards rendered with the site CSS and no console errors. Card hover glides each illustration's moving parts to a second pose (CSS only, staggered on a new `--duration-stagger-step` twin of `DURATION.staggerStep`; off under reduced motion and the Animation setting); Product design lost its dotted grid and dark module, Webdesign and Design systems their dotted lines. Left: tests/module-graph.mjs is 3.3 KB over its first-load budget; card-orientation, hero-timeline, masonry-ratio and media-metadata fail identically on a clean HEAD.

## 2026-11-13 Page heading glimmer on every page, on by default
At the owner's request the glimmer plays on each page's main heading as it lands, not only the home hero: the home hero, a project's visible title (`.detail-caption-title`; the project `h1` is screen-reader only), About, Lab, articles and info pages (`PAGE_HEADINGS` in `text-glimmer.js`, mirrored in `text-effects.css` and checked by the test). It is on by default (an owner-requested exception to ADR-005) under a new key, `pageGlimmer`/`pageGlimmerPlays`: the old `heroGlimmer` was off by default and had been written to the owner's storage by `applyDefaultSettings`, which is the likely reason they never saw it. A route change clears the done marks, so a heading the app keeps (home, on the way back from a project) plays again. The rule is scoped to `#main`, so the retained home layer fading out does not restart it. Evidence: tests/text-effects.mjs (migration from a stored `heroGlimmer:false`, both rules list exactly `PAGE_HEADINGS`, the route-change reset; a mutation of the listener fails it). In Chromium, with the old switch stored off, each page's heading first glints at full opacity (home 2.9s, galachain 3.1s, tracr 2.8s, about 2.7s, lab 3.5s, contact 3.7s after navigation start) and settles without moving; opening a project from home glints its title at 0.8s, and Escape back home replays the hero at 1.4s.

## 2026-11-13 Logo strip joins the hero stagger; hero glimmer status line
Opening a project, the hero leaves bottom-up with the logo strip first: strip, description, heading, badge, one 12% step apart (`fadeHomeChrome`); returning, the reverse with the strip last (`revealHomeHero`). A hidden strip takes no step. Evidence: tests/hero-exit.mjs and tests/home-hero-return.mjs cover order and the hidden case (removing the strip from the exit order fails them); in Chromium, a real card click starts the fades at 110, 177, 244 and 310ms (strip, description, heading, badge), and Escape back brings them over half visible at 37, 82, 144 and 213ms (badge, heading, description, strip). The owner still could not see the hero glimmer, while every measured configuration (including a centred, display-size, two-line heading) paints the band. Added a status line under the switch (Motion › Assistant text effects) that names what stops it: off, the device's Reduce motion, Animation off, the Flip/Flat views, or "played 2× on landing"; tests/text-effects.mjs covers each message.

## 2026-11-13 Hero heading glimmer on landing
The home hero heading can glimmer when the page lands (Motion tab › Assistant text effects: "Glimmer on the home hero heading", sweep count 1–6, default 2; it reuses the glimmer's tint, colour, cycle, band width and direction). Off by default (ADR-005). The page root carries `data-hero-glimmer`, so a heading rendered later (a return to home) plays too; the sweep starts after `page-booting` ends, applies only to `.home-canvas:not(.home-view-split)`, and `animationend` marks the heading `data-glimmer-done` so it rests as plain ink. It rests on `--ink`, not the label's eyebrow ink. Also fixed a bug in the Thinking label glimmer from the entry below: the classic label rule's `background-repeat: no-repeat` stayed in force, so the ink faded to nothing for the last third of each cycle (0 ink pixels at 90%); the glimmer rule now sets `repeat`, with a test. The panel's control binding and preview moved into `text-effects-preview.js`, loaded only on `?dev=1`, so public visitors don't download it (−2.6KB first load). Evidence: tests/text-effects.mjs extended; in Chromium the heading plays twice then rests as ink (fill returns), stays fully inked at every phase of a sweep, plays again after leaving and returning to home, does nothing when off or under reduced motion, and the panel toggles and replays it live; public pages request no panel module. Also updated the stale `Tracr.svg` size (92×18) in `hero-logos.js`: the file was replaced, and tests/hero-logos.mjs caught it. Follow-up, same day: the owner could not see it. Measured causes: (1) the Text ink tint was ink on ink on the heading (0% visible at every phase); the band is now `--body-ink` there, with a test that no tint's band equals the resting ink. (2) The sweep started while the heading was still fading in (opacity 0 to 1 over about 400ms after boot), so its strongest part was hidden; it now waits `--duration-hero-glimmer-delay` (600ms, `backwards` fill). (3) The band crossed the 662px block, not the 469px text; `width: fit-content` while it plays (no horizontal shift when it ends, left-aligned or centred). Measured on landing: heading fully in 1.9s, first glint 2.3s at full opacity, done 4.5s. macOS Reduce motion and Animation off disable it by design. Risk: tests/module-graph.mjs fails, first load 905,762 bytes against the 902,282 budget (measured 2026-11-10 plus 5%); this session's logo strip, settings gear and text effects exceed that headroom. The budget is the owner's to raise, or the gear popover (`site-preferences.js`, off by default) can load only when the gear is on.

## 2026-11-13 Assistant text effects from PremLab (streaming text and glimmer)
Ported PremLab's `StreamingText` and `TextGlimmer` (studio-ui/packages/premlab) as developer settings, Motion tab › Assistant text effects: Effect (Classic, Feather, Scramble), edge tint (colour, prism, ink) and colour, moves by character or word, speed, catch-up, edge length, scramble glyph set and swap time, font, caret; and a glimmer on the Thinking label (tint, colour, cycle, band width, direction). A replay button runs the saved settings through the real code. Defaults keep today's look (Classic, no glimmer; ADR-005); settings persist in `prem-text-effects`, export as `textEffect.*` and default in `default-settings.js`. New: `text-stream-engine.js`, `text-stream-edge.js`, `text-glimmer.js`, `text-effects-settings.js`, `text-effects-preview.js`, `text-effects.css`, `--text-effect-*` and `--duration-text-caret` tokens. `assistant-text-stream.js` dispatches on the setting and now shares the engine's grapheme splitter. Evidence: tests/text-effects.mjs (new; a mutation of the tokenizer, of a colour rule and of the first-frame paint each fail it) and the existing stream, thinking, settings-transfer, default-settings and token tests pass; in Chromium the feather and scramble paragraphs keep one height from the first frame and settle to the exact text, glimmer sweeps either way, reduced motion shows plain text and ink. A first-frame blank (height 0 until the first tick) was found this way and fixed. `npm run check` 161 of 166. Risks: the other 5 failures are the four known content ones plus tests/home-sections.mjs (service card and icon counts) against the uncommitted `home-services.json` edit; `npm run dev` (`--dev`) returns 500 for content because that edit adds `"hidden": true` to blocks, which `dist/content/schema-validator.js` rejects. I verified on the built copy instead.

## 2026-11-13 Classic-nav Settings gear and menus that open below a top nav
A gear after Contact (classic nav, hidden in composer mode) opens a dock popover with Theme (Light/Dark/System), Text size (Small/Default/Large, body text only via `--reader-text-scale`), Sound and Animation. Off by default behind "Show Settings gear" (`prem-nav-show-settings`, ADR-005); Text size persists as `prem-reader-text-size` and is exported. Sound and Animation call the composer menu switches' handlers (that menu disables hidden switches, so `click()` would no-op). `LiquidPopover` takes `below`; with the nav on top, both this popover and the composer's index menu open under the dock: the dock mirrors the joined outline (`mirrorPathY`, `mirrorBranch`) after the back pill is spliced, so windings stay consistent. Evidence: tests/site-preferences.mjs (new) and tests/settings-transfer.mjs pass; in Chromium the menu sits 14px under a top nav and above a bottom nav, composer index menu opens below with nav on top, every control changes its state, Large text changes body 14.4→16px with the heading unchanged; `npm run check` 161 of 165 (the four known content failures). Risk: tests/visual/settings-panel.spec.mjs fails comparing `.home-work` and carousel top margins (96px vs 0px with the carousel hidden); no rule involved was changed this session.

## 2026-11-13 Always-dark nav contrast and header controls
With "always dark" on in the light theme, the dock nav over a light page measured 1.59:1 (thin dark glass turned mid-grey, inactive links used the light theme's `--nav-link-ink`). In the light theme the always-dark dock is now denser (alpha .5, backdrop brightness .45) with lighter inactive links. Header Go Back and Previous/Next follow the same dark palette via a root `always-dark-glass` class set by `applyDockPreferences`. Evidence: pixel-sampled contrast 5.5:1 (Lab), 6.5:1 (About), Go Back 4.88:1 light / 8.83:1 dark, 4.69:1 with the setting off (light glass restored); tests/visual/control-styles.spec.mjs updated to switch the root class off too, 5 of 5 pass. Risk: dock-flash, dock-liquid and navigation-recovery visual specs fail (outline lobe flicker, gallery card click timeouts); they test geometry and clicks, not colour, but were not proven pre-existing.

## 2026-11-12 Testimonials span the selected content width
The testimonial card grid spans all three section columns instead of two. Evidence: card edges equal the project grid at 390–1920px; tests/home-sections.mjs updated and passing.

## 2026-11-12 Hero logo strip and wider Small rail
Small content rail is 1340px (was 1200). Added an endless logo marquee under the hero description (`dist/hero-logos.js|css`), a Content Home section switch `logos`, off by default (ADR-005). It sits after `[data-hero-copy]` because Flip/Flat views replace that element's children on scroll. Three identical copies; the track moves exactly one copy per loop (`--duration-logo-strip-loop`, 60s); faded and backdrop-blurred edges; paused under reduced motion; white SVGs turned to ink in light mode. Evidence: tests/hero-logos.mjs passes; in Chromium at 390/1440/1920 the loop seam measures 0px, no page overflow, 8 named logos, no animation with reduced motion, hidden by default. `npm run check`: 160 of 164; the 4 failures (card-orientation, hero-timeline, masonry-ratio, media-metadata) come from uncommitted content edits, not this change.

## 2026-11-12 Heading size, centred and spacious project title
New Type and spacing control "Heading size" (Auto by default = follows Text size; Small, Medium, Large, Extra large 1.1, Display 1.5) sets `--heading-scale` independently of Text size. Home gained "Hero heading centred" (centres the Home hero and also the project detail caption when the title sits above the picture, never when beside it); Project details gained "Details title centred" and "Details title space" (Default / Roomy / Spacious / Extra spacious / Stage); Cards gained "Card titles as headings" (on by default; off sets card titles to regular body text size and weight). All persisted and exported. Evidence: tests/design-system.mjs, tests/default-settings.mjs and tests/settings-transfer.mjs passing; headless browser at 1280px verified centred Home hero, 13.12px card titles matching body when off, Stage spacing pushing the project hero image to y=781.5px, and beside-image layout unchanged; 390px stacks cleanly. `npm run check`: 161 of 163, the two failures (masonry-ratio, media-metadata) also fail on HEAD. Risk: Display also enlarges section and footer headings, which share `--heading-scale`.

## 2026-11-11 Specimen page at #system (TASK-055, WP-16)
D-5 was answered (current layout and outline controls are production), so the scope is the components of the current design: six cards, five project pages and six page blocks, from synthetic fixtures (`dist/system-specimen.js`) with four SVGs at exact ratios in `dist/assets/specimen/` (not real project media, so the owner's content changes cannot break baselines; this also gave the brief's 2.33 ratio, which no real asset has). The route is in `app.js` only in developer mode (`isRoute`, the render branch, and the simple-transition condition); the page-heading routine skips it. `dist/system-specimen.css` is in the stylesheet bundle. Browser spec: zero console errors, visitor check, 17 baselines with reduced motion and fixed chrome hidden by `stylePath` (an inline `style` option is not valid for `toHaveScreenshot`). Two existing tests that compile slices of `app.js` were updated (`card-return-lifecycle`, `simple-transitions`). Risks: the specimen module is statically imported, so it adds a few KB to the first load (module-graph already over its budget by your decision); baselines are darwin-only; the specimen's project pages are the shipped layout, not the WP-05 ratio layout (a setting-on set would be a second set of baselines); one app.js function (`applyDetailHeading`) has a specimen guard because the page renders five detail pages at once.

## 2026-11-11 Type floors behind a setting (TASK-054, WP-15a)
New setting `prem-type-floor` (off by default; developer panel, defaults, export; `app.js` sets `data-type-floor` on `<html>`). `dist/type-floor.css`, loaded after the tokens and type presets, applies only with it on: caption and note at least 12px, `--font-size-reading` 16px at Medium (scaled by the Text size step and visitor text size), tabular figures on `.detail-caption-lead`, `.home-about-years`, `.content-metric` and `time`, and `system-ui` first in the sans stack. Values are tokens in `tokens.css`; `--type-scale-medium` twins the default `--type-scale` and the test keeps them equal. Captures (off and on, Tracr page, Medium): `/private/tmp/claude-501/-Users-przemek-Portoflio-IP/0121d941-0b9d-4441-8935-35b3a5bfc508/scratchpad/wp-15a/wp-15a-tracr-off-medium.png` and `wp-15a-tracr-on-medium.png`; I did not judge how they look. The brief's last step, replacing literal font sizes with the nearest role token only where equal, replaced none: the 66 literals are 12px (12), 13px (9), 18px (5), 17px (4) and others, and the role tokens scale with the Text size (caption 10px, note 11px, small 12px at Medium), so no literal equals a role at every step; no value changed. Risks: tabular figures reach only those four selectors (the company-and-year line on cards uses another element I did not find a class for); the Text size step could not be set through storage in my check, so the steps were verified by setting the attribute directly.

## 2026-11-11 Golden questions for the live model (TASK-053, WP-13)
`content/assistant-eval.json` holds ten seed questions (eight project and focus questions that must cite a document, two about claims the site does not support: an award and a salary). `scripts/assistant-eval-core.mjs` validates the file, scores an answer (HTTP status and fallback, `kind`, cited ids, forbidden phrases in the text or spoken line) and runs each question through `handleAssistantRequest`; `scripts/assistant-eval.mjs` is the command: `node --env-file=.env scripts/assistant-eval.mjs`, exit 1 on any failure, exit 2 without keys. It reads `process.env` only and no `.env` file was opened. Not part of `npm run check`. Docs: ASSISTANT.md "Golden questions". Risk: never run against a live model here, so the seed `mustCite` and `kind` expectations are untested guesses until the owner runs it; the no-award and no-salary phrases are my guesses at wording a model might use.

## 2026-11-11 Knowledge moves into content/ (TASK-052, WP-12)
`content/knowledge.json` now holds the four profile facts, two curated answers and the suggested questions, copied from the live module values rather than retyped. `scripts/knowledge-source.mjs` validates it (required fields, unique ids, every `sourceId` published in every content set) and generates `dist/knowledge/profile.js` and `dist/assistant-knowledge.js`; `build-content.mjs` runs it and `--check` detects stale output. The lookup functions (`findCuratedAnswer`, `suggestionsFor`, `normalizeAssistantPhrase`) are code, so they moved to the authored `dist/assistant-knowledge-lookup.js` and the generated module re-exports them; every importer is unchanged. `build-worker.mjs` copies the lookup into `dist/server/`. Docs: AGENTS.md, the constitution, ASSISTANT.md and HANDOFF.md. Risk: `dist/assistant-knowledge.js` is now generated, so a hand edit is overwritten by the next build.

## 2026-11-11 Structured project facts (TASK-051, WP-11)
`portfolio-item` gained optional `timeline {start, end?}` (ISO year or year-month), `team`, `outcomes`, `decisions`, `tools` and `platforms` in `dist/content/model.js`, with cross-checks: the end is not before the start, ids are unique, an outcome's `evidenceId` names one of the document's evidence records, and a decision's choice is one of its options (at least two). `usableDocuments` and the build's field list pass them to the model for projects only, and only when set. Nothing renders and no real project has values. Docs: CONTENT_MODEL.md. Decision to confirm: I required `timeline.start` but not `end`, so an ongoing project validates.

## 2026-11-11 The assistant reads articles, news, tables and media text (TASK-050, WP-10)
`isSourceDocument` and the build filter admit `article` and `news`; their records carry `publishedAt`, `author` and `series` (id, part, of). `blockLines` now includes table headings and cells (previously dropped) and an image or video block's alt plus its asset's new optional `description`; the lookup is a new `assets` option on `handleAssistantRequest`, built into `dist/server/content.js` (`assistantAssetSets`) and passed by `worker/index.js`, `api/assistant.js` and `deploy/node-server.mjs`. `modelRequest` sends the corpus as its own user message, then the question and history: three messages, so tests that read `messages[1]` for the question now read `messages[2]`. Corpus is about 44,000 characters (was about 25,000). Also lowered the token-leak font-size ceiling to 66 (a literal was removed since 2026-11-10). Risk: 13 test files now fail (card-category, card-company-year, card-details, card-orientation, content-model, footer-switch, hero-timeline, interaction-commands, masonry-ratio, media-metadata, module-graph, project-backdrop, project-menu); they concern Rios, Merlin, the hero and cards and follow owner edits since 2026-11-10 (content 27 to 29 documents; first-load graph now 922,562 bytes against the 902,282 budget). Not investigated further.

## 2026-11-10 Token leak ceilings and duration roles (TASK-043, WP-14)
`tests/token-leaks.mjs` counts literals in the authored stylesheets (everything in `clientStyles` except `tokens.css`) and fails above the recorded ceilings: 74 hex colours, 133 durations (`<n>ms` or `<n>s`), 67 literal font sizes; it also fails when a count drops below its ceiling, so ceilings only go down. The brief's rough figures (74, 97, 50) used different counting rules; these are the exact numbers under the rules written in the test. `tokens.css` gained twelve `--duration-*` roles; the older per-component duration tokens keep their names (tests read them) and the test keeps them equal. `DURATION.detailReveal` (220) is the JavaScript twin, used by `detail-content-reveal.js`. Replaced literals: the tooltip arrival (240ms) and the card copy fade-out (180ms). Not replaced because they match no role: 110ms and 130ms project-menu transitions, `.2s` colour fades, `.18s` nav opacity, `.4s` and 1s split-panel transitions, the 90ms card copy hover-in. Risk: the card copy fade-out is not on screen at the default layout, so its computed value was not read in a browser; the token holds the same 180ms. `--surface-hover-out-duration` reads 0ms in the live page, so something overrides it at runtime (not investigated).

## 2026-11-10 Card worlds load on first use (TASK-042, WP-08 partly)
`scripts/module-graph.mjs` measures the static graph from `app.js`. The card worlds (the only code that imports three.js) moved behind `card-world-loader.js`: `runNavigation` loads them before a card-world route changes the page, a direct visit loads them while mounting, and a failed download shows the toast and keeps the previous page (the hash is restored). `build-worker.mjs` writes a `modulepreload` list for the static graph into the hosted `index.html` only. First load: 185 modules and 1555 KB down to 174 and 839 KB. Not done: the assistant, voice, hand-tracking and settings groups (startup mounts tied to the dock). Risk: `npm run test:visual` shows 26 failures of 82; the same 26 fail on a clean build of HEAD, against TASK-037's recorded 12 (the list there has grown and needs refreshing).

## 2026-11-10 Asset roles are data (TASK-041, WP-06a)
`dist/asset-roles.js` holds `isBackdrop(asset)` (`role === 'backdrop'` or an id ending `-bg`), with `scripts/asset_roles.py` as its twin; `image-freshness.mjs`, `build-backgrounds.mjs`, `media-metadata.mjs` and `optimise-images.py` use it (the brief said three checks; there were four). The asset schema gained optional `role`, `sourceCornerRadius` and `sourceEdgeInset`; `tracr-transfer` (34) and `playstation-content` (2) now carry theirs in `content/catalog/assets.json`, and `dist/asset-quirks.js`, filled by `createContentStore`, feeds `image-frame.js`. Docs reworded. Risks: the quirk lookup is module state filled when a catalog loads, so code that draws an image before any store exists would see no quirk; catalog2 inherits `assets.json` so needed no edit; ADR-002 still says "id ending `-bg`" (decision records are superseded, not rewritten).

## 2026-11-10 Project page layout follows the hero ratio (TASK-040, WP-05)
New setting `prem-detail-ratio-layout` (off by default; developer panel, defaults, export). `detail()` now writes `data-detail-shape` from `cardRatio` (`detail-shape.js`: wide at 1.2 or more, tall below 0.8, else square). `detail-shape.css` applies only with the setting on: wide puts the media across the rail with copy below, tall puts copy beside a sticky image capped to the viewport (70svh and centred below 751px), square is an even split. Thresholds and caps are tokens. Evidence: tests/detail-shape.mjs, tests/visual/detail-shape.spec.mjs, `npm run check` 160 of 160. Risks: no catalogue project is square, so that shape was checked on a forced page only; three browser specs (detail-title-spacing, mobile-content-width tracr, settings-panel) fail identically at HEAD.

## 2026-11-07 One-time reset of retired settings
Retired controls without a replacing menu (hero carousel, featured stage, hero timeline and its mode, native snap, per-area control styles, card glass style, image blur and ripple, Flip/Flat home view) kept applying stored values with no visible control. `applyDefaultSettings` now returns the 14 `RETIRED_STORAGE_KEYS` to their presets once, guarded by `prem-retired-settings-reset`, so later choices and imports persist. Owner's settings exported first to `settings/prem-portfolio-settings-2026-11-07.json`. Evidence: all `tests/*.mjs` pass, including new reset and marker cases in tests/default-settings.mjs. Not browser-verified. Risk left: `prem-hero-timeline-text-enabled` has no preset, and the ripple/motion-blur sliders sit inside `prem-motion-settings`; neither is reset.

## 2026-11-07 Review fixes: proxy menus, dock radius, padding default
Code review of the uncommitted settings-proxy work. Proxy menus now write a whole option or nothing (blocked while `busy`/`navigationPreparing`), refresh once per choice, and re-sync when `applyCardAppearance` sets their switches. The composer row no longer counts as wrapped with no actions (the radius was -Infinity). Added the `prem-page-image-card-share` default (16) and rejected a blank stored value. Regenerated `site.css`, which was missing the mobile `card-background-hidden` rule. Untracked `.DS_Store`. Evidence: all `tests/*.mjs` pass, including a new blocked-choice case in tests/settings-proxies.mjs. Risk left: retired controls still apply stored non-preset values with no visible control (needs owner decision); one menu choice still runs each switch's own relayout.

Newest first. Add an entry after meaningful work: what changed, the evidence, and any risk left. Do not rewrite old entries; correct them with a new one.

## 2026-11-06 Developer settings tidied: 33 controls retired, 15 switches behind 5 menus

From an inventory of the panel's 201 controls against the published preset. Pass 1 hides rather than deletes (AGENTS.md): retired controls carry `.setting-retired` (`style.css`: `display:none`) and stay in the panel, so storage, export, import and publishing are unchanged (export still 202 keys). Retired as superseded and off in the preset: hero carousel and its three knobs, featured stage, hero timeline (+ text, interaction mode), the Flip and Flat homepage layouts (options hidden), native snap, glass cards, image ripple and directional blur (+ sliders and their note), and the five per-area control style overrides. Merged: new menus Client, Title and Description (7 card switches), Card hover (hide hover + effect) and Name and description (3 header switches). `settings-proxies.js` reads the retired switches, and on change sets only those that differ and fires their own `onchange`; the menus are `data-settings-scope="proxy"`, so they are not exported. Kept visible after checking the code: stiffness/damping (project drag physics), intensity (ambient light), reflections/afterglow/overshoot (materials and springs). Evidence: new `tests/settings-proxies.mjs`; `settings-transfer` coverage counts proxy controls separately; all 156 test files pass and `npm run check` passes; headless browser with the published preset: menus read hidden / category / companyYear / off / avatarLine, 0 retired controls visible, choosing "Above the title" adds `card-client-above` and stores it, choosing "Two lines" hides the avatar and drops one-line, 0 page errors. Follow-ups: TASK-038 (delete the code paths), TASK-039 (open questions).

## 2026-11-05 Header name and description press down

The header avatar/name (`.brand`) and "Product designer & builder" (`.discipline`) now shrink on press and spring back like the menu items, using the shared `--glass-button-press-*` tokens on the `scale` property so the header swap's `transform` is untouched; off for reduced motion and Animation Off. Evidence: headless browser, mouse held down on each: computed scale 0.92, back to none after release; all test files pass, with a `press-feedback` assertion added. Risk: 0.92 is the button scale and may feel strong on a text line; it is one token if it should be softer.

## 2026-11-05 Split contextual pills hug their buttons; Go Back text matches the nav

With the split project controls and the actions above the dock, View prototype and Full screen were drawn as two row-wide pills cut at the gap, so Full screen was a 185px pill around a 38px icon and View prototype had empty space on its left. `composer-context.js` `measure()` now gives each group its own rect whenever the row is wider than its groups, not only when they wrap onto two rows. The Go Back button used the 12px nav-item token while the nav items use the body tokens (16px, with letter spacing); `portfolio-assistant.css` now uses the body tokens with 8px side padding so the label fits the 78px button. Evidence: headless browser on Tracr, bottom nav, split controls on: View prototype and Full screen pills now hug their buttons (the Full screen pill is round); `composer-context`, `composer-controls`, `liquid-popover`, `contextual-popovers`, `dock-back-skin`, `portfolio-assistant`, `design-system` and `nested-radii` pass. Risk: not checked at phone width, where Go Back overflows its 74px button by about 2px.

## 2026-11-05 Dock liquid outline: no hairline, horns or sharp shoulders while pieces emerge

Three artifacts in the traced dock outline, reproduced by rendering `liquidOutline` frame by frame. (1) A back pill thinner than the 0.5px trace cutoff dropped the outline to the analytic path, whose 0.35px-wide, 28px-tall branch the rim stroked as a vertical hairline; `liquid-contour.js` now keeps tracing while any moving piece is still too thin. (2) Horns above and below the emerging back pill: the ellipse distance was scaled by the short radius, so the field stayed near zero above a thin ellipse, and the piece was already 28px tall at 1px wide, taller than the bar's round end. The ellipse distance now divides by its gradient, and `dock-liquid.js` caps the back piece's height at 1.5× its width (`DROP_ASPECT`) so it leaves as a drop. (3) Sharp shoulders on a growing popover: mixing an ellipse into a large 24px-radius box showed the box's corners; the corner radius now grows from pill-round to settled, with the ellipse kept only for the first slivers. Evidence: before/after contact sheets for the popover, back pill and context pill; all 155 node test files pass; `tests/visual/dock-liquid.spec.mjs` passes; `dock-flash.spec.mjs` fails the same way on unmodified HEAD (known, TASK-037). Risk: a drop only 1–2px across still traces as a tiny point, because it is smaller than the 2px sampling grid.

## 2026-11-03 Padding default changes now reach the browser (key moved, no seeding)

Raising the default to 16% changed nothing for the owner: `applyDefaultSettings` saves each default into a browser the first time and never overwrites it, so the earlier seeded 8 stayed. The padding now lives under `prem-page-image-card-share` and is not in `DEFAULT_STORAGE_VALUES` (only an explicit slider choice is stored; the slider's own default, 16, applies otherwise), so the old seeded value is ignored and future default changes take effect. Slider range widened to 0–40%. Evidence: headless browser with a stale seeded 8 under the old key: unset gives 16% (205px on a 1280px card, 870px image); a saved 32 gives 32% (410px padding, 461px image); 0 page errors. Tests: page-blocks, default-settings, settings-transfer pass; all 155 files pass. Note for other settings: any default raised after release has the same stale-seed effect.

## 2026-11-03 Page image card padding doubled to 16%

Default raised from 8% to 16% of the card's width at the owner's request (slider range 0–30% unchanged; a value already saved by moving the slider is kept). Evidence: headless browser with the owner's settings and no saved padding: a 1280px card has 205px padding (870px image), a two-up 628px card 100px (427px image), a 552px phone card 88px (375px image); 0 page errors. `page-blocks` follows the new default. Open: on phones 88px leaves a 375px image on a 552px card, which is tight; a smaller share on small screens is easy to add.

## 2026-11-03 Page image card padding: 8% by default, on a new storage key

12% read as too big. Cause beyond the default: the earlier pixel version had seeded `64` into the browser under `prem-page-image-card-padding`, which the percentage version read as 64% and capped at 30%. The setting now lives under `prem-page-image-card-padding-percent` (default 8, range 0–30), so the old value is ignored. Evidence: headless browser with the owner's settings and a stale `64` saved under the old key: a 1280px card has 102px padding (1075px image), a two-up 650px card 52px, a 552px phone card 44px; no overflow, 0 page errors; `playstation.json` restored byte-identical. All 155 test files pass.

## 2026-11-03 Page image card padding is a share of the card, 12% by default

The card padding was a fixed 64px: tight on desktop, heavy on phones. It is now a percentage of the card's width (`prem-page-image-card-padding`, 0–30%, 12 by default, applied as `--page-image-card-padding: N%`; CSS padding percentages follow the card's own width). Evidence: headless browser with the owner's settings: at 1440px a 1280px card has 154px padding (a 973px image), a two-up card 650px has 78px, at 600px a 552px card has 66px (a 420px image); no overflow, 0 page errors; the owner's `playstation.json` was restored byte-identical after the temporary pair. Tests: `page-blocks` follows the new range and default. The Developer settings text and `CONTENT_MODEL.md` say it is a share of the card's width.

## 2026-11-03 Page images in cards, and two to a row

Design → Images → Page images: "Wrap images and videos in cards" (`prem-page-image-cards`, off) and "Card padding" (`prem-page-image-card-padding`, 64px, 0–160), saved, exported and seeded like the other settings. Each page-block image or video now sits in a `.block-media-frame` (`page-blocks.js`); with cards on it becomes a card on `--card-surface` with `--radius-card` (the card rounding setting) and the padding, the caption under it (`article.css`). A section with `layout.columns: 2` puts its images and videos two to a row at 751px and wider, across its `layout.width` (page by default), with headings and text spanning the row; phones stack. Evidence: headless browser with the owner's settings and a temporary two-image section on PlayStation (file restored byte-identical): at 1440px cards measure 960 wide with 64px padding and 46px radius, the pair sits side by side at x 58 and 732 (650 wide each) on the same row, captions below the cards; at 600px everything stacks at 552px; no horizontal overflow, 0 page errors. Tests: `page-blocks` covers the frame, two-column markup and CSS, and the settings markup; all 155 test files pass. Open: 64px padding leaves a 424px image on a 600px phone; a smaller padding on phones may read better.

## 2026-11-03 First real page blocks: PlayStation

`projects/playstation.json` gains a section "In the product" (heading is a placeholder for the owner to rename) with the unused `playstation-content` screenshot at 960px (caption = its recorded alt text) and the unused `sony-content-pipeline` video at page width with the screenshot as poster; no new copy was written. `catalog2` gets it too (it extends `catalog`). Evidence: headless browser with the owner's settings at 1440px: heading at x 420 w 600, image 960×600 loaded (the source is 999px wide, so 960 is its natural maximum), video 1325×828 with poster and lazy loading, walkthrough video still off the page, 0 page errors; `npm run check` all 155 pass (page-blocks no longer uses PlayStation as its no-blocks example); build passes. Screenshot for review: the scratchpad file `playstation-blocks.png`.

## 2026-11-03 Every test passes (TASK-004, TASK-005, TASK-034, TASK-006 done)

All 155 test files pass; `npm run build` and `npm run check` exit 0. Content: the home description's double space ("10+ years  products") is now one (visitors already saw one, since HTML collapses spaces). Tests: hero-timeline and home-layout compare the description as visible text (highlights wrap words in tags); hero-timeline follows the six-column home grid; project-media-focus checks the close button takes its surface from the project controls' style, and stands in `removeEventListener`, `document` and the close button for `close()`; content-model and interaction-commands add duplicate placements to a copy of the catalog instead of expecting them in the live layout, follow Porter's home card, and derive the capability count from the catalog; home-layout gives its fake cards sizes (landscape image expansion measured NaN, and NaN heights let its rhythm assertions pass for the wrong reason), requires numeric heights, uses non-featured Galachain as the short card, and covers list-only projects generically; settings-transfer and site-settings follow TASK-034 (explicit published fields, explicit legacy fixture); project-entry-memory gives Back a `document` and also checks it closes an open sphere viewer first. Code: caption pinning moved from `liquid-surface.js` into `caption-travel.js` (`captionPinner`), bringing `liquid-surface.js` back to 200 lines; re-verified in the browser (captions hold at 58,383 entering and leaving in both switch states, intro wraps 4/4/6/5/1 throughout, content below stays at 765). TASK-006 was already satisfied (Bastion matched in both sets) and `HANDOFF.md`'s stale Bastion line is corrected.

## 2026-11-03 More stale tests repaired (header-spacing, project-media-focus)

`header-spacing` now passes: its pins followed the control-style consolidation (the plain menu is the ghost control style, scoped by `#dock.control-ghost`, so no `!important`; `data-plain-nav` became `.control-ghost`), the Experience and Side projects sections take the main section heading instead of a smaller `h3`, and the Contact switch label is "Show title". `project-media-focus` now expects the prototype button under the picture (it asserted the opposite) but still fails at its pins on the close button's old border and fill (lines 26-29), left for a decision. Evidence: each test rerun; the full suite goes from 10 failures to 9: assistant-sources and hero-timeline (the home description's double space), content-model and interaction-commands (duplicate card ids), home-layout, project-media-focus, project-entry-memory (TASK-005), settings-transfer and site-settings (TASK-034).

## 2026-11-03 Tests brought up to date with the standalone Experience sections and recent content

Fixed the tests that had fallen behind the Experience / Side projects work and your later content and copy edits. `about-page` expects How I work before Experience; `home-about` expects ten rows (the Independent role was added) and the 2006–Present range; `home-sections` names the current quote authors (Paul Wilsher, Santiago Jaramillo); `project-media-focus` counts a watch link as a prototype action (Bastion and Galachain use one); `lab-page` pins the Lab's title and structure but no longer its wording; `header-spacing` expects the glass classes on Go Back. One content character changed: the Carter London row read `2006-2009` with a hyphen, now an en dash like the other rows (`home-about.json`). Evidence: each test rerun; the full suite goes from 14 failures to 10. Still failing: content-model and interaction-commands (card ids `rios-02`/`playstation-02` that the home layout no longer produces), home-layout (a measured card height), project-media-focus (later, at a playstation prototype assertion), header-spacing (a plain-menu CSS assertion), settings-transfer and site-settings (TASK-034), project-entry-memory (TASK-005), hero-timeline and assistant-sources (the home description reads "10+ years  products", with a double space, so a word may be missing; content left as is).

## 2026-11-03 catalog2 is a set that extends catalog

`catalog2.json` was a full copy of `catalog` that differed in one document (`tracr`). It is now `content/catalog2/`: an `index.json` with `"extends": "catalog"` and `projects/tracr.json`. `scripts/content-source.mjs` merges a set onto its base (listed documents replace by id in the base's place or join after; `remove`; a shared file in the set replaces the base's; unknown removals, remove-and-list, and circular `extends` fail loudly). Evidence: the assembled `catalog2` was identical (deep and serialised) to the old file before it was moved out (a copy is kept outside the repo); after rebuilding, `dist/content/catalog2.json` and `catalog.json` are byte-identical to the pre-split build; the dev server serves both equal to the built files; `check-images` passes. Tests: `tests/content-source.mjs` extended; full suite unchanged (same 14 failures). Note: `HANDOFF.md` says `catalog2` points Bastion at the landscape `bastion2.mp4`, but the sets do not differ in Bastion; that line is out of date. Not touched here.

## 2026-11-03 Articles as Markdown files (step 3)

`content/catalog/articles/<id>.md`: a JSON header fenced by `---` (with `"blocks": "below"` marking where the blocks sit, so the document keeps its key order) and a body where `## Heading {#id}` starts a text block, blank lines separate paragraphs, `::image{...}`, `::video{...}`, `::section{...}` ... `::end` and pipe tables give the structured blocks. No dependency, no inline Markdown. `scripts/article-markdown.mjs` parses (errors name the file and line), `scripts/article-markdown-format.mjs` writes and refuses anything it cannot carry exactly (other block types, extra fields, multi-line text); `scripts/content-source.mjs` reads `.md` articles beside `.json` documents (file name = id, only articles, every file listed). Both real articles were converted: the assembled catalog is identical (deep and serialised) and, after rebuilding, `dist/content/catalog.json` and `index.json` are byte-identical to before; the two JSON copies were moved out of the repo's new folder (originals remain in `git` as part of the old `catalog.json`). Evidence: dev server's catalog equals the built one; both articles render in the browser with 6 and 9 sections, the table, and 0 page errors. Tests: `tests/article-markdown.mjs` added (parsing, nesting, tables, loud errors, exact write-back, the real articles write back unchanged), `tests/content-source.mjs` extended; full suite unchanged (same 14 failures). Open: quotes and other block types still need JSON; `catalog2.json` still a full copy.

## 2026-11-03 Page blocks on project pages and articles (step 2)

Project pages never rendered blocks (their only block, the walkthrough video, feeds the card hover), and articles passed no content store to the block renderers, so no image or video block could ever render there. New `section` block (title, label, `items`) and `layout.width` (`content`, `960`, `1280`, `page`) in the model; new `dist/page-blocks.js` renders a flat list of sections in the reading column with plain `<figure class="block-media">` images and videos and a caption underneath, and a block's width overrides the site-wide Article images setting (`article.css`). Articles and project pages (`.page-blocks` after the facts, `bodyBlocks` from the provider = every block except the hover video) use it; the grid pages gain `section` through `content-blocks.js`. The blocks fade in with the page reveal. Evidence: headless browser with temporary blocks on PlayStation and an article (then restored byte-identical): at 1440px images measure 600 / 960 / 1280 / 1325 (page) wide at x 420 / 240 / 80 / 58 with captions, 1100px caps 1280 at the 1012px page, 600px phones fit 552px with no horizontal overflow; the walkthrough video stays hidden; opening and closing PlayStation with blocks shows them fading in to opacity 1 with 0 page errors. Tests: `tests/page-blocks.mjs` added; `content-renderers` now expects project blocks beneath the facts (it asserted they were hidden); `content-widths` assertions follow the `:not([data-block-width])` rules; full suite unchanged (same 14 failures). Open: nothing authored uses blocks yet; in the stacked project layout (Details title beside image off) the facts stay left-aligned at half page while blocks are centred; `imageMarkup` still offers browsers sizes up to 1000px, so a 1280px image on a 1x screen picks the 1200px copy.

## 2026-11-03 Content split into one file per document (step 1)

`content/catalog.json` (79 KB, 30 documents) is now `content/catalog/`: `index.json` (document order), one file per document in `pages/`, `projects/`, `articles/`, `news/`, `components/`, plus `assets.json`, `presentations.json`, `layouts.json`. One loader, `scripts/content-source.mjs`, reads a set from either form and validates it (file named after its id, folder matching its type, every file listed once, unknown types named, a set in only one form); `build-content`, `build-backgrounds`, `image-freshness`, `optimise-images.py`, the dev server (`deploy/development.mjs`, `node-server.mjs`) and nine tests use it. `catalog2.json` stays a single file (it carries the owner's uncommitted edit). Evidence: the split reassembled to a deep- and serialisation-identical catalog before the original was moved; after rebuilding, `dist/content/` and `dist/server/` match the pre-split build except two generated comment lines that now name `content/catalog/`; the dev server's `/content/catalog.json` equals the built file; site routes load with 0 page errors; `check-images` passes; new `tests/content-source.mjs`, and `tests/development.mjs` now also covers editing one page file and a stray unlisted file; full suite unchanged (same 14 failures). Not run: `npm run images` (regenerates image files); the Python reader was checked to parse and read the 42 assets. Next: blocks on project pages with sections, headings, captioned media and per-block width (step 2).

## 2026-11-03 No company copy at the top-left corner when going back

Going back from a project, the card's company name appeared at the very top left of the screen. The return fades in copies of the card's text at its slots; with the company hidden on cards (`display:none`) that line has no box, so its copy was placed at 0,0 at full opacity. Card text the card does not paint now gets no copy in either direction (`liquid-surface.js`: target needs client rects; source skipped when hidden). Evidence: headless browser with the owner's settings, every visible text copy recorded per frame for Gala, Tracr and Merlin, open and back, switch on and off: before, a "Gala" / "Tracr" / "Merlin" copy at 0,0 with opacity 1 on every return; after, only the title and Company · Year copies, each at its real slot; 0 page errors. Tests: `card-text-travel` assertion added; full suite unchanged (same 14 failures).

## 2026-11-03 Project text matches article width; article images gain 960 and 1280

Project facts sat in the same centred 600px column as article text, but each `dd` kept the older `max-width:48ch` (design-system.css), so the text stopped at about 433px. On project pages with a picture the cap is lifted (project-media-focus.css), so the text fills the reading column. Article images gained Wide · 960px and Wider · 1280px between Text width and Page width (`--content-width-media-wide` added; app.js accepts the four values). Evidence: headless browser with the owner's settings at 1440 and 1100px: PlayStation facts 600px wide at the article's x; a test image block in an article measured 600 / 960 / 1200 / 1200 at 1440 (page 1200 caps 1280) and 600 / 960 / 1012 / 1012 at 1100; choice saved and set on the root; 0 page errors. Tests: `content-widths` updated; full suite unchanged (same 14 failures). Open: no project has image blocks under the facts yet, so project images have no width option; no article has an image either, so only a test block was measured.

## 2026-11-03 Project page content holds still while a card opens it

During a card-to-project morph the content under the caption slid up and then jumped about 45px when the live page took over, and the caption's intro wrapped differently ("monetise" moved up a line on landing). Both came from the morph copies living outside `main`: `main:not(.wide-project-hero):not(.home-canvas)>.detail` (design-system.css) zeroes the page's inline padding and sets its top padding, so the copy had 52px side padding (a 224px caption instead of 244px) and a different top. Each copy now carries the live node's computed padding (`placedPadding` in morph-visibility.js; the closing copy reads it in `snapshot`). A project page opened from a card is also held at its final place for the whole morph (`incomingDrift` 1; other incoming pages keep the 12% drift), so only the picture travels. Evidence: headless browser with the owner's settings, both switch states: intro words per line 4/4/6/5/1 on every frame and after landing, caption 244px at 58,383, content below at 765 throughout and after landing; going back the caption holds at its place; 0 page errors; full suite unchanged (same 14 failures).

## 2026-11-03 Go Back no longer paints a second skin over the dock

On project pages Go Back was visibly darker than Previous/Next and the nav. It sits on the dock's own morphing glass, but `control-style.css` also gave it the control surface's fill, border, shadow and backdrop blur (`#assistantBack` carries `control-surface`), so the dock's glass showed through a second, darker layer. The surface skin and hover rules now exclude `.assistant-back` (`:not(.assistant-back)` in both selectors of each rule); `dist/site.css` regenerated. Evidence: headless browser with the owner's settings, mean pill colour sampled from screenshots as text: Go Back 72 before, 119 after, against 120 (Previous/Next) and 125 (nav); under glass 142/142/145 and ghost 247/247/248 it also matches. Tests: `tests/dock-back-skin.mjs` added; full suite unchanged (same 14 failures). Risk: Go Back's hover now uses the dock's own hover tint (`#dock .assistant-back:is(:hover)`), not the control style's hover fill; not measured.

## 2026-11-03 Home hero staggers back in on Go Back

Opening a project fades the hero out bottom-up (`fadeHomeChrome`); going back it snapped in. `revealHomeHero` (`retained-home.js`) now plays the mirror on an animated return (only when `stageHomeReturn` runs, so never under reduced motion): badge, heading, description, top-down, each `duration*.12` apart, `duration*.4` long, `EASE.settle`, `fill:'backwards'`, tracked by the transition control. Evidence: headless browser with the owner's settings: on Go Back the heading rises from 0 and the description follows a step later (badge hidden by settings), 0 page errors. Tests: `tests/home-hero-return.mjs` added; `card-return-lifecycle` fixture gained a `revealHomeHero` stub; full suite unchanged (same 14 failures).

## 2026-11-03 Project caption no longer drifts during the card morph

The caption on a project page rode the moving page copy: entering, it arrived about 140px high and slid down; leaving, every line but the pinned title slid down and right. The copy is a clone whose caption also lays out slightly differently, so `liquid-surface.js` now pins the clone's caption to the live caption's measured place (entering: the live page; leaving: `captionRect` from the snapshot), from the first staged frame. Evidence: headless browser with the owner's settings, both switch states: caption lines in the moving copy sit at the landed positions (58,383 / 427 / 477 / 631) on every sampled frame, entering and leaving; 0 page errors; full suite unchanged (same 14 failures). Risk: `liquid-surface.js` is now 207 lines, over the 200-line split rule.

## 2026-11-03 Card text travel switch and the company flash on opening a project

Opening a project from a card flashed the company in front of the title ("Gala. Web3 film platform"): the moving copy cloned the card heading with its hidden inline company. Card copy is now captured as painted (`visibleClone`, and hidden lines count as hidden). New Motion switch **Card text travels** (`prem-card-text-travel`, default on): on, the card's own lines travel into the matching caption lines and the lines only the page has stagger in; off, nothing is carried or faded and the whole caption staggers in. The site title also became "Prem Luczak - Product Designer & builder" (pages: "Page — …"). Evidence: headless browser with the owner's settings file (Gala, and Gala and Tracr with Company · Year off): no visible company copy, title and second line travel to the caption, intro/results stagger in; off mode: no text copies, caption lines reach 1 in order title, lead, intro, results; 0 page errors. Tests: `tests/card-text-travel.mjs` added; `shared-copy` and `shared-heading` fakes gained `getClientRects`; the full suite has the same 14 failures with and without this change. Risk: matching is by exact text, so a card line the page words differently falls back to the page fade; Off applies to card entries only (gallery and chat entries unchanged).

## 2026-10-29 Softer card hover and press feedback (TASK-036)

Card-only timing tokens now give hover a 300ms standard curve, press a responsive 160ms press curve, and release a gentler 360ms return. Existing centred 0.985/0.97 scales remain unchanged. Scale feedback is independent of the instant colour-hover preference and button/nav timing. MOTION.md records the distinction. Evidence: build, press-feedback and motion-tokens checks pass; six browser tests pass for timing, settled scales, reduced-motion/Animation Off and unchanged faint secondary text across all hover modes. Full check still stops at the existing `tests/about-page.mjs:34` section-order assertion.

## 2026-10-29 Mascott travel speed control (TASK-035)

Added a native Speed slider to Mascott: 25–300%, default 100%. The setting persists locally and participates in preset export/import. Travel duration and transition animations scale inversely with speed; changing speed during travel preserves the path and current progress. Idle/linger timing stays independent. Evidence: build, motion/engine tests across two different trip geometries and 25/100/300% rates, and all six browser checks pass, including live wiring, preset persistence, desktop/phone layout and appearance. Three startup/material checks initially timed out under host load and passed on an isolated rerun; full check still stops at the existing About section-order failure (tests/about-page.mjs:34). No deployment.

## 2026-10-29 Mascott developer tab and live appearance configuration (TASK-033)

Developer settings now has a Mascott tab after Motion, with the existing Show mascot control and dropdowns for material, palette, glow effect, glow colour, motion effect and Liquid/Aura variety. Choices update the real renderer immediately, persist locally and join portfolio preset import/export/publishing through the shared allowlist. The tab grid creates one equal column per tab at desktop and phone widths. Fixed the pink/default look at startup: the adapter upgrades its detached custom element before assigning config, avoids pending assignments that could shadow the component setter, and reads the CSS stage size while hidden. Evidence: build, five focused Node checks and all sixteen distinct browser checks pass, including all eight materials, two different preset configurations, visible/hidden startup, responsive panel fit, drag physics and PNG/GPU recovery. The full check still stops at the existing About section-order assertion at tests/about-page.mjs:34. The focused settings-transfer/site-settings checks reveal legacy-fixture drift in the current exported profile; recorded separately as TASK-034. No remote publication is in scope.

## 2026-10-29 Mascot travel inherits smudged glow and deformation (TASK-032)

The shared Mascott package now measures inline container movement inside its existing render loop and rebases the glow/previous-position history into the moving canvas. The unchanged drag physics therefore produce the same trailing glow, turn, stretch and braking squash while the portfolio's agent shell travels; these settle at rest. Initial placement/resizing and reduced motion do not introduce travel effects. Rebuilt the standalone embed, updated its provenance checksum and padded the draw canvas so the smudge is not clipped; the original position and click region remain unchanged. Evidence: all 175 package tests, package typing/source checks and builds, folio build, four existing agent/assistant checks and ten focused browser checks pass. Two distinct motion datasets prove parity with dragging; browser tests verify the actual halo trail and body-deformation shader values for horizontal/diagonal travel, plus reduced-motion/animation-off states. The full folio check still fails at the existing tests/about-page.mjs:34 About section-order assertion. TASK-031 is complete: this is local integration only, and Vercel publication/authorization is no longer required.

## 2026-10-29 Packaged WebGL mascot with PNG fallback (TASK-031)

The portfolio now loads the existing standalone @mascott/embed 0.1.0 production bundle, isolated from the site's other Three.js version and requiring no npm dependency installation. The WebGL face uses gloss, white capsule eyes and cloud glow; the existing agent engine retains travel, placement, sizing and assistant activation. The original PNG remains visible until the first frame, when the bundle or WebGL is unavailable, and during context loss; restoration returns the WebGL face. The existing Show mascot and animation settings remain authoritative (the shipped settings profile currently hides the mascot). Evidence: production build, four existing agent/assistant checks and all six focused browser checks pass, including desktop/mobile and GPU recovery. Component captures are under test-results/mascot-webgl-*/. Full check still fails at the existing tests/about-page.mjs:34 About section-order assertion. Live publication is blocked by Vercel team access (403); the integration is built locally but not published.

## 2026-10-29 Balanced phone hero gaps and carousel preview (TASK-030)

Phone homepage carousel layouts now use one medium-rhythm gap from visible header content to hero and from hero to carousel. Horizontal home carousel landscape/portrait widths are capped with existing gutter, mobile-gap and spacing tokens, preserving a next-card sliver even with larger saved size/gap settings. Desktop rules are unchanged. Evidence: build, mobile-carousel and hero-viewport unit checks pass; 17 browser checks pass, including equal settled-layout gaps and partially visible next projects at 375/430px plus full-width content across five routes. Full check still stops at the existing `tests/about-page.mjs:34` section-order assertion.

## 2026-10-29 Mobile full-width text audit (TASK-029)

Measured Home, About, project details, Lab and Contact at 375px, 600px and 768px. About's introduction retained a six-column grid and shrank to 30.5px at 375px; its shared text grids now collapse at the existing 1000px narrow-content breakpoint. The About hero stacks there, and the external homepage carousel caption also takes the full track. Project details already passed once the probe handled display:contents. Evidence: build, content-widths and 17 browser checks pass, including preserved desktop Home half-width sections and detail caption spacing. Full check still stops at the existing `tests/about-page.mjs:34` section-order assertion.

## 2026-10-29 Restore compact detail title/company spacing (TASK-028)

Detail caption company/year spacing now shares the carousel card's space-title-eyebrow token rather than the larger space-4. Intro and image spacing remain unchanged. Evidence: build and detail-caption unit test pass; browser geometry matches the measured carousel gap at desktop/mobile widths with editorial headings on and off. Full check still stops at the existing `tests/about-page.mjs:34` section-order assertion.

## 2026-10-29 Card secondary rows keep their faint colour (TASK-027)

Removed summary-row brightening on hover/focus/gesture and made its faint colour independent of the changing hover fill, preserving the resting page-versus-card surface choice. Title brightening and other hover effects remain unchanged. Evidence: build, press-feedback and four browser tests pass, checking two cards in both themes across reveal, reveal-soft, tint and glow, with pointer, keyboard-focus and gesture states. Full check still stops at the existing `tests/about-page.mjs:34` section-order assertion.

## 2026-10-29 Remove gallery toolbar and wrapper spacing (TASK-026)

Removed the gallery-toolbar div and its obsolete CSS/retained-transition references while preserving the accessible heading. Explicit zero padding and block margins on the gallery grid, zero padding/margins on slot/placement divs, and zero bottom padding/margin on home-work leave card gaps and external section rhythm intact. Evidence: build and browser checks pass for regular/masonry at desktop/mobile sizes and adjoining About columns. Existing home-layout unit assertion fails at line 60 (`516 !== 1060`); the full check still stops at the existing About section-order assertion at line 34.

## 2026-10-29 Shared half-width homepage About sections (TASK-025)

Homepage About introduction, How I work, Experience, Side projects and Thoughts now keep their headings and content together on the left half-track, using the existing column gap. Nested grids no longer halve or offset the text again. Sections become full-width at the existing 1000px content breakpoint; the separate About page is unaffected. Evidence: build, content-widths unit check and measured browser geometry at 1440px, 1920px and 390px pass. Full check still stops at the existing `tests/about-page.mjs:34` section-order assertion.

## 2026-10-29 Fully rounded footer label buttons (TASK-024)

LinkedIn and Email labels use a dedicated pill-radius token; icon geometry and shared Ghost/Outline/Glass materials and feedback stay unchanged. Evidence: build, footer-switch and all five control browser checks pass, with both label radii measured across every variant. Full check remains blocked by the existing `tests/about-page.mjs:34` section-order assertion.

## 2026-10-29 Hide the empty navigation shell (TASK-023)

A shared control stylesheet guard hides an empty dock without changing saved preferences. The composer and active project controls remain available. Evidence: build, menu-icon-settings and seven browser checks pass, including Home/Lab empty states, restoring each navigation item, persistence and composer availability. The existing full-suite About assertion remains unrelated.

## 2026-10-29 Footer contacts inherit the shared control variants (TASK-022)

LinkedIn and Email no longer force Ghost when their labels are shown. Both presentations inherit global/Utilities styling. The existing option is labelled “Text labels instead of icons”; saved values remain valid, but affect presentation only. Label controls have padded, rounded button geometry; obsolete footer material/hover rules are removed so the shared variants own feedback.
Evidence: build and footer-switch, settings-transfer and site-settings checks pass. All five control-style browser tests pass, including footer label materials in Ghost/Outline/Glass, hover/press, icon presentation, Utilities override and reload persistence. The unrelated full-suite failure remains documented under TASK-021.

## 2026-10-29 Inherited control variants replace overlapping toggles (TASK-021)

Design → Controls now owns Ghost, Outline and Glass globally, with saved Navigation, Project controls, Carousels, Suggestions and Utilities overrides. Element/enclosing-group `data-control-style` declarations win over those choices. Dynamic controls receive their resolved variant; shared focus/hover/press feedback respects reduced motion and Animation Off, and Close retains its centred transform. Glass cards is a separate flag. Legacy storage and published/imported presets migrate to the new fields, preserving explicit variants and group overrides. See ADR-012 and DESIGN_SYSTEM.md.
Evidence: build, thirteen focused unit checks and five Playwright tests pass. Browser coverage includes both themes, desktop/mobile widths, all five override groups, reload persistence, live suggestions, local declarations, ghost feedback, reduced motion and independent cards. `npm run check` stops at the existing `tests/about-page.mjs:34` assertion: “Every About component, including the Home ones, is addressable by the About settings in page order.” The previous press-feedback source assertion is updated for the shared control system and passes.

## 2026-10-29 Carousel controls and navigation share the quieter header treatment (TASK-020)

Gallery arrows, section-rail arrows and optional hero-carousel controls now use `.glass-surface`, retaining circular arrows and their existing geometry. The utility-button surface no longer overrides that shared material. Plain navigation keeps carousel controls styled like the header. Always-dark navigation now uses the same dark outline token as the header instead of its stronger local border; the glass-on treatment remains intact.
Evidence: build plus glass-style, card-rail, card-gallery, hero-carousel and dock-morph tests pass. Chromium computed-style checks pass in all eight combinations of light/dark theme, glass on/off and plain navigation on/off, including normal/always-dark nav outline comparison; no runtime errors. Existing unrelated suite failures remain recorded under TASK-019.

## 2026-10-29 Project controls reuse the navigation surface (TASK-019)

Removed the separate chrome-based media-control tokens and component fill/hover overrides. Project header buttons, media actions and full-screen Close now use the existing `.glass-surface` material alongside assistant thread/composer suggestions; the glass-on variant is preserved. Removed the obsolete composer-suggestion chrome override.
Evidence: `npm run build`, glass-style and suggestion-chip tests pass. Chromium measured matching surfaces in light/dark themes with glass on/off on portrait and landscape projects, including both suggestion placements and non-glass hover; no runtime errors. The full check stops at the pre-existing `tests/about-page.mjs:34` section-order assertion. `tests/press-feedback.mjs:27` also fails its existing source-text expectation that plain-nav CSS includes the header selector removed in the preceding work.

## 2026-10-29 Go Back shares the project media-action class

Go Back and the project media actions now use `.detail-media-action`, so their corner shape and plain/glass variants come from the same CSS class. Previous/Next stay icon controls; plain-navigation styling no longer strips the shared action surface.
Evidence: regenerated `dist/site.css` and `git diff --check` pass.

## 2026-10-29 Project detail Back uses a rounded-rectangle radius

Go Back now uses the 12px spacing token for its corner radius instead of the 50% icon-control radius; Previous and Next remain circular.
Evidence: regenerated `dist/site.css` and `git diff --check` pass.

## 2026-10-29 Project detail controls now separate from the page surface

The non-glass media-control fill now uses the shared chrome surface instead of blending the page colour into transparency, which made the top-left project-detail controls indistinguishable from the page at rest. Hover is mixed from the same surface; Glass buttons & cards continues to supply its glass material.
Evidence: rebuilt `dist/site.css` and `git diff --check` pass.

## 2026-10-29 Project detail navigation uses media-control surfaces

Go Back and Previous/Next now use the same outlined, softly filled surface as the floating full-screen close control, with the glass fill and edge when Glass buttons & cards is enabled. The plain-navigation reset no longer strips these project-detail controls; existing shared hover and press feedback remains in place.
Evidence: regenerated `dist/site.css` and `git diff --check` pass.

## 2026-10-29 Project detail client/year is quieter

- The `Client · Year` line under project detail titles now uses the existing eyebrow ink token, lowering its contrast without changing the title, spacing, or content order.
- Evidence: focused detail-caption test and rebuilt client stylesheet pass.

## 2026-10-29 Card hover press layer

Project cards now use a softer `.985` hover settle and `.97` press scale, keeping the stronger `.92` glass-button feedback for navigation. Hover is excluded from the active state, and both reduced-motion and animation-off modes disable the transform. Evidence: `tests/press-feedback.mjs`, rebuilt client stylesheet and CSS diff check pass; live browser verification is blocked by the existing invalid `content/catalog.json`.

## 2026-10-29 Full-screen close follows plain media controls

The floating close button used by full-screen images and prototypes now uses the non-glass media-control surface: a slightly darkened page-colour fill, one thin ink line, quiet body colour and no extra shadow. When Glass buttons & cards is on, it takes the shared glass fill and edge. Both placements use the shared hover scale and press scale without losing their center transform. Evidence: focused CSS assertions, rebuilt client stylesheet, memory check and diff check pass; the broader `tests/project-media-focus.mjs` is currently blocked by the existing catalog mismatch (`bastion` is absent from the loaded catalog).

## 2026-10-29 Full-screen close hover state is visible

Close hover and keyboard focus now override the resting plain/glass surfaces: plain mode gains a tinted fill and stronger hairline; glass mode gains the shared ghost fill and edge. Hover color and surface transitions use the shared navigation timing.
Evidence: regenerated `dist/site.css` and `git diff --check` pass.

## 2026-10-28 Card press is centered

- Project cards now use a centered transform origin for the shared press scale, keeping the card visually centered while it contracts.
- Evidence: focused press-feedback test, build regeneration, and live Playwright measurement confirmed `transform-origin: center` and the shared `0.92` scale.

## 2026-10-28 Shared press feedback for navigation and cards

- Installed and applied the `emil-design-eng` interaction guidance. Dock navigation, plain text navigation, detail navigation and project cards now share the existing composer press scale, easing and timing tokens, with motion-off and reduced-motion guards.
- Evidence: `press-feedback.mjs`, plain-navigation, card-details, build, and live Playwright press probes passed in both plain-nav on/off states.

## 2026-10-28 Detail caption-to-image rhythm matches Home

- The project-detail caption now leaves the same Home hero/carousel rhythm before the image, using the shared `space-page-rhythm-md` token; the half-width description layout remains unchanged.
- Evidence: focused detail-caption test, Playwright measured Home and detail at the same 96px gap, and build pass.

## 2026-10-28 Detail caption uses the first content column

- The project-detail title, company/year, intro and summary now share the same 50% first-column width as the Context description; the media remains full width.
- Evidence: focused detail-caption test and Playwright measured the desktop caption at 880px of the 1760px content rail.

## 2026-10-28 Stacked detail description matches page rhythm

- In the title-above-image detail layout, the description now starts after the homepage `card-gap` and occupies the shared 50% intro column.
- Evidence: focused content-renderer test and build pass.

## 2026-10-28 Detail title gap matches card rhythm

- Increased the project-detail title-to-Company · Year gap to the shared `space-4` rhythm, matching the card’s approximately 20px spacing.
- Evidence: focused detail-caption test and build pass.

## 2026-10-28 Project caption places intro and summary above image

- Project details now show the title/category and Company · Year, then the authored intro and summary above the image; the duplicate title and summary below the image are hidden so content begins at Context.
- Evidence: focused detail-caption, summary-stream and content-renderer tests plus build pass.

## 2026-10-28 Project details use intro over title

- Project details now use each portfolio item’s authored `intro` as the heading and place its `summary` directly underneath; the existing card title remains a card-only field.
- Evidence: focused summary-stream and content-renderer tests plus build pass.

## 2026-10-28 Detail caption follows card rhythm

- Project detail captions now keep the title and Company · Year line together like the card, then apply the normal heading-to-content spacing before the results line.
- Evidence: focused detail-caption test and build pass.

## 2026-10-28 Writing constrained to half width

- Home Writing/Thoughts now uses the same six-column half-width track as Experience and About instead of spanning two of three columns.
- Evidence: focused article/home-writing assertion and build pass.

## 2026-10-28 Brand hover targets name text

- Corrected the header hover state so `Prem Luczak` turns white on hover and keyboard focus; the portrait avatar remains unchanged.
- Evidence: focused header assertion and build pass.

## 2026-10-28 How I work heading rhythm tightened

- Removed the duplicate heading-bottom and principles-top spacing so How I work uses one standard `space-6` gap before its content; non-empty intro copy keeps the same row rhythm.
- Evidence: focused Home sections test and build pass.

## 2026-10-28 Logo hover matches navigation

- The header portrait logo now transitions to the same white ink tone on hover and keyboard focus as the navigation items.
- Evidence: build completed; the focused logo assertion passes. The broader header-spacing test still stops later at its unrelated editorial-heading fixture assertion.

## 2026-10-28 Experience is independent of About

- Experience and Side Projects & R&D render as independent Home sections after How I work, each with the shared main section `h2` treatment; About contains only its introduction and timeline.
- Evidence: focused section, width, Home About and build checks updated for the independent markup. The broader header-spacing test still has its unrelated Contact-title fixture failure.

## 2026-10-28 Experience hover and half-width alignment restored

- Experience rows use the same text-list hover and return-morph selectors as the other project-linked lists. About, How I work, Experience and Side Projects now use the first-column-aware half-width track.
- Evidence: focused hover, Home About, section, width and markup-order checks pass after rebuilding.

## 2026-10-28 Home and detail heading rhythm aligned

- How I work no longer reserves space for empty intro paragraphs and uses the standard title-to-content gap. Product detail captions now use the same gap between the semantic title and the `Gala · 2025` lead.
- Evidence: focused Home sections and detail-caption checks pass after rebuilding.

## 2026-10-28 About heading uses its authored introduction block

- The Home About heading now renders `about-introduction.title` (“From vision and strategy to shipping and improving.”), alongside its authored paragraphs; the separate `home-about.title` remains document metadata and is no longer a second visible heading source.
- Evidence: focused Home About test, build, memory check and diff check pass. The broader header-spacing test still stops at its pre-existing Contact title fixture assertion.

## 2026-10-28 No repeated company or headline below the caption

- On project pages with a picture the client line no longer appears in the column under the picture, and the headline sentence (`pageTitle`, e.g. "Redesigned a fragmented IoT platform around one scalable interaction model") moved into the caption as its last line, at the side or above depending on the mode. The `h1` remains in the page, visually hidden, so the page keeps its heading. The column now holds the intro paragraph and the facts.
- Evidence: headless browser on Bastion at 1500px and 390px, both modes: caption lines end with the headline sentence, the client line is display none, the h1 is 1x1 and clipped, the column starts with the intro paragraph; no overflow.

## 2026-10-28 Beside-image pages: caption at the picture's bottom left, the rest as a column below

- With Details title beside image on, the left column now holds only the caption (company/category/title, Company · Year and the results line) bottom-aligned with the picture, which sits on the right with the buttons and QR under it; the client line, title, summary and facts are a centred 600px reading column below, as when it is off. With Company · Year as the description the caption also keeps the results line under it (`detail-caption-results`).
- Evidence: headless browser on Bastion at 1500px with category and company-year on: caption lines AI wallet, Bastion · 2025, R&D • Design • Build; caption bottom 704 equals picture bottom 704; picture at x 628; column at x 450; off: caption on top, picture across, same column; 390px stacks; no overflow. tests/detail-caption.mjs extended.

## 2026-10-28 Details title beside image on: text left, picture right again

- The previous change stacked project pages in both modes, so the switch only moved a column. On now restores the side-by-side arrangement at 751px and wider: caption, client line, title, summary and facts in the left column, the picture on the right starting level with the caption, with the buttons and QR under it. Off keeps the stack with the centred reading column; phones always stack.
- Evidence: headless browser on Bastion at 1500px: on: caption at (60, 194) 508px wide, picture at (628, 194) 812px wide; off: caption 1380px wide, picture below, column centred at x 450; 390px stacks; 820px is two columns; no horizontal overflow.

## 2026-10-28 Project pages: one stack, caption follows the card settings, centred column

- With Details title beside image off, project pages no longer put all the text beside the picture. Both modes now use the stacked layout: a caption on top, the picture across the page, then the client line, title, summary and facts in a 600px reading column that is centred like a blog post when the switch is off and left-aligned when it is on. The caption follows the Cards settings (company above or leading the title, title or category, results or Company · Year). The facts column also gets the 600px reading width in the on mode (it ran full width before: a nested-selector mistake in the earlier rule). The two-column rules I added earlier today were removed.
- Evidence: headless browser on Bastion at 1500x960: off: caption 196, picture 279, column at x 450 (centred in the 1380px page), on: x 60; caption lines for company above + category + company-year: Bastion / AI wallet / Bastion · 2025; inline: Bastion. AI wallet; hidden description and company leave only the title. New test tests/detail-caption.mjs; tests/content-renderers.mjs updated.

## 2026-10-28 Dark theme page #121212 and cards #151515

- Dark theme `--page` is #121212 (rgb 18, 18, 18) and `--card-surface` is #151515 (rgb 21, 21, 21), ending its gradient at #101010; the neutral cards (Hide card colour) use the same. The edge fades on all four sides are built from `--page`, so they now fade to exactly #121212. Light theme unchanged.
- Evidence: headless browser: page and body 18,18,18, card 21,21,21, card end 16,16,16, edge-shade stops 0.0706 (=18/255).

## 2026-10-28 Card colour comes from the card's picture; Hide card colour leaves the page alone

- Hide card colour no longer sets the page background (`--page`, `--page-rgb`); it only neutralises the card surfaces. With colour on, each card and detail page now takes its two hues from its own picture through the ambient sampler (new `card-media-color.js`) instead of its authored project colours, which return when Hide card colour is on or the media cannot be read. This changes the default look: Gala's cards go from purple (317°) to orange (64°), Bastion to amber (53°), Tracr and Vodafone to greens.
- Evidence: headless browser on Lab and Home: loaded cards carry sampled hues with `data-media-color=on`; Hide card colour restores the project tokens and the page background value is identical in both states; no console errors. New test tests/card-media-color.mjs.

## 2026-10-28 Plain cards and plain images are separate; the card glow is really removed

- Plain cards now owns the card's lighting only; a new Plain images switch (Settings → Images, off by default, saved and exported) removes the picture's edge glow. The card's inner lighting was not being removed because an earlier change of mine made the glass style's edge rule more specific than the plain-cards override; the override is stronger again.
- Evidence: headless browser with the owner's settings and glass style on: with plain cards on the skin's glow shadow is none and the reflection hidden on Lab cards, home cards and the About page card; the four switch combinations hide the reflection and the image edge independently.

## 2026-10-28 Page card background switch

- New Cards setting under Card background: Page card background (on by default, saved and exported) removes the card shell on project details, About, Contact and article pages. Card background now governs only listing cards (grid, carousel, Lab); before, it also removed the page shells, so a saved Card background off no longer hides them.
- Evidence: headless browser on About and Lab: page off removes the skin and its glass edge; listing off alone leaves the About card as it was; page off leaves Lab cards alone; no console errors. New test tests/page-card-background.mjs; tests/card-background-hidden.mjs updated.

## 2026-10-28 Carousel pictures follow the Images settings

- Removed the carousel rule that forced its pictures to the card radius (with `!important`). The carousel card and frame take Card rounding; the pictures take Image corner rounding and the Thin border on card images switch, exactly as grid pictures do.
- Evidence: headless browser with the owner's settings, scroll and circular: card radius 118.5px at card rounding 128 and 62.8px at 64; picture radius 6px then 20px as Image corner rounding changes 6 to 20; the outline is on the picture, none on the frame.

## 2026-10-28 Image border switch lives in Settings → Images

- The Thin border on card images switch moved from Cards to the Images group, under Full-bleed card images.

## 2026-10-28 Carousel uses the grid's rounding; image border sits on the picture

- The carousel's card, frame and picture radius is now the card's own fitted Card rounding, the same value the grid cards get (it used to be that value times 0.3125, so the slider barely moved it). The image border is an outline on the `img`/`video` itself instead of its padded `.visual` frame, so image top, side and bottom padding no longer change where it sits.
- Evidence: headless browser with the owner's settings: carousel 656x474 card radius 118.5px at setting 128 and 62.8px at 64, in scroll and circular; outline on the media, none on the frame; on a Lab card with 28px top and 64px bottom image padding the 194x157 frame is outline-free and the 194x121 image carries it.

## 2026-10-28 Card rounding is relative to the card size

- Card rounding is now the radius of a large card: each image card fits its own radius tokens to its size (`fittedCardRadius`, set on the card by `ImageFrame.fitCardRadius`). Cards with a shorter side of 480px or more keep the setting, smaller ones get it scaled by (side / 480) ^ 1.5, and none exceeds a quarter of its shorter side. A first version only capped at a quarter of the side, which still left small cards too round at the slider's maximum. The carousel's radius derives from the same fitted value.
- Evidence: headless browser with the owner's settings: Lab cards 317x198 at setting 128 measure 33.9px (before 128px), at setting 40 10.6px; the home carousel's 656x474 cards at 64 measure 19.6px; unit assertions in tests/image-border.mjs.

## 2026-10-28 Contextual section actions only with the contextual composer

- "About me", the testimonial and footer contact actions and the carousel's View project and arrows appeared in the header area while scrolling even in menu-item mode. They now belong to the contextual composer (Contextual composer on); menu-item mode keeps only the project-page controls.
- Evidence: headless browser scrolling Home: composer off, menu top or bottom: no contextual actions; composer on: View project, Previous card, Next card, About me (and LinkedIn, Copy email with the menu at the bottom). tests/composer-context.mjs asserts the gate.

## 2026-10-28 Plain cards only remove the glow; image border switch; carousel rounding, size and gap

- Plain cards no longer removes the card: it removes the inner glow (skin edge lighting, reflections, image edge glow, hover effect layers, shadows) and leaves the card's background and edge to Card background. The hairline I added to plain cards is gone; a separate Cards switch, Thin border on card images (off by default), draws it on the image frame.
- The carousel's card and picture corners follow Card rounding in the scroll presentation as well (64px gives the usual 20px). Card size and Gap between cards moved out of the circular-only group; Gap now spaces the scroll carousel's cards too (it was fixed at 28.8px there; the saved 96px from the owner's settings will now apply to it). I read "circular mode should also have size and gap" as asking for them in the scroll mode, since the circular group already had them.
- Evidence: headless browser with the owner's settings: carousel radius 12.5px at card rounding 40 in scroll and circular (20px at 64); with plain cards on the skin's shadow is none and reflections are hidden while the skin stays; image border toggles none to 1px solid; in scroll mode the gap slider changes the card spacing from 96px to 24px. New test tests/image-border.mjs.

## 2026-10-28 Project years and a company-and-year card description

- Every project has a `year` (Bastion 2025, Merlin 2026, PlayStation 2018, Vodafone IoT 2020, Gala Film 2025, Gala DeFi 2025, Tracr 2024, Rios 2026, Porter 2026) in both catalogs, validated by the model. New Cards setting under Show project description: Description is the company and year (off by default, saved and exported, hidden while the description is off) turns each card's description into `client · year`.
- Evidence: headless browser on the Lab grid: off shows the usual lines; on shows Gala · 2025, Bastion · 2025, Merlin · 2026, Tracr · 2024, Vodafone · 2020, PlayStation · 2018, Porter · 2026, Rios · 2026; the switch hides when the description is off; persists after a reload. New test tests/card-company-year.mjs.
- Incident: a script of mine emptied `content/catalog.json` when it failed halfway (the file was opened for writing before the new text was computed). I restored it from the last commit plus the owner's one uncommitted line (the shortened "clear structure" text) and checked the rebuilt content against the build made before the wipe: the only difference was the expected Independent rename.

## 2026-10-28 Plain-card hairline moved to the card image

- The hairline now outlines the image frame, not the card box, following the image's own rounding. Verified on the home carousel and the Lab grid with the owner's settings (1px at 8%, the image fills its frame, no outline on the card).

## 2026-10-28 Escape closes the reel after clicking in the video

- Escape already closed full screen, prototype and reel views, except after a click inside the YouTube player: the player kept keyboard focus and swallowed the key. After a click in a YouTube reel, focus now returns to Close, so Escape works again; the player is still driven with the mouse. Interactive prototypes (Merlin, Bastion, Tracr) keep their keyboard, so Escape cannot be caught while one has focus.
- Evidence: headless browser on #galachain: Escape closes the image full screen and the reel with the menu at the top or bottom, and also after clicking in the reel (before: it stayed open).

## 2026-10-28 "Carter London" is now "Independent"; plain cards keep a hairline edge

- The 2006–2009 experience entry is titled Independent in both catalogs (the committed change is that one line; run `npm run build` to refresh the built content). The retrieval test searches for it.
- Plain cards (Settings → Cards) keep a 1px edge at 8% of the text colour on the card image (`.project-card>.visual`), an inset outline that paints over the picture and never changes the layout. (A first version outlined the whole card; the owner meant the image.) The card pseudo-elements are switched off by the skin rules, which is why it is an outline.
- Evidence: headless browser with plain cards on, on the Lab grid and the home carousel with the owner's settings: outline 1px solid at 8%, offset -1px, card boxes unchanged.

## 2026-10-28 Close is always at the bottom centre

- Close now sits at the bottom centre whichever way the menu is placed: with the menu at the bottom it grows in the dock, with the menu on top it appears in place at the same spot (the floating circle, offset like the dock's `--dock-bottom`) while the right-aligned menu fades. Measured at 1792x960: Close centre at x 896, y 912 in both cases; the window is unchanged (y 136–824).

## 2026-10-28 Close appears in place; no tooltip pop; header controls stagger out; bigger prototype button

- Replaces the sliding menu from the entry below: the Close control no longer travels. With the menu at the bottom it grows in the dock's own centre as before. With the menu on top it is a separate glass circle that fades in in place while the right-aligned menu fades out (at the top centre in this first version, moved to the bottom centre in the entry above) (`--media-close-size`, `is-floating`). It is marked pointer-only for tooltips, so keyboard focus on open no longer pops "Exit full screen [Esc]" at the old position.
- Go Back, Previous and Next fade and shift out one after another (same stagger tokens as the header swap) while a prototype or reel is open and return in order on close (`media-focus-open` on the root). The prototype and reel buttons use the body font size.
- Evidence: headless browser at 1792x960 on #galachain: top menu: Close centred at x 896 from the start, menu opacity 0, header buttons 0, tooltip hidden; bottom menu: dock centre unchanged; after Escape the menu and header controls are back and the floating Close is gone; no console errors.

## 2026-10-28 Remove hover trail setting for cards

- Settings → Cards → Remove hover trail (off by default, saved and exported) makes card hover instant in both directions: the trail was the 1000ms `--surface-hover-out-duration` fade on the card effect layers (240ms in) plus the 180–220ms title and summary colour fades. The dock's separate 32ms hover latch is unchanged.
- Evidence: headless browser on the Lab grid: 60ms after leaving a card the effect layer was at opacity 0.96 (glow) and 0.86 (liquid morph) with the setting off, and 0 with it on; the title colour dropped at once; the setting persists after a reload.

## 2026-10-28 Prototype and reel windows are smaller; Close sits centred where the menu is

- The focused image, prototype and YouTube window is at most 1200px wide (was 1440px) and leaves a 136px band above and below (was 48px), so the Close control no longer sits on top of it. With the menu at the bottom, Close is centred at the bottom; with the menu on top, the Close control sits centred at the top (see the next entry; the first version slid the menu to the centre and was replaced).
- Evidence: headless browser at 1792x960 on #galachain with the reel open: window 1100x688 at y 136–824; Close centred at x 896, y 90 (top menu) or y 912 (bottom menu); the menu is back at the right edge after Escape.

## 2026-10-28 Project details: prototype buttons under the image, smaller QR with a hairline radius

- With a QR code the prototype buttons used to sit below it, far from the image. The QR now follows the buttons (CSS order), so they sit directly under the image as on pages without a QR. The QR is 96px at most (was 128px) and its corner radius is the new `--radius-qr` token, 4px (was the 24px visual radius, which cut the corner squares).
- Evidence: headless browser on #bastion in both detail layouts: image bottom 809, buttons row 833, QR 857–974, 96px wide, 4px radius.

## 2026-10-28 Header title links home; avatar has a thin border

- The name and role are now a link to Home like the avatar. The avatar has a 1px border at 8% of the text colour (the carousel buttons' border), a plain edge with no inner lighting, so it stays when plain cards are on. `--card-rim` was too faint (2%) to read.
- Evidence: headless browser with plain cards on: border 1px solid, title is `<a href="#work">`, clicking it from About goes to #work, no console errors.

## 2026-10-28 Tighter name and role lines in the header

- The stacked name and role now use the heading line height (`--line-height-heading`, 1.15) instead of the body one (1.6): the lines are 15px apart instead of 21px and stay centred on the avatar.

## 2026-10-28 Header brand: hide the avatar, name and description on one line

- Two new switches under Developer settings → Navigation → Header, both off by default, saved and exported: Hide the avatar (the name and description move to the edge) and Name and description on one line. Evidence: headless browser (avatar gone, text starts at the content edge, name and role share one row 96px apart, persisted after reload, no console errors).

## 2026-10-28 Carousel card frames match the image, closing the extra gap under the hero

- On desktop the home carousel's card frame had its own height (up to 500px) while the 16:10 picture inside was shorter and bottom-aligned, leaving an invisible ~59px strip above every image. That strip was the extra space the owner saw between the hero text and the carousel (earlier measurements used the card box, not the image). The frame height is now derived from the card width and the 1.6 image ratio at every screen size, as phones already did.
- Evidence: headless browser with the owner's settings at 1676px and 1258px: hero text to visible image 99px, last caption to the next heading 98px, arrows centred in the gap; all nine carousel images fill their frames exactly.

## 2026-10-28 Project details with text beside the image: image starts at the top

- In the default project detail layout (title beside image off) the image column sat level with the description, 179px below the client line. The page is now a two-column grid at 751px and wider: client, title and summary in the left column, the image column spanning from the first row, so the image top is level with the client line (196px both). The description follows the summary in the left column. Mobile and the stacked "title beside image" layout are unchanged.
- Evidence: headless browser at 1792px (client 196, image 196, title 224 as before), 700px (still one block) and with the stacked layout on.

## 2026-10-28 Navigation has its own width setting

- Settings → Navigation → Width: Same as the page (default, today's behaviour), Extra small 960px, Small 1200px, Medium 1440px, Large 1760px. It drives the header row and the top menu through `--nav-shell-width` and `--nav-gutter`; the page content keeps its own widths. Saved as `prem-nav-content-width` and exported.
- Evidence: headless browser at 1700px with the menu on top: Same as the page puts the menu 64px from the edge, Extra small 370px, Medium 130px, persisted after reload, no console errors; header box 1088px wide for Extra small.

## 2026-10-28 Carousel arrows float in the gap instead of pushing the cards

- The home carousel reserved a 59px row above its first card for the arrows. That row is gone (`--gallery-controls-row: 0px`); the arrows are absolutely placed, centred vertically in the one-rhythm-step gap between the hero text and the cards, at the right edge as before. The carousel's top margin is now exactly `--space-page-rhythm-md`.
- Evidence: headless browser at 1377px with the owner's settings: hero text to first card 99px, arrows 303–343px centred in that gap (272–371px), last caption to About heading 98px.

## 2026-10-28 One rhythm from the header to the hero, the cards and the next section

- Measured text to text with the owner's settings at 1377px: header nav to hero heading 101px, hero text to first card 96px, last caption to the About heading 98px, About text to How I work 101px (were 72, 62, 118 and 101). `--hero-gap` is now `--space-page-rhythm-md` less `--space-2`, which also moves the content start of every desktop page (About, Lab, details, chat) down by 29px so they still align with the Home hero; the carousel gets a top margin of one rhythm step less its first-card slack when it follows the hero, and its pull-up under the caption is `--space-8`.
- Mobile keeps its own `--hero-gap` (`--space-6`).

## 2026-10-28 Hero heading to text gap matches the About intro

- The Home hero heading sat 28.8px above its text; it now sits 19.2px (`--space-4`), the same as "Most useful where…" and its paragraph, including the combined hero content mode. Measured 19px for both in a headless browser.

## 2026-10-28 Home hero heading uses the strongest text colour

- The hero heading's greeting span was `--body-ink` under an `--ink` heading; it is now `--ink` like the rest of the heading.

## 2026-10-28 Heading to first item matches the gap between items

- Home list headings (Experience, Side Projects & R&D) and section headings (Thoughts) now sit 28.8px (`--space-6`) above their first item, the same as the gap between items (was 19.2px). Measured 29px for both in a headless browser with the owner's settings.

## 2026-10-28 One page rhythm on Home; "Writing and opinions" is now "Thoughts"

- Every Home section sits one medium step (96px) below the previous one: `.home-content-section` and `.home-about` margins are `--space-page-rhythm-md` (were 192px), and the carousel's pull-up is now just the 19.2px stage slack under its caption (it used to cancel a 192px margin, which is why changing only the About margin earlier collapsed the gap). Section headings sit one tight step (19.2px) above their content, as in the About lists (was 48px). The writing section and its Developer settings switch are titled Thoughts in both catalogs.
- Evidence: headless browser with the owner's settings: caption to About heading 97px, About to Thoughts 96px, tests articles, card-gallery and header-spacing updated and passing.

## 2026-10-28 Tighter card caption and About intro spacing

- New token `--space-card-copy` (19.2px, `--space-4`) for the gap between a card's media and its caption on the home grid, carousel and hero carousel (was the shared `--space-text-media`, 38.4px, which still spaces detail pages). The About block's heading-to-text gap is 19.2px (was 28.8px). Its top margin stays at `--space-page-rhythm-lg` (192px); a first change to 96px was reverted at the owner's request.
- Evidence: headless browser with the owner's settings: caption margin 19.2px, About margin 96px, heading to text 19px.

## 2026-10-28 Carousel chevrons, footer text mode without tooltips

- Carousel arrows (card rail and spatial gallery) use the header's Previous/Next chevrons instead of ← →. Footer contact items shown as text lose their tooltips (restored in button mode). The "Copied to clipboard" notice now sits above the item, like a normal tooltip, and drops below only when there is no room (`showNoticeNear`).
- Evidence: headless browser (svg 16px stroked chevrons in a visible carousel, tooltips null in text mode and restored, notice 9px above the email).

## 2026-10-28 Highlights never link inline

- Rios and Bastion in the hero text were inline links; now every highlight (Rios, Porter, Bastion and the phrases) only opens its popover, where the link lives. Removed the id list and `.context-marker-link`.
- Evidence: tests/contextual-popovers.mjs updated and passing.

## 2026-10-28 Highlight popover sits closer to its text

- The gap between a highlighted phrase and its popover is 4px (was 12px, plus the line box), so the pointer no longer crosses a neighbouring highlight on the way to the popover's link. `CONTEXTUAL_POPOVER_GAP` in `contextual-popovers.js`.
- Evidence: headless browser, panel edge 4px from the trigger for the four visible highlights; tests/contextual-popovers.mjs.

## 2026-10-28 Footer copy confirmation sits under the button

- The footer Email button confirms "Copied to clipboard" in a tooltip-styled notice directly beneath it (`anchored-notice.js`, 1.8s, hides on scroll or resize). Other copy actions keep the site toast.
- Evidence: headless browser (notice 10px under the button, centred, gone after 2s, site toast empty, no errors); tests/contact-actions.mjs.

## 2026-10-28 Footer email copies to the clipboard

- Removed the "Let's talk" footer item. The footer Email item is now a button that copies the address and shows the "Copied to clipboard" toast; the address is not in the HTML, only base64-encoded in `contact-actions.js` and decoded on click. The address is now prem.luczak@gmail.com (it was premluczak@gmail.com).
- Evidence: headless browser clipboard read, toast text, button and text modes; tests/contact-actions.mjs updated.

## 2026-10-28 Footer group in Developer settings

- New Footer group collects Show footer (moved from Content), Show invitation line, Show contact items and Contact items as text. The title "Building something complex?" is one line. Text mode hides the circles and icons and shows LinkedIn, Email and Let's talk as underlined body-size labels.
- Evidence: headless browser at 1440 and 390 wide (title one line, switches work, persist after reload, no console errors); tests/footer-switch.mjs extended.

## 2026-10-28 Assistant menu item is a checkbox, always named Assistant
The Chat item's label dropdown (Assistant / Call Assistant / Ask Assistant) is gone. The item is now a "Show Assistant" checkbox with the other menu items and always reads "Assistant". It appears at the end of the menu when its switch is on and the mascot is not standing in as the assistant. Evidence: headless browser: ticking and unticking the switch adds and removes the item, the dock re-measures, the choice persists; tests/assistant-floating.mjs updated.

## 2026-10-28 Work and About switches; highlight keeps the text colour
Work and About now have Show switches like Lab and Contact (all four on by default). The popover highlight in the hero text ("products for technical users and creators", "Rios", "Porter", "Bastion") no longer takes the stronger ink colour: a rule coloured every span in the hero text, and the highlight now inherits the paragraph colour, leaving only its background. Evidence: computed colours in the headless browser (highlight 0.97 before, 0.80 like the paragraph after); each nav switch checked in the browser; tests/assistant-floating.mjs extended.

## 2026-10-28 Index button as its own switch
The index (site menu) button in the dock has its own "Show index button" switch under Menu items, no longer tied to the mascot. Until the visitor chooses, it keeps the old behaviour (hidden while the mascot is the assistant), so nothing moves by surprise. Evidence: headless browser: default follows the mascot rule; ticking it shows the button beside a mascot assistant, unticking hides it with the chat item; choice persists; tests/assistant-floating.mjs updated.

## 2026-10-28 Normal gap under the About intro heading
The gap between "Most useful where the problem is messy…" and its text was one large rhythm step (48px); it now uses the same title-to-text gap as every page (28.8px). Evidence: measured in the headless browser on Home and About.

## 2026-10-28 Menu item toggles, Chat menu item, mascot switch
Navigation settings gained "Show Lab" and "Show Contact" (Work and About always show), a "Chat item" label (Assistant, Call Assistant or Ask Assistant) and "Show mascot". Chat is the mascot when "Chat is the mascot" is on and the mascot is shown; otherwise it is a text item at the end of the menu after Contact, which replaces the Assistant pill that sat beside the dock. Evidence: headless browser: each toggle changed the dock's links and width, the chat item opened the chat page and showed as active, hiding the mascot brought the item back and hid the character, choices persisted across a reload; tests/assistant-floating.mjs extended.

## 2026-10-28 One heading-style switch; Contact title switch
A single Design system switch ("Editorial headings", off) now decides how every title and section heading reads: body size by default (titles, the About intro, How I work / Experience / Side projects labels, blog headings, footer and section headings) or editorial (large titles, small-caps labels). All headings read shared tokens, so a new heading follows the switch with no setting of its own. The article-only "title body size" switch was removed. Contact gained a "show title" switch (off): the title hides and its text starts where it was. Evidence: computed font sizes of every heading in both modes in the headless browser; tests/header-spacing.mjs and tests/articles.mjs updated.

## 2026-10-28 Experience and Side projects as two switches
"Experience & side projects" was one switch; it is now "Experience" and "Side projects & R&D" in both Content Home and Content About (new section id `side-projects`, on by default on Home and off on About like the other Home components). Someone who had hidden the old combined section keeps both hidden until they choose otherwise. The width setting still applies to the pair. Evidence: tests/content-widths.mjs (defaults, migration, hiding one leaves the other, width); headless browser checked each switch on Home.

## 2026-10-28 Hover thumbnail left behind on the project page
Clicking an Experience or Side Projects row on Home leaves a card-shaped stand-in for the hover thumbnail (`.preview-morph-proxy`) on the page. The simple page transition cleared its reference without removing the element, so the thumbnail stayed on the project page for good. It now removes it. Evidence: headless browser reproduced it (the proxy still at full opacity 4.5s after the route settled) and confirmed it gone after the fix; tests/simple-transitions.mjs asserts it.

## 2026-10-28 Header Go Back and arrows plain like the carousel arrows
With Plain navigation on, Go Back and Previous/Next in the header now behave like the carousel arrows: muted text at rest, full ink on hover and no glass background (they showed the glass hover before because they were not in the Plain navigation rules). With it off they keep the glass hover. Evidence: computed colours and backgrounds on hover in the headless browser, both modes.

## 2026-10-27 Chat welcome follows the page pattern
The chat welcome text is now just "I’m Prem’s custom-built assistant."; the title is in full ink; title and text are a half-width block (bounded by the chat column); in the composer-dock chat the welcome starts at the content start (165px) instead of being centred vertically. The menu-dock chat keeps the mascot stage. Evidence: headless browser in both chat modes: title top, widths and colour measured; tests/assistant-floating.mjs extended.

## 2026-10-27 Body-size headings in the About block and the blog
The Home and About intro heading ("Most useful where…") is body size and its text a half-width block; "How I work", "Experience" and "Side Projects & R&D" are body text in full ink instead of eyebrows ("HOW I WORK" is now "How I work" in both catalogs). In blog posts the series line is the first line of the text at paragraph size, and the section headings are reading-size text in full ink. Evidence: computed styles in the headless browser: all 13.12px, labels lightness 0.97, intro heading 662px and text 648px wide on a 1325px rail; article series and headings measured. tests/articles.mjs and tests/header-spacing.mjs extended.

## 2026-10-27 Carousel arrows above right, tighter gap
The home carousel arrows moved from under the carousel (centred) to above it, right-aligned to the content edge, and the empty space below the captions was removed; the section after the carousel now sits one medium rhythm step below instead of a large one. Evidence: headless browser at 1440px: arrows at the content right edge above the cards; carousel bottom to the next section down from 192px plus 45px blank to 96px plus 19px. tests/card-gallery.mjs extended.

## 2026-10-27 Half-width intro block, menu right-aligned
Titles and text now share one block width on every page: half the content width (was about a third on Home, 40-45% elsewhere): `--page-intro-width`. With the nav on top the menu dock is right-aligned to the content edge and is the rightmost container; the character hangs off its left side and the Assistant button sits left of it. Evidence: headless browser with the owner's settings: title and text widths 662/648 (Home), 600/600 (About, Contact), 662/662 (Lab) against half the rail; dock right edge on the header content edge at several widths. tests/agent-world.mjs updated.

## 2026-10-27 Title strength, blog header
Card titles and the project page caption title are now the strongest text (card title rest strength 100%, caption in full ink); the results line stays quieter. Blog articles: the title is at the page content start, top left, then the date without the author, then the series line; the text stays centred in its column. New setting "Article title: body text size" (off). Evidence: computed colours and positions in the headless browser; tests/articles.mjs extended.

## 2026-10-27 Quieter menu links
Idle menu links and the current page both dropped a step in tone (new tokens `--nav-link-ink`, `--nav-link-active-ink`), in the glass menu and Plain navigation; hover is unchanged. Evidence: computed lightness in the browser, dark theme: idle 0.58, current 0.80, hover and hover-on-current 0.94, in both menu styles. tests/header-spacing.mjs extended.

## 2026-10-27 Quieter role line
"Product designer & builder" under the name now uses the eyebrow tone instead of the muted text tone, so it sits one step quieter than "Prem Luczak". Evidence: computed colours compared in the browser (dark theme).

## 2026-10-27 Details title beside image: caption, wide image, text below
With the setting on, a project page now shows a short caption (client. short category, then the results line) above the image across the whole page, with the client, long title, summary and facts in a reading-width column below. It used to put the text in a left column beside the image. Evidence: headless browser on Merlin and Bastion (portrait) with the setting on and off; live switching checked.

## 2026-10-27 About heading switch
Content About gained a "Heading" switch (on): off hides only "Hello, I'm Prem"; the intro text and portrait stay and the text moves up to where the heading was. It is one of About's own sections (`title`), so it sits with Intro and portrait, Traits and Unusual things. Evidence: tests/about-page.mjs; headless browser: text top equals the heading top when hidden.

## 2026-10-27 One title-then-text position, no Contact eyebrow
The Lab switch is now "show title": off hides only the title and its text stays, starting where the title did. Contact lost its "Let's connect" eyebrow and got About's title-then-text rhythm. Evidence: headless browser with the owner's settings: Work, About, Lab and Contact all have the title at 165px, text 29px below it at 13.12px in the same colour (Contact's text sits lower only because its title is two lines). tests/lab-page.mjs extended.

## 2026-10-27 Lab show-heading switch
New Lab setting "show heading" (on; saved and exported): off hides "Experiments" and its line, and the grid starts at the shared content start. Evidence: headless browser: grid top equals the heading top when it is hidden; no heading in the layout.

## 2026-10-27 Lab grid full width
New Lab setting "grid full width" (off by default, saved and exported): the grid spans the app canvas less the gutters, capped by the app maximum (1920px), instead of the content rail. Evidence: headless browser at 1440, 1920 and 2560px: grid width with the option off (rail) and on (viewport less gutters, never above 1792px of 1920).

## 2026-10-27 Staggered header swap, tighter card copy
The header swap is now staggered and slides like the old dock Back and arrows: avatar, then name, slide left and fade out, then Go Back, Previous, Next slide in from the right; leaving reverses it. Previous/Next no longer snap in from display:none. Card results now follow the title at regular line spacing (the 9.6px title-to-eyebrow margin is gone on cards). Evidence: headless browser frame timing: in 27, 87, 144, 209, 268ms; out 78, 139, 205, 269, 311ms; card title-to-results gap 0 beyond line height. tests/header-spacing.mjs updated.

## 2026-10-27 Header swap on detail pages, body-size menu
With the nav on top, project and article pages fade the avatar, name and role out of the header while Go Back and Previous/Next fade in at the same spot (articles: Go Back only); the dock no longer repeats Back or the side arrows there. Menu links are now body text like the name (were 12px with label tracking); footer text and writing titles were already body text. Evidence: headless browser with the owner's settings: mid-transition opacities 0.07 (name) and 0.93 (controls), Go Back text on the avatar's 58px edge, Next and Go Back work, articles show Go Back only, bottom nav unchanged with the dock Back pill; menu 13.12px. tests/header-spacing.mjs extended.

## 2026-10-27 Extra small back to 960px
The 740px change was reverted the same day at the owner's request: `CONTENT_WIDTHS.xsmall`, `--content-width-xs`, the dropdown labels, docs and test are back to 960px. Evidence: tests/content-widths.mjs passes.

## 2026-10-27 Extra small is 740px
Extra small page width changed from 960px to 740px (`CONTENT_WIDTHS.xsmall`, `--content-width-xs`, the four dropdown labels, docs and test). Saved choices keep the name, so anyone on Extra small gets 740px. Evidence: tests/content-widths.mjs.

## 2026-10-27 Chat width dropdown
The chat page has its own width dropdown with the other page widths (Default, Extra small 960, Small 1200, Medium 1440, Large 1760), saved and exported. Default leaves the chat as it was. Evidence: headless browser measured the chat column and, in the menu-dock chat, the composer pill at each width; tests/content-widths.mjs extended.

## 2026-10-27 Nav mode and contextual placement separated
Navigation is now Composer or Classic nav, and Contextual actions (Above the dock / Within the page) applies to both, instead of "In composer" also forcing the composer. Previous/Next and Go Back stay with the nav mode. Within the page, project pages gained View prototype and Watch buttons beside Full screen, and carousels keep their own View project controls. Stored values are unchanged (`composer` = above, `inline` = within the page), so older settings files still import. Evidence: headless browser on Merlin and the home carousel for all four combinations; composer-context, assistant-floating and settings-transfer tests updated.

## 2026-10-27 Menu links in the composer's rhythm
With the owner's 13px item padding and the Lab link, the menu needed 264px in a fixed 252px dock, so Contact ran 11.5px past the edge, and the links touched the dock's left edge. The dock now sizes to its links, links sit in the composer's 6px inset at its 36px button height, and the selected and hovered links use the composer buttons' glass. Evidence: headless browser with the owner's settings: every link inside the dock with equal insets matching the composer buttons, selected pill 36px tall.

## 2026-10-27 One dock glass for menu and composer
The menu dock wore the Assistant button's lighter glass while the composer dock wore the dark dock glass. The menu override is gone, so both modes share the composer's glass. Evidence: headless browser compared the dock glass in both modes (fill, blur, outline, shadow, height).

## 2026-10-27 Chat page in menu-dock mode
With the menu in the dock, opening the chat page no longer swaps the menu for the composer: Work, Lab, About and Contact stay, and the composer sits in the page under the welcome as a glass pill that follows the conversation and sticks to the bottom (setting "Chat page: composer under the welcome", on). A mascot stage above the welcome takes the character, larger (that part lives in the uncommitted agent code). Evidence: headless browser with the owner's settings: nav items visible on #assistant, composer under the suggestions and centred, asking a question works, leaving the page returns the composer to the dock. Tests updated.

## 2026-10-27 Lab images-only gaps
With card details hidden on the Lab, the space between rows was about 83px against a 38px column gap: the image kept its 28px top and 8px bottom insets and the 38px caption margin. Those are now zero there, so the image fills the card. Evidence: headless browser with the owner's 2026-10-27 settings at 1755px: picture-to-picture gap 38px across and down; Work unchanged.

## 2026-10-27 Lab heading in About's structure
Removed the "Work in progress" eyebrow. The Lab heading is now About's structure, a title then `.info-body` text, sharing About's rules in about-page.css. Evidence: headless browser: Lab and About title and body text match in position, gap, size, weight, line height and colour.

## 2026-10-27 Lab as a content page
The Lab no longer shows the home hero and home sections around its grid. It opens with its own heading like About and Contact: "Experiments", eyebrow "Work in progress", and "Prototypes, R&D and projects that never made it to market." (`lab-page.js`), then the card grid. Evidence: headless browser: heading at the shared content start, grid directly below, no hero or sections; Work unchanged after visiting the Lab. tests/lab-page.mjs extended.

## 2026-10-27 Featured-cards switch, Lab settings, portrait fit
Work and Lab rendered differently because Work used the saved masonry grid (six featured cards two columns wide, all stacked on the left) and Lab a fixed regular grid (rows as tall as the portrait card). Added the global "Featured cards larger (masonry)" switch (on), and a Lab section in the dev settings (`lab-settings.js`: masonry, 4 columns, featured not larger, card details on) that overrides the global card settings on the Lab only; "show card details" off gives an images-only grid. The portrait image is now capped to its masonry card (it spilled 8px, 180px with details hidden). Evidence: headless browser at 1515px: Work 4,704px tall with the switch on and 1,224px with it off; Lab masonry 1,224px with Bastion one column, two rows and the others wrapped; zero overlaps and zero image spill in all four cases; Work keeps its copy after visiting a details-hidden Lab. tests/lab-settings.mjs added; lab-page and card-return-lifecycle updated.

## 2026-10-27 Article reading column
Blog articles now span the content page width with text in a centred 600px reading column (`--content-width-reading`), and a new Article images setting (Text width default, or Page width) decides whether images and video match the text or span the page. Evidence: headless browser with the About / content page width at Extra small: article 960px, paragraphs 600px centred; an injected image section was 600px, then 960px with Page width; tests/content-widths.mjs extended. Risk: no article has images yet, so Page width was checked with an injected block.

## 2026-10-27 Extra small page width
Added Extra small · 960px to the Home, About / content page and Project details width dropdowns (`CONTENT_WIDTHS.xsmall`, CSS twin `--content-width-xs`). Blog articles were 66ch wide (543px at 1440px), so they now read at the 960px width. Evidence: tests/content-widths.mjs covers the rail, the CSS twin, the article rule and the three options; headless browser measured the article and the Extra small rail.

## 2026-10-27 No Back pill on About and Contact
With the menu visible in the dock, About and Contact no longer pull a Go Back pill out of the dock and back (the dock keeps its shape); Back remains for projects and the assistant. Evidence: headless browser: dock width and Back state unchanged between Work and About. tests/lab-page.mjs asserts the rule.

## 2026-10-27 Landing ripple switched off
Only the instant click ring runs when choosing Lab; the second ring on landing is kept behind `LAB_RIPPLE.landing` (false). Evidence: tests/lab-page.mjs asserts the flag and the guarded call; headless browser showed the ring class only around the click.

## 2026-10-27 Lab ripple also answers the click
Choosing Lab now starts a short ring (to the handoff point) instantly, not awaited, so the fade out and in are not delayed; the full ring still lands once the Lab has faded in. Evidence: headless browser sampled frames: ring class on from the click, page fade unchanged, second ring after the fade-in. Risk: with the slow-motion setting the two rings could overlap; the landing ring then replaces the first.

## 2026-10-27 Lab after Work, ripple on landing
Lab now sits right after Work in the dock and after Home in the site menu. The ripple no longer fires on the click: the old page fades out, the Lab fades in, and then one ring runs across it (`createLabRipple().play()`); leaving the Lab is the ordinary fade. Evidence: headless browser measured the ring starting only after the Lab had finished fading in; dock order Work, Lab, About, Contact. Risk: `LAB_RIPPLE.handoff` is now unused.

## 2026-10-27 Lab as an in-app route
Clicking Lab ran the ripple and then loaded a whole new page (about 170 module requests plus the catalog), so the browser loader showed after the ripple. The Lab is now the route `#lab`: the home cards through `HomeLayout` with `LAB_VIEW` (regular, four columns), always entered through the simple page transition with the ripple playing over the swap; `lab.html` only redirects (ADR-011, REQ-011 dropped, command `route.lab`, site menu button). Evidence: headless browser: no document or script requests during the switch; Lab shows 9 cards on 4 columns with the Lab dock item active; Work restores the carousel; About, Contact and Lab again work in sequence; a card opens a project and Escape returns to the Lab; lab.html lands on #lab; no page errors. Tests: lab-page rewritten, six mirrored-page tests now check index.html only, card-return-lifecycle fixture given the Lab helpers. Risks: opening a project from the Lab fades instead of morphing; the first-half ripple duration (about 0.6 s) is unchanged; an old `data-page-product-display` attribute reader remains in app.js unused by any page.

## 2026-10-27 Lab back in the menu, as a card grid
Un-hid the Lab links (dock and site menu) and gave `lab.html` its own page attributes (`data-page-columns="4"`, `data-page-layout="regular"`) so it shows a four-column grid of the same project cards. Evidence: headless browser: index dock shows Lab, lab.html lays 9 cards on 4 left edges (58, 403, 748, 1093) and the saved Columns choice stays 2; Lab is active in its own dock. tests/lab-page.mjs extended. Risk: "regular" rows follow the tallest card, so the portrait Bastion card leaves a gap in the first row; the Lab hero is still the home hero.

## 2026-10-27 Assistant sidebar
New "Assistant opens as → Sidebar" option: the conversation docks to the right, the page and header are pushed aside and the composer sits at the sidebar's foot. Evidence: headless browser at 1440x900 showed the sidebar at x 1008-1440, main 0-1008, header 0-1008, composer 393px wide inside the sidebar, Escape restoring the dock; tests/assistant-floating.mjs extended. Risks: the dock-morph composer cap now reads `--composer-max-width` (was a hard-coded 520); the agent character still homes at the dock and so sits over the sidebar; mobile widths not yet designed.

## 2026-10-27 Shared content start for About and project detail
About and the project detail now start at the same height as the home hero (`--page-content-top`, one token used by all three) and the detail no longer has side padding, so its text lines up with the header logo and the hero (x 58 at 1440px). Evidence: headless browser at 1440x900: first content at y 165 on home, About and Merlin; detail text left edge 58 (was 110); tests/header-spacing.mjs updated.

## 2026-10-27 Content column start
Added "Content starts in the first column" (off by default, saved and exported, both pages). The eleven home placements that skipped the first column now read `--content-column-start`. Evidence: headless browser with every home section on: off, all content at x 509; on, all at x 58 with unchanged widths and no heading overlaps; persists across reload. tests/hero-timeline.mjs and tests/card-gallery.mjs updated for the token.

## 2026-10-27 Character as the assistant button
In menu-dock mode the index and Assistant buttons are hidden and the dock character opens the assistant (setting "Character opens the assistant", on, saved and exported, both pages). Evidence: headless browser showed launcher and index hidden, character focusable with pointer events, a click opened the floating assistant, and turning the setting off restored both buttons; tests/assistant-floating.mjs updated. Risk: uncommitted, because it depends on the owner's uncommitted agent work; the site index is still reachable by keyboard shortcut and command, not by a dock button.

## 2026-10-28 How I work content consolidated
The Home About heading is visible again. The five authored How I work principles moved from the `home-about` document into the independent `home-approach` component in both catalogs, so the section is managed once and remains above About on Home. Evidence: `npm run build`, `tests/home-about.mjs`, `tests/about-page.mjs` and `git diff --check` pass. The broader content test set still contains older catalog assertions outside this change.

## 2026-10-28 Home About order
Home now places the About section before the independent How I work section. About-page composition is unchanged. Evidence: Home/About tests and a direct Home markup order assertion pass.

## 2026-10-27 Simple scroll carousel
The home carousel gained a Scroll presentation, now the default: free native scrolling with no snap or tilt, starts on the content edge, each card carries its own caption, and clicking any card opens its detail instead of bringing it to the front. Perspective and Circular stay selectable (Presentation select). Evidence: tests/card-gallery.mjs covers it; headless browser showed scroll positions held after scrolling (437 stays 437, wheel +260 lands at 697), first card at the content edge, and a click on a side card opened its detail. Risk: a saved Circular/Perspective choice still wins, so existing browsers must pick Scroll once.

## 2026-10-27 Card title size
Card titles now use the summary line size (`--font-size-project-summary`), so title and result match at 14px / 22.4px; weights stay 500 and 300.

## 2026-10-27 Short category and card text switch
Added optional `shortCategory` to projects (owner's seven phrases in both catalogs; Porter and Gala DeFi have none and fall back to `name`) and a Cards setting "Show category instead of title" (off by default, saved and exported, on both pages). Evidence: tests/card-category.mjs passes; headless browser on the carousel showed all nine captions swap to the category, keep the inline client, persist across reload and switch back. Risk: Porter and Gala DeFi need a phrase from the owner.

## 2026-10-27 Role size and carousel lift
The role line now has the same size as the name (no size of its own). The empty-hero carousel was centred by its box, but the box has empty space above the cards while captions and arrows hang below, so the visible content sat 23px low; a bottom padding of twice `--empty-hero-lift` now centres the visible content and lifts it slightly: 22px above the middle on desktop and phone. tests/header-spacing.mjs updated.

## 2026-10-27 Header spacing, role line and empty-hero centring
The header (logo, name, top navigation) now sits lower by a shared `--header-top-offset`, which also lowers `--dock-top` and the hero's start; the name has `Product designer & builder` under it; and with no visible hero content the carousel is centred below the header instead of floating under an invisible hero. Evidence: tests/header-spacing.mjs passes; in a browser the header was 144px (was 112px), the agent orb stayed level with the nav, and the carousel card sat at the exact vertical centre of the space below the header on desktop (522px) and phone (477px). The agent orb is the owner's uncommitted feature; it followed the nav without any change to it. A first check missed the carousel's header margin (it started at y=0), fixed.

## 2026-10-27 Masonry test conflict resolved
TASK-001: tests/masonry-placement.mjs failed because Bastion is both portrait and featured, and the planner's two rules (featured on the left, portrait on the right) disagree for such a card. Chose to keep the live layout (featured wins, ADR-010) and narrowed the test's portrait rule to non-featured cards; the planner is unchanged. Evidence: the test passes. If the owner wants a featured portrait card on the right, the note in ADR-010 says what to change.

## 2026-10-27 Plain cards
Added Settings → Cards → Plain cards (default off). Measured first: with Card background off a card still showed the skin gradient, `.material-reflection` and `.image-edge` (the inner glow), so the existing switch was not enough. The new mode removes those layers, shadows, borders, blur, the hover-effect layer and the note-card panels while leaving images and layout alone. Evidence: tests/plain-cards.mjs passes; in a browser the three layers disappeared, the image stayed 323px wide, note cards and the detail card were plain, and no errors.

## 2026-10-27 Plain navigation
Added Settings → Navigation → Plain navigation (default off): the dock and the buttons lose their glass, borders, shadows and blur and read as text links, with the active page underlined; the composer is exempt. Evidence: tests/plain-nav.mjs passes; in a browser on desktop and phone the dock glass and outline were removed, links, the menu button, the launcher and the corner buttons were transparent, and the setting persisted across a reload. My dev server had loaded its stylesheet list before the new file existed, so the first check showed no effect until I restarted it (FACT-009).

## 2026-10-26 Phone carousel and spacing
On a 390px phone the home carousel card was 239px wide: the saved Carousel size (70%, the minimum) scaled the card down. At 600px and below the size is now floored at full width, margins shrink (48px to 32px) and the card gap halves (48px to 24px), and the hero and overview gaps tighten. Measured in a mobile viewport: card 239px to 358px wide, carousel 77px higher. tests/mobile-carousel.mjs added. Desktop is unchanged.

## 2026-10-26 At a glance type
Owner asked to move the At a glance columns off mono: the three titles (Recently, Experience, Writing) are now `.text-eyebrow` and the items are ordinary sentence-case body text. Assumed "just titles" meant the titles become eyebrows; items back to mono is a one-class revert. Measured in a browser.

## 2026-10-26 Note cards made subtler
Owner asked for less gap and super-subtle cards: the gap between note cards went from 24px to 12px (`--note-cards-gap`) and the fill from 4% to 1.5% of the text colour (`--note-card-fill`). Measured 14px gaps and the new fill in a browser.

## 2026-10-26 Footer switch
Added Settings → Content → Show footer (default on). The app re-showed the footer on every route change, so that line now follows the switch. Evidence: tests/footer-switch.mjs passes; in a browser the footer hid, stayed hidden through About and a project, survived a reload, and returned when switched back on.

## 2026-10-26 Freshness check made reliable
The image freshness module cache-busted its import of image-variants.js with `Date.now()` alone, so two reads in the same millisecond could return a stale module and tests/image-freshness.mjs failed intermittently (about 1 run in 3 under load). It now adds a counter; 25 of 25 runs pass. Found while running the full suite for the heading switch.

## 2026-10-26 Hero heading switch
Added a Content Home switch for the hero h1 (default on), applying to the Current layout only because Flip and Flat reuse the h1 for the active project. Evidence: tests/hero-heading-switch.mjs passes; in a browser the heading hid in Current and stayed in Flat and Flip, and the choice persisted across a reload. A first attempt failed in Flat because an `!important` hidden rule beat the override, fixed by exempting the heading in that rule.

## 2026-10-26 Available badge switch
Added a Content Home switch for the hero's Available badge, on by default so the live site is unchanged. Evidence: tests/badge.mjs extended and passing; in a browser it showed by default, hid when switched off and stayed hidden after a reload.

## 2026-10-26 Note cards under featured projects
Each project now has `homeCards` and `detailCards` (one shared card structure: media, optional title and description), validated and projected with resolved media; three placeholder home cards on each project's cover image render under every staged project, with the backdrop confined to the first row (ADR-009, REQ-016). Evidence: tests/note-cards.mjs passes; measured in a browser. Two lessons recorded: a stale dev server rejected the new schema (FACT-009), and an absolutely positioned grid child needs both row lines (FACT-010). Left: the detail page does not render `detailCards` yet (TASK-015) and the cards hold placeholders (TASK-016).

## 2026-10-26 Eyebrow text role
Added a global `.text-eyebrow` role (caption size, light weight, label tracking, eyebrow ink, uppercase) and used it for the detail-page fact labels and the card tag row, replacing the tags' mono styling. Evidence: computed label styles identical before and after in light and dark; tests/card-details.mjs extended. The request's last line was cut off, so any further uses are open.

## 2026-10-26 Card details layout
Questions Q-001 to Q-003 resolved by the owner (status shown on cards; Lab page not linked yet; Available badge stays). Added two Cards settings: **Client above the title** (wide-tracked capitals, wins over Inline) and **Card details** (status pill, gradient results line, discipline tag row), plus a `disciplines` field per project, a reusable `.text-gradient` class shared with the About page, and `card-details.css` (ADR-008). Evidence: tests/card-details.mjs passes; in a browser the copy stacks status, client, title, results, tags, defaults leave the layout unchanged, Above wins over Inline, and the About highlight still renders its gradient. Committed as c6eea1b, 93f19e3 and b91f2eb; a clean worktree of the first caught that it had committed only half of a tokens.css change and a mismatched site.css, fixed by the next two (FACT-008). Left: the discipline tags other than Tracr's are drafts (TASK-013); the status reads Launched where the mockup says Shipped.

## 2026-10-26 Memory is maintained as Markdown only
The owner decided not to register the memory MCP server; memory is kept current by updating TASKS, PROGRESS, PROJECT_STATE and the docs after meaningful work (the habit in AGENTS.md). TASK-012 was dropped. The server and its test stay in the repository, unregistered.

## 2026-10-26 Memory MCP server and commits
Built a read-only project memory MCP server (`scripts/memory-mcp.mjs`, four tools, no dependency, not registered; ADR-007, TASK-009). Committed the work as 83dbce2 (memory structure), 17fc2ba (image checks) and 1ee57a1 (regenerated content exports), leaving the owner's `agent*` feature uncommitted (TASK-008). Evidence: tests/memory-mcp.mjs passes, including a real stdio session; a clean worktree of HEAD passes `build-content --check`, `check-images` and `memory check`. The clean-worktree check caught that `dist/content/` exports had not been committed with the catalog change, which the third commit fixed. Left: registering the server with a client (TASK-012).

## 2026-10-26 Project memory structure
Added AGENTS.md, CLAUDE.md, PROJECT_STATE.md, this log, TASKS.md and docs/ (constitution, requirements, facts, six decisions), plus `scripts/memory*.mjs` to index, search and validate them. Evidence: `node scripts/memory.mjs check` and tests/project-memory.mjs pass (TASK-010). Left: an MCP interface is proposed only, not installed (TASK-009).

## 2026-10-26 Image pipeline and freshness check
`npm run images` runs the thumbnail and backdrop generators; each records the original's SHA-1, and `npm run check:images` (run first by build and check) fails on any mismatch. Evidence: tests/image-freshness.mjs passes; a changed original made the build stop with exit 1 (TASK-011, ADR-001). Found along the way: Bastion's card orientation typo (`portraitwh`) was blocking the whole content build (FACT-006), a misspelled backdrop filename did the same, and `catalog2.json` pointed at renamed files. Risk: the generated copies and `dist/assets/backgrounds/` are uncommitted (TASK-008).

## 2026-10-26 Home hero, type scale and header
Header logo is the About portrait as a round avatar with the name beside it. Added the Strapline and At a glance sections (off by default, ADR-005), a shared hero spacing token, the Navigation position setting, the split heading/body type scale and the mono text role (ADR-006). Evidence: computed sizes and gaps measured in a browser (REQ-009); tests/content-widths.mjs updated for the new section keys. Left: Top navigation menus open upward (TASK-002).

## 2026-10-26 Backdrops, featured stage and reveal
Per-project backdrops linked by asset id with a generic fallback (ADR-002), a Featured stage layout and a Project backdrop image setting, and a timed reveal as each stage scrolls in (ADR-003). All nine home projects are featured. Evidence: tests/project-backdrop.mjs passes; stage geometry and reveal replay measured in a browser at 1440×900 (REQ-002 to REQ-005). Left: Porter has no backdrop yet (TASK-007); Bastion became portrait, which breaks tests/masonry-placement.mjs (TASK-001).

## 2026-10-26 Simple-transition image return
Home images were requested again after a simple transition and appeared after the fade-in. `MediaLoader` now holds one `Image` per loaded URL. Evidence: tests/media-loading.mjs passes with a new case; all images ready with no requests under simulated latency (REQ-012, FACT-007).

## 2026-10-25 Dock, project status and navigation fixes
Fixed a sliver drawn across the dock during Back (the back-pill splice matched the right edge's text when the pill width ended in 0), with a regression test (REQ-010). Dock outside composer mode now uses the Assistant button's glass. Added a required `projectStatus` (Launched, Building, R&D) to every project (REQ-013). Lab links and the composer's attach button were hidden, not removed.

## 2026-10-24 Lab page and ambient glow
Added `lab.html` with a single colour-split ripple transition (ADR-004, REQ-006). Ambient glow gained an automatic colour mode that samples the card media, a per-project manual override, a strength slider, and a rise from below the viewport (REQ-007). Evidence: ripple measured in a browser through both page changes; glow colours measured per project and mode.

## 2026-11-20 Project page caption independent of the cards
Project details → Caption gets its own Client, Title and Description menus (`detail-caption-settings.js`, keys `prem-detail-caption-*`, default Same as cards, exported). Cards → Card content reordered: Client, Title, Description, Status pill, Results and tags, Titles as headings; retired switches moved after them. Results and tags shown alone no longer sit 14px below where the title would (`card-details.css`). Files: index.html, app.js, detail-caption-settings.js, settings-transfer.js, default-settings.js, card-details.css, tests/detail-caption.mjs, FRAMEWORK.md. Evidence: detail-caption, settings-transfer, settings-proxies pass; in the dev page the tags-alone line measured at 487px like title alone (was 501px), and the caption kept its own choices after a card change and a reload. Left: 21 test files fail on uncommitted content and other work (new projects, load budget), not this change.

## 2026-11-28 Hero project brief under each exploded view
Each hero project section now ends with a brief (`dist/hero-project-brief.js`). It reuses `category`, `pageTitle`, `intro`, `disciplines` and `prototype`, and adds one field, `glance` (at most three label/value facts), for the "Project at a glance" panel. The stage, not the section, is now 100vh, so the brief sits below it. The owner's copy replaced those fields for Merlin, Vodafone IoT, Tracr (both sets) and Bastion, so cards and project pages show it too. Evidence and open items: TASK-072. Risk: the headline uses `--font-size-home-heading` and reads large next to the reference; that is the owner's call.

## 2026-11-28 Prototype opens as a growing window and loads behind a skeleton
For a prototype, View prototype no longer grows a picture: a scaled-up picture only showed a crop of it. Instead a window of card surface, with the card's inner edge (`--image-edge`, drawn above the page), grows from the source picture (the project picture, or the hero stage's ground layer) to the prototype area. The area now has the same 24px margin on every side, and Close floats over the window's bottom edge (`PROTOTYPE_CLOSE_BAND` and `containedRect` were removed). The iframe starts loading with the click, inside the window and hidden. A fast wash and a soft cool/warm beam cross the window until the iframe has loaded and the window has landed; then the page fades in (`--duration-prototype-reveal`) and the wash is removed. Full-screen pictures are unchanged. Tokens: `--duration-prototype-*` and `--prototype-loading-*` (light and dark). Evidence: `tests/project-media-focus.mjs` covers the equal-margin area and the wait for both load and landing. In a Playwright probe on Merlin (1440×900) the window sat 24px from all four edges with a 22px radius and Close inside its bottom edge. With the prototype delayed 3 s the iframe held at opacity 0 behind the wash; without the delay it reached opacity 1 and the wash was gone. Risks: if a prototype never fires `load`, the skeleton stays; the light wash is faint on the light surface; Close's glass is close in tone to the window surface.

## 2026-11-28 Reverse button for a section's primary CTA
The design system gains Reverse: an ink fill with page-coloured text that flips with the theme and overrides the group's control variant (`.button-reverse`, `--button-reverse-*`). Sections mark their primary action with `data-section-cta`; it paints as Reverse when the new setting Content → Contact → Reverse primary button (`prem-section-cta-reverse`, off by default, exported) is on. Contact's LinkedIn is the first adopter, and #system shows it under Buttons. Evidence: tests/button-reverse.mjs, plus headless contrast of 14.9:1 light and 17.2:1 dark in all three variants. Risk: no other section has a CTA marked yet.
Follow-up the same day: home hero project briefs and project pages mark their primary action too (prototype first, otherwise Read case study or Watch prototype), and the toggle moved to Design → Controls → Reverse primary buttons. Measured 4 of 4 hero briefs and Merlin's page at 14.9 to 17.2:1.
