// Pointer-revealed technical drafting grid for .home-hero and .site-footer (Premlab wireframe-radial + draw + flow).
import {buildPlasmaLobes,hasMovedEnough,revealScale,smootherstep,stepRevealFrame} from './hero-technical-grid-geometry.js';
import {buildFrontendLayer,buildPlasmaticDefs,svgEl,updatePlasmaLobes} from './hero-technical-grid-svg.js';
import {buildWireframeLayer} from './hero-technical-grid-wireframe.js';
import {buildWireframeRadialLayer} from './hero-technical-grid-radial.js';
import {buildFlowOverlay,collectDrawItems,updateDrawItems,updateFlowOverlay} from './hero-technical-grid-effects.js';

export const HERO_TECHNICAL_GRID_DEFAULTS = Object.freeze({
 variant: 'wireframe-radial', reveal: 'draw', drawSpeed: 45, mask: 'plasmatic',
 flow: false, flowSpeed: 10, flowStrength: 75,
 radius: 480, cellSize: 80, intensity: 60,
 fadeIn: 550, holdDelay: 280, fadeOut: 1400, fade: 'bottom',
});

const PERCENT_SCALE = 100;
let instanceCounter = 0;

function createOverlayNode(doc, config) {
 const overlay = doc.createElement('div');
 overlay.className = 'hero-technical-grid';
 overlay.setAttribute('aria-hidden', 'true');
 overlay.dataset.technicalGridOverlay = '';
 overlay.dataset.state = 'idle';
 overlay.dataset.variant = config.variant;
 overlay.dataset.reveal = config.reveal;
 overlay.dataset.mask = config.mask;
 overlay.dataset.flow = config.flow ? 'on' : 'off';
 overlay.dataset.fade = config.fade;
 const svg = svgEl(doc, 'svg', { class: 'hero-technical-grid-svg' });
 overlay.append(svg);
 return { overlay, svg };
}

function paintState(state) {
 const alpha = smootherstep(state.snap.progress);
 const alphaCurve = state.config.reveal === 'draw' ? Math.pow(alpha, 0.45) : alpha;
 const opacity = Number((alphaCurve * (state.config.intensity / PERCENT_SCALE)).toFixed(4));
 state.overlay.dataset.state = state.active ? 'active' : 'idle';
 state.overlay.style.opacity = String(opacity);
 if (state.config.reveal === 'draw' && state.drawItems.length > 0) {
  updateDrawItems(state.drawItems, state.config.radius, state.config.drawSpeed, { x: state.snap.x, y: state.snap.y, alpha, active: state.active, hasPosition: state.hasPosition }, state.reduced());
 }
 if (state.flowBindings.length > 0 && alpha > 0) {
  updateFlowOverlay(state.flowBindings, state.snap.phase, state.config.flowSpeed);
 }
 if (!state.hasPosition || alpha <= 0) {
  for (const node of state.lobeNodes) node.setAttribute('fill-opacity', '0');
  return;
 }
 const scaledRadius = state.config.radius * revealScale(alpha);
 updatePlasmaLobes(state.lobeNodes, buildPlasmaLobes(state.snap.x, state.snap.y, scaledRadius, state.snap.phase, state.snap.vx, state.snap.vy));
}

function stopLoopHandles(state) {
 if (state.frameId !== null) { cancelAnimationFrame(state.frameId); state.frameId = null; }
 if (state.timerId !== null) { clearTimeout(state.timerId); state.timerId = null; }
 state.lastTime = null;
}

function startRevealLoop(state) {
 if (state.frameId !== null || state.dead) return;
 const tick = now => {
  const dtMs = state.lastTime === null ? 16 : now - state.lastTime;
  state.lastTime = now;
  state.snap = stepRevealFrame(state.snap, {
   targetX: state.target.x, targetY: state.target.y, active: state.active, dtMs,
   fadeInMs: state.config.fadeIn, fadeOutMs: state.config.fadeOut,
  });
  paintState(state);
  if (state.active || state.snap.progress > 0) state.frameId = requestAnimationFrame(tick);
  else { state.frameId = null; state.lastTime = null; }
 };
 state.frameId = requestAnimationFrame(tick);
}

function triggerIdle(state) {
 state.active = false;
 if (state.reduced()) { state.snap = { ...state.snap, progress: 0, vx: 0, vy: 0 }; paintState(state); }
 else if (state.snap.progress > 0) startRevealLoop(state);
 else paintState(state);
}

function renderSvgGeometry(state, nextW, nextH) {
 const w = Math.max(1, Math.round(nextW)), h = Math.max(1, Math.round(nextH));
 if (w === state.width && h === state.height) return;
 state.width = w; state.height = h;
 state.svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
 state.svg.setAttribute('width', String(w));
 state.svg.setAttribute('height', String(h));
 const { defs, lobes } = buildPlasmaticDefs(state.doc, state.maskId, w, h, state.config.radius);
 state.lobeNodes = lobes;
 const masked = svgEl(state.doc, 'g', { mask: `url(#${state.maskId})` });
 const buildLayer = state.config.variant === 'frontend'
  ? buildFrontendLayer
  : state.config.variant === 'wireframe'
   ? buildWireframeLayer
   : buildWireframeRadialLayer;
 const layerWrap = svgEl(state.doc, 'g');
 layerWrap.append(buildLayer(state.doc, state.baseId, w, h, state.config.cellSize));
 masked.append(layerWrap);
 state.flowBindings = [];
 if (state.config.flow) {
  const { group, bindings } = buildFlowOverlay(state.doc, state.baseId, w, h, state.config.cellSize, state.config.flowStrength);
  state.flowBindings = bindings;
  masked.append(group);
 }
 state.svg.replaceChildren(defs, masked);
 state.drawItems = state.config.reveal === 'draw' ? collectDrawItems(layerWrap) : [];
 paintState(state);
}

function measureOverlay(hero, state, win) {
 const heroRect = hero.getBoundingClientRect?.();
 if (state.config.fade !== 'top' && heroRect && state.overlay.style.setProperty) {
  const offset = Math.max(0, Math.round(heroRect.top + (win?.scrollY || 0)));
  const value = `${offset}px`;
  if (state.overlay.style.getPropertyValue?.('--hero-grid-offset') !== value) {
   state.overlay.style.setProperty('--hero-grid-offset', value);
  }
 }
 const rect = state.overlay.getBoundingClientRect?.() || heroRect;
 if (rect && rect.width > 0 && rect.height > 0) renderSvgGeometry(state, rect.width, rect.height);
}

function handlePointerMove(hero, state, event) {
 if (event.pointerType === 'touch') return;
 const gateKey = state.config.fade === 'top' ? 'technicalDrawingFooter' : 'technicalDrawingHero';
 if (state.doc.documentElement?.dataset?.[gateKey] === 'off') return;
 const rect = state.overlay.getBoundingClientRect?.() || hero.getBoundingClientRect?.();
 if (!rect || rect.width <= 0 || rect.height <= 0) return;
 const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
 if (!inside) {
  if (state.active) {
   if (state.timerId !== null) { clearTimeout(state.timerId); state.timerId = null; }
   state.lastRaw = null;
   triggerIdle(state);
  }
  return;
 }
 const next = { x: Math.round(event.clientX - rect.left), y: Math.round(event.clientY - rect.top) };
 if (!hasMovedEnough(state.lastRaw, next)) return;
 if (!state.hasPosition || state.snap.progress === 0) state.snap = { ...state.snap, x: next.x, y: next.y, vx: 0, vy: 0 };
 state.lastRaw = next; state.target = next; state.active = true; state.hasPosition = true;
 if (state.timerId !== null) clearTimeout(state.timerId);
 state.timerId = setTimeout(() => { state.timerId = null; triggerIdle(state); }, state.config.holdDelay);
 if (state.reduced()) { state.snap = { ...state.snap, x: next.x, y: next.y, progress: 1, vx: 0, vy: 0 }; paintState(state); }
 else startRevealLoop(state);
}

export function mountHeroTechnicalGrid(hero, options = {}) {
 if (!hero || typeof hero.addEventListener !== 'function') return null;
 const config = { ...HERO_TECHNICAL_GRID_DEFAULTS, ...options };
 const doc = hero.ownerDocument || document;
 const win = doc.defaultView || (typeof window !== 'undefined' ? window : null);
 const baseId = `hero-tech-grid-${++instanceCounter}`;
 const { overlay, svg } = createOverlayNode(doc, config);
 hero.prepend(overlay);
 const state = {
  doc, baseId, maskId: `${baseId}-mask`, overlay, svg, config,
  reduced: options.reduced || (() => false),
  width: 0, height: 0, lobeNodes: [], drawItems: [], flowBindings: [], lastRaw: null, target: { x: 0, y: 0 },
  snap: { x: 0, y: 0, vx: 0, vy: 0, progress: 0, phase: 0 },
  active: false, hasPosition: false, lastTime: null, frameId: null, timerId: null, dead: false,
 };
 const measure = () => measureOverlay(hero, state, win);
 const onPointerMove = event => handlePointerMove(hero, state, event);
 const onPointerLeave = () => {
  if (state.timerId !== null) { clearTimeout(state.timerId); state.timerId = null; }
  state.lastRaw = null;
  triggerIdle(state);
 };
 const moveTarget = typeof doc.addEventListener === 'function' ? doc : hero;
 const leaveTarget = typeof doc.documentElement?.addEventListener === 'function' ? doc.documentElement : hero;
 const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
 observer?.observe(hero);
 observer?.observe(overlay);
 win?.addEventListener?.('resize', measure, { passive: true });
 measure();
 moveTarget.addEventListener('pointermove', onPointerMove, { passive: true });
 leaveTarget.addEventListener('pointerleave', onPointerLeave, { passive: true });
 return {
  overlay,
  reset() { stopLoopHandles(state); state.active = false; state.lastRaw = null; state.snap = { ...state.snap, progress: 0, vx: 0, vy: 0 }; paintState(state); },
  destroy() {
   state.dead = true; stopLoopHandles(state); observer?.disconnect();
   win?.removeEventListener?.('resize', measure);
   moveTarget.removeEventListener('pointermove', onPointerMove);
   leaveTarget.removeEventListener('pointerleave', onPointerLeave);
   overlay.remove();
  },
 };
}
