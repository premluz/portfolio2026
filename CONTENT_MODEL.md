---
title: Content model
type: spec
status: active
owner: Prem
updated: 2026-10-26
summary: Content schema, source and public export, authoring workflow, backdrops and home sections.
tags: [area/content]
related: [FRAMEWORK.md, MEDIA_ASSETS.md]
---
# Content model

The model is independent of CMS, storage, interaction and layout. The live site
currently uses an embedded public snapshot; no external CMS or AI service is connected.

## Names and responsibilities

| Concept | Meaning | Examples |
| --- | --- | --- |
| Document type | Schema for a standalone entity | `portfolio-item`, `page`, `news`, `component` |
| Document | An instance with a stable ID, publication status and content | PlayStation project, About, home introduction |
| Block type | Schema for a piece of document content | `text`, `image`, `video`, `info-card`, `carousel`, `reference`, `metric`, `quote` |
| Block | An ordered, typed instance inside a document | A result card or a carousel containing project references |
| Component document | Independently maintained, reusable content | Footer invitation or a shared carousel |
| Asset | Media identity and metadata | Image/video URL, alt text, optional dimensions and credit; optional `role` (`backdrop`), and `sourceCornerRadius` and `sourceEdgeInset` (whole pixels of matte or frame baked into the export, which the image frame masks) |
| Presentation | Display preferences separate from authored copy | Card colours, 1–4 detail columns and an optional card orientation override (derived from the hero image's measured ratio when absent) |
| Placement | A document reference in a particular layout | A featured card or another appearance of the same project |

Every `portfolio-item` has a required `projectStatus`: `Launched`, `Building` or `R&D`. It is separate from `status` (published/draft/archived), which is publication state, and from `kind` (shipped/lab).

A `portfolio-item` may also carry structured facts, all optional; the assistant receives them when present, and the first outcome with a `metric` is the large number in the hero project brief's glance panel: `timeline {start, end?}` (ISO year or year-month; the end is not before the start), `team {size, myRole, collaborators[]}`, `outcomes [{id, claim, metric?, evidenceId?}]` (an `evidenceId` must name one of the document's `evidence` records), `decisions [{id, problem, options[] (at least two), choice (one of the options), reason}]`, `tools[]` and `platforms[]`. The values are the owner's to write; `tests/project-facts.mjs` uses a fixture.

`presentations[].card.surface` (required) is the card's two-stop background. `presentations[].card.ambient` (optional, two `#rrggbb` stops) is the project's manual ambient-glow pair; when present it wins over both ambient colour sources. Without it, the Glow recipe follows Developer settings → Ambient → Ambient colour: **Automatic** samples the card image, or the frame of a playing hover video, and **Project colours** uses the `surface` hues.

```json
{ "documentId": "tracr", "card": { "orientation": "landscape", "surface": ["#e5eee9", "#e7eaf1"], "ambient": ["#3fa36b", "#4f6fd8"] }, "detail": { "columns": 2 } }
```

“Content type” is often an umbrella term. Here, document types and block types
are explicit: a carousel is usually a block. Save it as a `component` document
when several documents need to share the same authored carousel, then embed it
using an inline reference. Schema definitions are shared code; component documents
are shared content. Blocks do not own independent page routes.

## Source and public export

The default content set lives in `content/catalog/`, one file per document, so a page is edited (and its history
read) on its own:

```
content/catalog/
  index.json            {schemaVersion, documents: ["pages/home.json", ...]}  (document order)
  pages/<id>.json       page          projects/<id>.json    portfolio-item
  articles/<id>.json    article       news/<id>.json        news
  components/<id>.json  component
  assets.json   presentations.json   layouts.json
```

A file is named after its document's `id` and sits in its type's folder (`DOCUMENT_FOLDERS` in
`scripts/content-source.mjs`). To add a document, add its file and list it in `index.json`; a file missing from the
index, a wrong folder or name, a duplicate, or a set present both as `catalog/` and `catalog.json` stops the build.
A set can also be a single `catalog*.json` file; both forms assemble to the same catalog, and every script, the dev
server and the tests read them through `scripts/content-source.mjs`.

A set can extend another, so it holds only what differs. `content/catalog2/index.json` is
`{"extends": "catalog", "documents": ["projects/tracr.json"]}`: its listed documents replace the base's by id (keeping
the base's place in the order) or, if new, follow it; `"remove": ["id"]` drops documents; `"order": ["id", ...]`
puts those documents first, in that order, with every unlisted one keeping its place after them (list only project
ids to reorder a site's projects); and an `assets.json`, `presentations.json` or `layouts.json` in the set replaces
the base's, so a site can point its media at its own folders. Everything else is the base's, so a change to
`catalog` reaches `catalog2` too. Removing an id the base lacks, listing and removing the same id, ordering an id the
set lacks or the same id twice, and sets extending each other in a circle stop the build.

Edit `content/catalog/`. `node scripts/build-content.mjs` validates it and
checks local media, then generates:

- `dist/content/catalog.js`: embedded browser snapshot.
- `dist/content/catalog.json`: public JSON catalog for future integrations.
- `dist/content/schema.json`: JSON Schema 2020-12 contract.
- `dist/content/index.json`: lightweight metadata index for retrieval.
- `dist/content/response.schema.json`: typed answer contract.

These files are generated; do not edit them independently. `--check` detects
stale generated content. `node scripts/check.mjs` runs that check and the suite.
Draft and archived documents/assets are excluded from public exports. Authored
records, including drafts, must satisfy the contract. Published documents cannot
reference draft/archived documents or media. Content under `dist` is public.

Schema version 1 requires stable IDs; rejects unknown fields/types, duplicate
IDs/slugs, unsafe URLs, incorrect/missing media and document references; and
limits nesting. Blocks have document-local unique IDs. Evidence IDs are scoped
to their document. Inline references cannot cycle; card links can reference each
other because rendering a card does not recursively expand its detail blocks.
Breaking changes require an explicit schema version and migration.

## Composition examples

Add this block to a document's `blocks` array:

```json
{
  "id": "related-work",
  "type": "carousel",
  "title": "Related work",
  "layout": { "span": 2 },
  "items": [
    { "id": "sony-card", "type": "reference", "documentId": "playstation", "presentation": "card" },
    { "id": "tracr-card", "type": "reference", "documentId": "tracr", "presentation": "card" },
    { "id": "note", "type": "info-card", "title": "Implementation matters", "paragraphs": ["Design close to the system."] }
  ]
}
```

For reuse, put the same block in a published `component` document with its own
ID/title, then use:

```json
{ "id": "shared-work", "type": "reference", "documentId": "shared-carousel", "presentation": "inline" }
```

`image`/`video` blocks reference `mediaId`, not copied URLs. An image can override
asset alt text for its specific context. Metric/quote blocks require nonempty
`evidenceIds` referencing document evidence. Evidence records preserve statements
and provenance (`author-provided` or `source-linked`). Existing project claims
were retained as author-provided content; they have not been independently verified.

## Case-study pane layout

Each block is also a pane in the case-study canvas. Its optional `layout` keeps
the controls local to that pane:

```json
{
  "id": "galachain-block-1",
  "type": "image",
  "label": "01 / Exchange",
  "title": "Trading with fewer barriers.",
  "mediaId": "galachain-dex",
  "layout": { "columns": 2, "mediaFit": "max-side" }
}
```

`columns` is `1` or `2` (two columns is the default canvas width). On mobile,
both spans become full width. `mediaFit` applies to image and video panes:

| Value | Presentation |
| --- | --- |
| `max-side` | Keep the complete media at its natural ratio, bounded by pane width and viewport height. |
| `contain` | Centre the complete media inside the pane's media frame. |
| `full-bleed` | Fill the pane width edge-to-edge and crop to its frame. |

Labels use the shared quiet eyebrow style. These fields are ordinary block data,
so an editor or CMS can expose the same small set of choices without changing
the renderer or adding a project-specific content type.

## Canonical identity and existing motion

The seven portfolio documents are stored once. The eleven project cards are layout
placements, including the four existing `-02` placement IDs. Their routes and DOM
identity remain stable so retained-home, Escape, image effects and shared-title
transitions keep working. A document's `featured` flag is the editorial default;
a placement can override it for a particular layout. `kind: shipped | lab` belongs
to the project and drives grouping.

`dist/documents.js` projects canonical data into the existing renderer shape;
this is a compatibility view, not another source of content. News remains outside
the project carousel. Home and footer content also comes from documents.

## CMS adapters

`dist/content/provider.js` exposes an immutable content store and an asynchronous
provider boundary:

```js
const provider = createContentProvider({
  load: async ({ signal }) => adaptCmsExport(await readCms({ signal }))
});
const store = await provider.load();
store.get('playstation');
store.list({ type: 'portfolio-item', kind: 'shipped' });
store.getCard('playstation');
store.getLayoutCards('home');
```

`load` normalizes the CMS output to the canonical catalog. It can read Markdown
frontmatter from Obsidian, an API, a database, or an export. Provider loads share
one pending request; refresh validates a complete new snapshot before swapping it.
A failed or aborted refresh leaves the last valid snapshot intact. HTTP providers
accept a custom fetch implementation and an `adapt` function.

For this site's synchronous initial render, a build-time CMS adapter is the
simplest connection: write the normalized catalog and run the same generator.
A runtime CMS connection instead needs an awaited bootstrap and passing the loaded
store to consumers. It does not require changing document/block schemas or the
liquid motion system. CMS credentials and private records belong outside the
public browser bundle; a public endpoint should only expose publishable content.

## Retrieval and AI answers

```js
store.search({ query: 'publishing workflow', type: 'portfolio-item', limit: 5 });
const answer = {
  type: 'mixed',
  text: 'Relevant publishing experience.',
  documentIds: ['playstation'],
  citations: [{ documentId: 'playstation', evidenceId: 'highlights' }]
};
store.resolveAnswer(answer);
contentAnswer(answer, { store });
```

Search is deterministic token matching with title/alias weighting, controlled
filters and bounded pagination. It searches canonical records, so placement
copies never create duplicate results. It is a baseline retriever, not semantic
search. A future server can use the same records for embeddings/hybrid retrieval.

Answer types are `cards`, `text` and `mixed`. The boundary rejects invented IDs,
unknown evidence, unavailable cards and arbitrary HTML. Cards resolve through
the shared card renderer and real routes. Text is escaped; citation IDs resolve
to stored evidence and project links. Validation establishes structural/reference
integrity, not factual correctness: a future AI service must restrict its context
to retrieved public content and evaluate answer grounding separately. No model,
API key, chat interface or generation service was added by this migration.

## Adding types

Use `createContentModel({ documentTypes, blockTypes })` to register new schema
fragments (properties, required fields, optional semantic validation hook), and
`createBlockRenderer({ store, renderers })` to register matching block renderers.
The model exports standard JSON Schema; its small runtime validator supports the
explicitly documented keyword subset in `schema-validator.js` and rejects
unsupported extension keywords rather than ignoring them.

Shared identity fields and built-in types cannot be overwritten by an extension.
A new document type also needs an appropriate page/card template and route
registration if it should be navigable. A new block type needs a renderer.
Unknown render types show an unavailable-content message instead of injecting
raw markup. Existing readers receive only public validated snapshots by default.

### Hero timeline

The homepage document includes a `timeline` block with an ordered `items` array of typed content blocks. Add, remove or reorder those items in `content/catalog/`, keeping each item ID stable. Text items use `paragraphs`; info cards can also supply a safe `link`. The hero renderer displays this sequence on a horizontal rail. Interaction preferences belong to the presentation layer, not the content document. Run `node scripts/build-content.mjs` after content edits.

## Content files and assistant data

The `content/catalog*` sets (a `catalog*/` folder or a `catalog*.json` file) hold only what visitors see. Assistant-only data lives in
`content/assistant.json`, keyed by document id and shared by every content set:

```json
{ "format": "prem-assistant-data", "version": 1,
  "documents": { "merlin": { "aliases": [], "domains": [], "capabilities": [], "tags": [], "evidence": [] } } }
```

- `aliases`, `domains`, `capabilities` and `tags` are search keywords. Aliases also
  let voice commands and the menu recognise other names for a project.
- `evidence` is only for cited facts the page does not show (for example a metric
  with its source).
- Facts the page shows are written once. The build generates their evidence from
  the page text: a project's `highlights` and `impact`, and every testimonial
  `quote` block, which cites itself. The assistant therefore always quotes what is
  on the site.
- A field set in both a content file and `assistant.json` fails the build, as does
  an entry for a document no content set has.

The build merges both files before validating, so the published catalog keeps the
same shape for the site and the assistant.

## Articles

`article` documents are blog posts. They need `slug`, `title`, `publishedAt`
(an ISO calendar day, `YYYY-MM-DD`) and `author`; `summary` is the excerpt on the
home list. Optional `series` (`id`, `part`, `of`) links every part with the same
series `id`, and `sources` lists citations (`label`, plus optional `publisher`,
`date` and `url`). Body sections are `text` blocks whose `title` becomes the
section heading; a `table` block (`columns`, `rows`) renders a comparison grid.

### Page blocks (articles and project pages)

An article's `blocks` and a project's `blocks` (everything except the walkthrough
`video` that feeds the card hover) render under the text or the facts as one list
(`page-blocks.js`), each block in the 600px reading column:

| Block | Authored as |
| --- | --- |
| `section` | `title`, optional `label`, and `items`: other blocks. A section only groups; its blocks keep their own width. |
| `text` | optional `title` (the heading), `label`, and `paragraphs` |
| `image` | `mediaId`, `alt`, `caption` (shown underneath), optional `title` (a bold line under the image, just above the caption text) |
| `video` | `mediaId`, optional `posterMediaId`, `caption` (shown underneath) |
| `table`, `quote`, `metric`, `reference`, `info-card` | as on any page |

`layout.width` on an image or video sets how wide it sits: `content` (the 600px text
column), `960`, `1280` or `page` (the whole page). Without it the site-wide
Developer settings → Article images choice applies; a width never exceeds the page.

```json
{"id": "key-work", "type": "section", "title": "Key work", "items": [
  {"id": "intro", "type": "text", "title": "Unifying three systems", "paragraphs": ["…"]},
  {"id": "flow", "type": "image", "mediaId": "playstation-content", "alt": "…",
   "caption": "Publishing flow", "layout": {"width": "960"}}
]}
```

Body images are plain figures (no card frame or hover effect) so they keep their own
proportions. Developer settings → Design → Images → Page images: "Wrap images and videos in cards"
(`prem-page-image-cards`, off by default) puts each one on the card surface with the card rounding and "Card
padding" around it (`prem-page-image-card-share`, 0–40% of the card's width, 16 by default and not saved until you move the slider, so it scales on phones); the caption stays under the card.

Two to a row (desktop only, 751px and wider): give a section `"layout": {"columns": 2}`. Its images and videos
fill two columns across the section's `layout.width` (`page` unless set); its heading and any text span the full
row; phones show one per row. An image or video with `"layout": {"span": 2, "width": "page"}` takes a whole row, so a
1 / 2 / 1 mosaic stays one section (Tracr's Assets). Rows inside a section use the column gap (`--space-5`); the larger
page rhythm separates sections.

```json
{"id": "screens", "type": "section", "layout": {"columns": 2}, "items": [
  {"id": "screen-left", "type": "image", "mediaId": "…", "caption": "…"},
  {"id": "screen-right", "type": "image", "mediaId": "…", "caption": "…"}
]}
``` The grid pages (About, Contact) render the same blocks through
`content-blocks.js`, where `section` also works.

### Writing an article in Markdown

An article can be `content/catalog/articles/<id>.md` (listed in `index.json` as `articles/<id>.md`; the file
name is the id) instead of JSON. The file is a JSON header fenced by `---`, then the body; no inline Markdown is
interpreted. `"blocks": "below"` in the header marks where the body's blocks sit among the fields.

```
---
{"type": "article", "status": "published", "slug": "my-post", "title": "My post",
 "summary": "…", "publishedAt": "2026-11-03", "author": "@Prem", "blocks": "below", "sources": []}
---

Opening paragraphs, before any heading.

## A heading {#optional-id}

Paragraphs under it, separated by blank lines.

::image{media="asset-id" alt="Describe it" caption="Shown underneath" width="960"}

::section{title="A group"}

::video{media="asset-id" poster="cover-id" caption="Shown underneath" width="page"}

::end

::table{title="Optional"}
| Product decides | Design shapes |
| --- | --- |
| Ask when unsure | The question itself |
```

`::text{id="…" title="…" label="…"}` is a text block that needs a label; `::image` and `::video` take `media`,
`alt` or `poster`, `caption`, `title`, `label`, `id` and `width` (`content`, `960`, `1280`, `page`); `::section` …
`::end` nests. A block without an id gets `<article id>-<n>`; give one (`{#id}`, `id="…"`) when something refers to
it. Quotes, metrics, references and the other block types keep the article as `.json`.
`node -e "import('./scripts/article-markdown-format.mjs')"` (`formatArticleMarkdown`) writes a JSON article as
Markdown and refuses anything it cannot carry exactly. Mistakes fail the build with the file and line.

Articles are routes (`#<id>`) that slide in and fade back like information
pages, but render in one reading column (`article-page.js`). The
`home-writing` component lists them on the home page in its reference order,
under the `writing` home-section toggle.

## Project prototype metadata

Each portfolio document separates `title` (the card headline) from `pageTitle`
(the case-study thesis), and can provide a longer `intro` plus standalone
`context`, `challenge`, `role`, `keyWork` and `impact` fields. The card uses its
outcome-led title and proof-line `summary`; the detail renderer presents the
case-study fields in that order. Optional `challenge`, `intro` and `pageTitle`
keep older records compatible while new records use the full rhythm.
Optional `factLabels` (`context`, `role`, `keyWork`, `impact`) retitles any of
those four facts for one project, for example `{"keyWork": "Stack"}`; an
omitted key keeps its default title (Context, My role, Key work, Impact).

Each portfolio document has a `prototype` object in `content/catalog/`.
`label` controls its button text; optional `url` is the HTTP(S) address of the
interactive prototype. Do not put credentials or private URLs in this public content.

```json
"prototype": {
  "label": "View prototype",
  "url": "https://example.com/prototype"
}
```

Actual project URLs have not been supplied yet. Until a URL is configured,
View prototype expands the project image using the same reversible transition
as View full screen. With a URL configured, its iframe loads after expansion;
the host must permit embedding. The separate full-screen icon is controlled by
Show full screen option under developer settings → Project details. Both controls
follow the site theme, motion preference and transition duration. Escape closes
the focused view before returning from the project page.


## Content widths and section breakouts

Home and project details have independent Extra small (960px), Small (1340px), Medium (1440px) and Large (1760px) content rails. These are maximum inner content widths. Responsive side gutters are added outside the rail; the entire app canvas, including those gutters, never exceeds 1920px. Medium is the default. All ordinary sections, portfolio cards, detail content and the footer follow the active rail.

The width definitions and migration of previous full-width preferences live in `dist/content-widths.js`. Layout styles live in `dist/content-widths.css`. The active geometry uses the browser client width so a scrollbar cannot create horizontal overflow.

A full section can override its rail with a presentation attribute:

```html
<section data-content-span="content">Ordinary content rail</section>
<section data-content-span="app">App width, retaining the side gutters</section>
<section data-content-span="edge">App width, ignoring the side gutters</section>
```

Apply breakouts to section containers within a centred content rail, rather than an individual item inside a sidebar or grid column. `content-bleed` and `content-bleed-edge` are equivalent CSS utilities for app and edge modes. This system works for homepage sections and future sections on project pages; it does not alter image fitting or the padding inside individual cards.

Dev settings → Content exposes the three section modes for Services, About, Experience and Testimonials. Visibility and width are independent. Section spans persist under `prem-home-section-spans`; home and project width selections persist separately under `prem-home-content-width` and `prem-detail-content-width`. A layout change retains the existing card canvas and supports reversing its transition with Escape.


## Reusable spatial card gallery

`card-gallery` is a standalone content block, independent of homepage Flip. Its items can be any registered blocks, including project references, image cards and text cards. `title` and `description` are optional; `orientation` is `horizontal` or `vertical`; `variant` is `perspective` (native scroll track) or `circular` (cylinder placement). The active item’s customer, title and summary appear beneath the gallery. Several neighbouring items remain visible in perspective.

```json
{
  "id": "home-projects",
  "type": "card-gallery",
  "title": "Selected work",
  "orientation": "horizontal",
  "variant": "circular",
  "layout": { "columns": 2 },
  "items": [
    { "id": "gallery-tracr", "type": "reference", "documentId": "tracr", "presentation": "card" }
  ]
}
```

`cardGalleryMarkup(block, {store, render})` supplies reusable markup; `new CardGallery(element, {reduced})` mounts its independent controller. Call `setOrientation()` to change axes, `setVariant()` to switch presentation without replacing cards, and `destroy()` when removing it. Native touch scrolling, mouse drag, arrow buttons, keyboard arrows and Home/End select cards. Enter opens the centred interactive card. Reduced motion removes perspective and caption animation. The homepage instance defaults to Scroll: a flat strip that starts on the content edge and scrolls freely (no snap, no tilt); every card shows its own copy and a click on any card opens its detail. Perspective and Circular remain in the Presentation select. Developer settings → Layout → Product display switches between the Cards layout and this Carousel, with Carousel as the default. About now uses an `about-timeline` block instead of the project gallery. Its presentation and orientation are exposed in Developer settings → Content, persist in browser storage, and are included in settings exports. Circular supports wrapping arrows, keyboard navigation, touch/mouse dragging and horizontal trackpad input. Its placement adapter (`circular-card-gallery.js`) computes pitch from each card’s width, so landscape cards are substantially wider than portrait cards in both variants. The front card remains face-on at full size. A wide front arc uses the full viewport as its perimeter; neighbours extend towards and beyond its edges. Cards fade out at the wrap seam, and back faces remain hidden. It retains the shared card/image renderers and does no idle rendering. Reduced motion uses the native scroll variant instead. The two presentations share responsive sizing tokens (`--gallery-landscape-width`, `--gallery-portrait-width`, `--gallery-card-height`). Both gallery variants use `GalleryExtrusion` for a shallow titanium side wall. It follows the exact fitted image bounds and radius when backgrounds are hidden, or the outer card when backgrounds are visible. Angle-driven transforms reveal only the side material, with physical outward-facing walls extending behind the screen and hidden backfaces. Light/dark material tokens are `--gallery-metal-shadow`, `--gallery-metal-mid`, `--gallery-metal-light`, and `--gallery-metal-shine`. No image is cloned, no new GPU context is created, and there is no idle animation loop. Reduced motion removes the extrusion.


### Services and testimonials

`servicesMarkup(document, {id, layout})` and `testimonialsMarkup(document, {id, cardBackground})` render standalone section components from their existing component documents. Pass a unique `id` when using multiple instances. They have no homepage placement dependency; their homepage wrappers add only the section visibility marker. Services supports `grid` or `carousel` and defaults to carousel on the homepage. Background-free testimonials remove panel fill, border and padding, and use the body typography tokens, with larger gaps between quotes.

`CardRail` provides reusable native horizontal scrolling, snap points, arrow controls, keyboard navigation, reduced motion and disposal for flat card collections. A rail uses `data-card-rail-viewport`, `data-card-rail-previous` and `data-card-rail-next` hooks. Its `data-card-rail-mode` can switch between `grid` and `carousel` without remounting or replacing cards. The Developer settings → Content preferences persist and are included in JSON presets.


### Page template width presets and carousel alignment

Home, project details and content pages (About / Contact) each have an independent Extra small (960px), Small (1340px), Medium (1440px) or Large (1760px) content width. A blog article spans the content page width; its header, text and sources sit in a centred 600px reading column (`--content-width-reading`). Images and video follow Developer settings → Article images (`prem-article-images`): Text width (600px, default), Wide (960px, `--content-width-xs`), Wider (1280px, `--content-width-media-wide`) or Page width (the whole article width); the fixed widths never exceed the page, so on a 1200px page Wider equals Page width. A project page with a picture puts its facts in the same 600px reading column, and their text fills it like article text (the older 48ch cap on `.description dd` applies only to the other project layouts). These are grouped under Developer settings → Layout → Page template widths. Storage keys are `prem-home-content-width`, `prem-detail-content-width`, and `prem-content-page-width`. Every template shares the 1920px app cap and responsive global side gutter. `pageTemplateForRoute()` selects the template; `--content-rail-width` exposes the resolved content size.

Services carousel alignment is independent of its section width. Full bleed starts the first card at the global side gutter; Content alignment starts it at the current template’s content edge. Both keep an app-wide scrolling track. The selection persists under `prem-services-carousel-alignment` and travels in settings exports. A standalone `servicesMarkup` instance accepts `carouselAlignment: "full-bleed" | "content"`.

## Backdrops, home overview and strapline

- **Backdrops.** `presentations[].card.backgroundMediaId` names an image asset used as the project's featured-stage and detail-page backdrop. An id that is missing or not an image fails validation. Projects without one use the asset with id `generic-bg`. An asset with `role: "backdrop"`, or an id ending in `-bg`, is a backdrop: it is skipped by the thumbnail generator and processed by the backdrop script instead (see [MEDIA_ASSETS.md](MEDIA_ASSETS.md)). The projected card carries the resolved path as `background`.
- **Project at a glance.** The hero project brief's panel (`hero-project-brief.js`) leads with the first `outcomes` item that has a `metric` (the number large, its `claim` beneath, no label), then `glance` (optional, at most six `{label, value}` short strings). Don't repeat the metric in `glance`. The brief's other text reuses `category`, `pageTitle`, `intro` and `disciplines`; see `docs/EXPLODED_VIEW.md`.
- **Disciplines.** `disciplines` (optional list of short strings) on a portfolio item feeds the tag row on cards when Card details is on. Tracr's three are the owner's wording; the others were drafted from each project's `role` text and are for the owner to edit. They are not the assistant's `tags`.
- **Short category.** `shortCategory` (optional, short string) on a portfolio item is a few words naming what the project is, e.g. "Blockchain traceability". The Cards setting "Show category instead of title" (`prem-card-show-category`, off by default) swaps it in for the card title; items without one show their `name`. The longer `category` field is separate and unchanged.
- **Site header.** `components/site-header.json` holds `name` and `role` (the optional short `role` field on a component). The header's name, the line under it and the brand link's label are filled from it (`hydrateHeader` in `home-content.js`), and the tab title is `name - role`. `dist/index.html` and `dist/lab.html` carry the same text for the moment before scripts run; `tests/site-header.mjs` fails if they drift, so edit all three together.
- **Hero lead.** `heroTitle` (optional, short string, e.g. "Financial intelligence") and `heroSentence` (optional, one sentence) on a portfolio item feed the exploded-hero stage when the developer setting "Hero project lead" (`prem-hero-project-lead`, off by default) is on: the client name drops to a small label above the short title, then the sentence and the `disciplines` tags, and the brief below drops its tags. Every hero project carries both (tested); the four current sentences were drafted from each project's `context` and are for the owner to edit.
- **Year.** `year` (optional, short string) on a portfolio item is when the project happened, e.g. "2025". The Cards setting "Description is the company and year" (`prem-card-company-year`, off by default, shown only while Show project description is on) replaces a card's description line with `client · year`.
- **Card sets.** A portfolio item can carry two sets of note cards with the same structure: `homeCards` (shown on the home page in Featured stage mode) and `detailCards` (reserved for the project's case-study page, not rendered yet). A card is `{id, mediaId, title?, description?}`; `mediaId` names an image or video asset, ids are unique within a set, at most 12 per set. The projection resolves each card's media to `{type, url, alt}`. Today every project has three `homeCards` pointing at its own cover image as placeholders, with no title or description; replace the media and add copy as the cards are authored. The home set and the detail set can differ, which is why they are separate lists.
- **At a glance.** The `home-overview` component document holds three `timeline` blocks (Recently, Experience, Writing). Items are `reference` blocks (taking their text and link from the referenced project or article) or `text` blocks (a `label` plus paragraphs makes a labelled row). `home-overview.js` renders them.
- **Strapline.** A text block with id `home-strapline` on the `home` document is the line under the hero heading.
- **Section switches.** `strapline` and `overview` are Content Home sections (default off) alongside the existing ones in `home-sections.js`.
- **A typo stops the whole build.** `scripts/build-content.mjs` validates every catalog and every referenced local file. An invalid value (for example a card orientation other than `portrait` or `landscape`) or a missing file stops it, and the site keeps serving the last good build; `npm run dev` reads the catalog directly and may look correct meanwhile. Both content sets (`catalog.json`, `catalog2.json`) are validated, so rename or remove an asset in both.
