import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {buildFrontendData,buildPlasmaLobes,hasMovedEnough,revealScale,smootherstep,stepRevealFrame} from '../dist/hero-technical-grid-geometry.js';
import {boxDistanceToPoint,buildDashboardFlowTracks,computePulseOffsets,computeTargetDraw,drawEaseRates,stepDrawProgress} from '../dist/hero-technical-grid-effects.js';
import {donutSectorPath,radarPolygonPath} from '../dist/hero-technical-grid-radial.js';
import {HERO_TECHNICAL_GRID_DEFAULTS,mountHeroTechnicalGrid} from '../dist/hero-technical-grid.js';
import {clientStyles} from '../scripts/client-styles.mjs';
import {DEFAULT_STORAGE_VALUES} from '../dist/default-settings.js';

assert.deepEqual(HERO_TECHNICAL_GRID_DEFAULTS, {
 variant: 'wireframe-radial',
 reveal: 'draw',
 drawSpeed: 45,
 mask: 'plasmatic',
 flow: false,
 flowSpeed: 10,
 flowStrength: 75,
 radius: 480,
 cellSize: 80,
 intensity: 60,
 fadeIn: 550,
 holdDelay: 280,
 fadeOut: 1400,
 fade: 'bottom',
});

assert(clientStyles.includes('hero-technical-grid.css'), 'hero-technical-grid.css is bundled in site.css');
const css = await fs.readFile(new URL('../dist/hero-technical-grid.css', import.meta.url), 'utf8');
assert(css.includes('var(--muted)') && css.includes('var(--text-effect-blue)') && css.includes('var(--ink)') && css.includes('var(--font-family-mono)'), 'Styles use design tokens');
assert(css.includes('width:100vw') && css.includes('left:calc(50% - 50vw)'), 'Overlay bleeds across full viewport width');
assert(css.includes('mask-image:linear-gradient(180deg,black 0%,black var(--hero-grid-fade-start),transparent 100%)'), 'Overlay fades out at the bottom');
assert(css.includes('mask-image:linear-gradient(180deg,transparent 0%,black var(--hero-grid-fade-end),black 100%)'), 'Footer overlay fades out at the top');
assert(css.includes('bottom:0;') && css.includes('height:max(100svh, 100%)'), 'Footer overlay spans full viewport height from the bottom');
assert(css.includes(':root:not([data-technical-drawing-hero="on"]) .home-hero>.hero-technical-grid{display:none}'), 'Hero overlay is gated by data-technical-drawing-hero');
assert(css.includes(':root:not([data-technical-drawing-footer="on"]) .site-footer>.hero-technical-grid{display:none}'), 'Footer overlay is gated by data-technical-drawing-footer');
assert.equal(DEFAULT_STORAGE_VALUES['prem-technical-drawing-hero'], 'false', 'Hero technical drawing defaults off per ADR-005');
assert.equal(DEFAULT_STORAGE_VALUES['prem-technical-drawing-footer'], 'false', 'Footer technical drawing defaults off per ADR-005');
const transfer = await fs.readFile(new URL('../dist/settings-transfer.js', import.meta.url), 'utf8');
assert(transfer.includes("technicalDrawingHero:'prem-technical-drawing-hero'") && transfer.includes("technicalDrawingFooter:'prem-technical-drawing-footer'"), 'Both switches are exported in settings-transfer.js');
const html = await fs.readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
assert(html.includes('id="technicalDrawingHero"') && html.includes('id="technicalDrawingFooter"'), 'Both Hero and Footer toggles exist in Design settings');

const full = buildFrontendData(1200, 600, 80);
assert(full.tracks.length >= 10, 'Full hero generates 1fr track strips');
assert(full.cards.some(card => card.kind === 'sidebar') && full.cards.some(card => card.kind === 'table'), 'Full dashboard includes sidebar and table');
assert(full.remTicks.some(tick => tick.major && tick.label?.endsWith('rem')), 'Rem ruler emits major rem labels');

const compact = buildFrontendData(480, 320, 80);
assert(!compact.cards.some(card => card.kind === 'sidebar'), 'Compact layout omits sidebar');

assert.equal(smootherstep(0), 0);
assert.equal(smootherstep(0.5), 0.5);
assert.equal(smootherstep(1), 1);
assert.equal(revealScale(0), 0.76);
assert.equal(revealScale(1), 1);
assert.equal(hasMovedEnough(null, { x: 10, y: 10 }), true);
assert.equal(hasMovedEnough({ x: 10, y: 10 }, { x: 10, y: 10 }), false);
assert.equal(hasMovedEnough({ x: 10, y: 10 }, { x: 11, y: 10 }), true);

let snap = { x: 0, y: 0, vx: 0, vy: 0, progress: 0, phase: 0 };
for (let i = 0; i < 40; i += 1) {
 snap = stepRevealFrame(snap, { targetX: 200, targetY: 120, active: true, dtMs: 16, fadeInMs: 550, fadeOutMs: 1400 });
}
assert.equal(snap.progress, 1, 'Active frames ramp reveal progress to 1');
const lobes = buildPlasmaLobes(snap.x, snap.y, 280, snap.phase, snap.vx, snap.vy);
assert.equal(lobes.length, 4, 'Plasmatic mask produces 4 lobes');
for (let i = 0; i < 120; i += 1) {
 snap = stepRevealFrame(snap, { targetX: 200, targetY: 120, active: false, dtMs: 16, fadeInMs: 550, fadeOutMs: 1400 });
}
assert.equal(snap.progress, 0, 'Idle frames dissolve progress cleanly back to 0');

assert.equal(boxDistanceToPoint({ x: 10, y: 10, width: 20, height: 20 }, 15, 15), 0);
assert.equal(boxDistanceToPoint({ x: 10, y: 10, width: 20, height: 20 }, 40, 15), 10);
assert(computeTargetDraw(0, 480, 1, 0) === 1 && computeTargetDraw(999, 480, 1, 0) === 0, 'Draw target peaks at cursor and drops outside radius');
const rates = drawEaseRates(45);
assert(rates.inEase > rates.outEase && rates.inEase > 0.035, 'Draw-in eases faster than retract');
assert.equal(stepDrawProgress(0, 1, rates.inEase, true), 1, 'Reduced motion snaps draw progress');
assert(donutSectorPath(50, 50, 12, 24, 2, 146).startsWith('M ') && radarPolygonPath(50, 50, 30, [0.8, 0.6, 0.9]).endsWith('Z'));
const flowTracks = buildDashboardFlowTracks(1440, 900, 80);
assert(flowTracks.length > 0 && flowTracks.length <= 14, 'Flow tracks derive from dashboard wireframe geometry');
const pulseA = computePulseOffsets(0, 10, 0, 1), pulseB = computePulseOffsets(2, 10, 0, 1);
assert.notEqual(pulseA.headOffset, pulseB.headOffset, 'Flow pulse advances with phase');

function makeNode(tag) {
 const attrs = new Map(), children = [], listeners = new Map();
 const node = {
  tagName: tag, className: '', dataset: {}, style: {}, textContent: '', children, attrs, listeners, parent: null,
  setAttribute(k, v) { attrs.set(k, String(v)); },
  getAttribute(k) { return attrs.get(k) ?? null; },
  append(...items) { for (const item of items) { item.parent = node; children.push(item); } },
  prepend(...items) { for (const item of items.reverse()) { item.parent = node; children.unshift(item); } },
  replaceChildren(...items) { children.length = 0; node.append(...items); },
  remove() { if (!node.parent) return; const idx = node.parent.children.indexOf(node); if (idx >= 0) node.parent.children.splice(idx, 1); node.parent = null; },
  addEventListener(type, fn) { listeners.set(type, fn); },
  removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type); },
  getBoundingClientRect() { return { left: 0, top: 0, right: 1440, bottom: 900, width: 1440, height: 900 }; },
 };
 return node;
}

const fakeDoc = { createElement: makeNode, createElementNS: (_ns, tag) => makeNode(tag) };
const hero = makeNode('section');
hero.ownerDocument = fakeDoc;
const instance = mountHeroTechnicalGrid(hero, { reduced: () => true });
assert(instance && hero.children[0] === instance.overlay, 'Overlay is prepended inside .home-hero');
assert.equal(instance.overlay.dataset.variant, 'wireframe-radial');
assert.equal(instance.overlay.dataset.reveal, 'draw');
assert.equal(instance.overlay.dataset.mask, 'plasmatic');
assert.equal(instance.overlay.dataset.flow, 'off');
assert.equal(instance.overlay.dataset.state, 'idle');
assert.equal(instance.overlay.style.opacity, '0');

hero.listeners.get('pointermove')({ pointerType: 'touch', clientX: 220, clientY: 160 });
assert.equal(instance.overlay.dataset.state, 'idle', 'Touch pointermove does not activate the spotlight');

hero.listeners.get('pointermove')({ pointerType: 'mouse', clientX: 220, clientY: 160 });
assert.equal(instance.overlay.dataset.state, 'active', 'Mouse pointermove activates the grid');
assert.equal(instance.overlay.style.opacity, '0.6', 'Reduced-motion active opacity matches 60% intensity');

hero.listeners.get('pointermove')({ pointerType: 'mouse', clientX: 220, clientY: 960 });
assert.equal(instance.overlay.dataset.state, 'idle', 'Moving below the full-bleed band idles the grid');
assert.equal(instance.overlay.style.opacity, '0');

hero.listeners.get('pointermove')({ pointerType: 'mouse', clientX: 40, clientY: 80 });
assert.equal(instance.overlay.dataset.state, 'active', 'Moving into full-bleed viewport margin activates the grid');

instance.reset();
assert.equal(instance.overlay.dataset.state, 'idle');
assert.equal(instance.overlay.style.opacity, '0');

instance.destroy();
assert.equal(hero.children.length, 0, 'Destroy removes overlay node');
assert.equal(hero.listeners.size, 0, 'Destroy removes pointer listeners');
console.log('hero-technical-grid tests passed');
