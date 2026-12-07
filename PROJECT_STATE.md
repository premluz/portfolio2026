---
title: Project state
type: state
status: active
owner: Prem
updated: 2026-12-04
summary: Where the project is right now: what runs, what is switched on, what is failing, open questions and the next action. How I work content is consolidated in its independent component.
tags: [area/docs, kind/process]
related: [TASKS.md, PROGRESS.md, HANDOFF.md]
---
# Project state

Snapshot of 2026-10-29. The control-variant work is uncommitted alongside pre-existing owner changes; preserve the full dirty worktree. Ghost, Outline and Glass now share one global setting with local overrides and independent card glass (ADR-012). Refresh this file whenever the picture or the next action changes.

## What this is

A buildless native-module portfolio for Prem Luczak: authored HTML, CSS and ES modules in `dist/`, structured content in `content/catalog*` sets (a `catalog*/` folder or a `catalog*.json` file), a small API worker for assistant answers and speech. Architecture is in [HANDOFF.md](HANDOFF.md) and [FRAMEWORK.md](FRAMEWORK.md).

## How to run it

- `npm run dev` serves `dist/` and the catalog directly; save and reload. Add `?dev=1` to the address to show the developer settings.
- `npm start` (port 3000) serves the built `dist/client/` copy; run `npm run build` first or it shows old content.
- For an isolated test server use another port: `PORT=3417 HOST=127.0.0.1 node deploy/node-server.mjs --dev`.

## What is switched on

| Option (developer settings) | Default | Notes |
| --- | --- | --- |
| Featured stage (Layout) | off | One project per row with a full-viewport backdrop |
| Project backdrop image (Project details) | off | Backdrop behind detail pages |
| Show footer (Content) | on | Hides the site footer on every route |
| Hero heading h1 (Content Home) | on | Current layout only; Flip and Flat keep it |
| Available badge (Content Home) | on | The hero status pill; switch it off there |
| Strapline, At a glance (Content Home) | off | Hero additions |
| Hero projects (Content Portfolio, per project) | off | Grid / Exploded hero per project with a hero scene (Merlin, Vodafone IoT, Bastion, Tracr); the full-viewport section shows only the projects set to Exploded hero (TASK-071) |
| Card status, Card details, Client above (Cards) | off | Status pill (Card status); gradient results and tag row (Card details); client on top in wide tracking |
| Plain cards (Cards) | off | Removes skin, reflections, edge glow and note-card panels |
| Control style (Design → Controls) | Glass | Ghost / Outline / Glass, with local Inherit overrides; the legacy published profile migrates to Ghost |
| Glass cards (Design system) | on | Independent of control styling |
| Navigation position | bottom | Top is a preview; see TASK-002 |
| Ambient colour | automatic | Glow strength 100% |
| Text size | Medium | Headings and body scale separately (ADR-006) |
| Composer attach button | hidden | In the code, not removed |
| Card height follows the image ratio (`prem-masonry-ratio`) | off | WP-04: masonry sizes every card from its hero ratio; one column keeps natural heights |
| Project page layout follows the hero ratio (`prem-detail-ratio-layout`) | off | WP-05: wide, tall and square project pages from `data-detail-shape` |
| Lab (dock, site menu) | visible | In-app route `#lab`: four-column grid of the home cards, ripple transition (ADR-011) |

## Tests

On 2026-12-04, `npm run check` passes 187 of 188 test files. The one failure is `tests/module-graph.mjs`: first load is 1,027,952 bytes in 195 modules against a budget of 902,282 and 183, which the owner has to raise or reduce (see PROGRESS.md, 2026-12-04). The other 23 files failing that morning were brought up to date with the content and code; Porter now has a Home card (the content reversed decision D-1). The browser suite (`npm run test:visual`) has 115 tests: 57 pass and 57 fail in the same way on the working tree and on a clean worktree of HEAD (399dc19), so none comes from uncommitted work; `mobile-content-width` also fails intermittently on a boot timeout and passes alone (TASK-037 lists the files). The paragraphs below are older.

TASK-035: Mascott Speed controls travel pace from 25–300% (100% default), updates an active path without jumping, and persists/round-trips with presets. Build, focused motion/engine tests and all six browser checks pass (three startup/material timeouts passed on isolated rerun).

TASK-033: Developer settings → Mascott follows Motion. Six appearance dropdowns update/save the real renderer and travel with presets; startup configuration is applied before the first render, including while hidden. Build, five focused Node checks and sixteen distinct browser checks pass.

TASK-031/TASK-032 mascot integration is complete locally: WebGL retains the PNG fallback and now shares drag glow/deformation during container travel. All 175 package tests, package typing/source checks and builds, folio build, four existing agent/assistant checks and ten focused browser checks pass. Existing visibility/motion settings remain authoritative; the shipped profile has Show mascot off. Remote deployment is outside scope.

The About section-order assertion (`tests/about-page.mjs`) now expects How I work before Experience, as on the pages. The control-system build, thirteen focused unit checks and five browser checks pass (TASK-021).

On 2026-11-11, 161 of 174 test files pass; the 13 failures follow owner edits to content and layout since 2026-11-10 and are listed in PROGRESS.md (TASK-050 entry). All 163 test files passed on 2026-11-10 ( after WP-05 to WP-14; 159 before them; the six that failed asserted a Porter home card and a Bastion prototype link, and were updated on owner decision D-1: Porter is published but has no home card, Bastion has no prototype). `npm run check` and `npm run build` exited 0 on 2026-11-03. The browser suite (`npm run test:visual`) does not: 26 of 82 fail on 2026-11-10, and the same 26 fail on a clean build of HEAD (TASK-037, which lists them). Eight already failed on 2cb9174 (card-padding, card-sphere screenshot, card-spiral, carousel-glow ×4, native-snap); assistant-info-card, errors and video-transition started with ca647d9 (2026-10-28, which also changed the published settings preset) and dock-flash with 9045a5a (2026-10-29, control-style consolidation). Any other failure is yours to explain or fix.

`npm run check` runs every test file and reports all failures in one pass (see [AGENTS.md](AGENTS.md)).

## Questions

None open. The owner answered these on 2026-10-26.

### Q-001 Should the project status (Launched, Building, R&D) be shown on cards and detail pages?
- Status: answered
- Tags: area/home, area/content

Yes, as a pill above the client, through Card status on cards ([ADR-008](docs/decisions/ADR-008-card-detail-copy-is-opt-in-and-stacked.md), REQ-015). Not yet on detail pages.

### Q-002 Where and when should the Lab page be linked?
- Status: answered
- Tags: area/lab

Linked from the dock and the site menu since 2026-10-27, as the in-app route `#lab`: a four-column grid of the same cards, entered through the ripple (REQ-006, ADR-011).

### Q-003 Should the Available badge move next to the name in the header?
- Status: answered
- Tags: area/home

No. It stays above the hero heading.

## Next action

Run `npm run memory:next`. On 2026-10-26 it listed TASK-001, TASK-002, TASK-003, TASK-004, TASK-006, TASK-007; TASK-005 is blocked. The memory MCP server is not used: the owner maintains Markdown memory only. The deploy-critical work (committed image copies and content exports) is done.

Work packages from [docs/EXECUTION_BRIEF.md](docs/EXECUTION_BRIEF.md) (status on 2026-11-11). Done: WP-05 (TASK-040), WP-06a (TASK-041), WP-08 (TASK-042), WP-14 (TASK-043), WP-10 (TASK-050), WP-11 (TASK-051), WP-12 (TASK-052), WP-13 (TASK-053), WP-15a (TASK-054), WP-16 (TASK-055); WP-00 to WP-04 are reported done but have no TASKS entries. Blocked on the owner: WP-07 (needs the public origin; D-2's URL scheme is accepted), WP-06b (D-3 deferred), WP-09 (live headers), WP-15b (D-4), WP-18 (D-6 answered yes; needs a clean worktree and a spec). WP-17 done (TASK-056 to TASK-059, 2026-11-15): the menu preview moves on translate, the blur cap is enforced by tests/visual/blur-budget.spec.mjs, WebGL contexts do not scale with cards, and the stage reveal can play once per visit behind `prem-stage-reveal-once` (default off). WP-15a is done (TASK-054). Everything is uncommitted alongside the owner's own changes. The live model has not run the golden questions yet (`node --env-file=.env scripts/assistant-eval.mjs`).
