// Draw-in stroke reveal and luminous light flow pulses (ported from Premlab useDrawReveal + FlowOverlay + flowPaths).
import {buildFrontendData,smootherstep} from './hero-technical-grid-geometry.js';
import {svgEl} from './hero-technical-grid-svg.js';

const DRAW_SELECTOR = 'path, line, rect, circle, ellipse';
const SPEEDS = [0.78, 1.05, 0.9, 1.22, 0.84, 1.14, 0.96, 1.28];
const SPEED_SCALE = 0.0042;
export const FLOW_PATH_UNIT = 1000;
export const FLOW_GLOW_LEN = 128;
export const FLOW_TAIL_LEN = 88;
export const FLOW_HEAD_LEN = 26;

export function boxDistanceToPoint(box, px, py) {
 const dx = Math.max(box.x - px, 0, px - (box.x + box.width));
 const dy = Math.max(box.y - py, 0, py - (box.y + box.height));
 return Math.hypot(dx, dy);
}

export function computeTargetDraw(distance, radius, alpha, stagger) {
 if (alpha <= 0 || radius <= 0) return 0;
 const reach = radius * 1.2;
 const spatial = smootherstep(1 - distance / reach);
 const raw = spatial * alpha * 1.24 - stagger * 0.18;
 return smootherstep(Math.max(0, Math.min(1, raw)));
}

export function drawEaseRates(drawSpeed) {
 const t = Math.max(0, Math.min(1, (drawSpeed - 10) / 90));
 const curve = t * t;
 return {
  inEase: Number((0.035 + curve * 0.385).toFixed(4)),
  outEase: Number((0.025 + curve * 0.255).toFixed(4)),
 };
}

export function stepDrawProgress(current, target, ease, reducedMotion) {
 if (reducedMotion) return target;
 const next = current + (target - current) * ease;
 if (target === 0 && next < 0.008) return 0;
 if (target === 1 && next > 0.992) return 1;
 return Math.max(0, Math.min(1, next));
}

function isBackdropFill(el) {
 if (el.getAttribute('stroke') === 'none') return true;
 const fill = el.getAttribute('fill');
 return Boolean(fill && fill.startsWith('url(#') && !el.hasAttribute('stroke-width') && !el.hasAttribute('stroke-opacity'));
}

function applyItemStroke(item) {
 if (item.progress >= 0.995 && item.origDash !== null) {
  item.el.setAttribute('stroke-dasharray', item.origDash);
  if (item.origOffset === null) item.el.removeAttribute('stroke-dashoffset');
  else item.el.setAttribute('stroke-dashoffset', item.origOffset);
  return;
 }
 const len = item.length.toFixed(1);
 const offset = (item.length * (1 - item.progress)).toFixed(1);
 item.el.setAttribute('stroke-dasharray', `${len} ${len}`);
 item.el.setAttribute('stroke-dashoffset', offset);
}

export function collectDrawItems(container) {
 if (!container?.querySelectorAll) return [];
 const items = [];
 const nodes = container.querySelectorAll(DRAW_SELECTOR);
 nodes.forEach((node, index) => {
  if (typeof node.getTotalLength !== 'function' || typeof node.getBBox !== 'function') return;
  if (node.closest?.('defs, mask, pattern, clipPath') !== null) return;
  if (isBackdropFill(node)) return;
  let length = 0, box = null;
  try { length = node.getTotalLength(); box = node.getBBox(); } catch { return; }
  if (!Number.isFinite(length) || length < 1 || !box) return;
  const item = {
   el: node, length,
   box: { x: box.x, y: box.y, width: box.width, height: box.height },
   stagger: (index * 0.17) % 1,
   origDash: node.getAttribute('stroke-dasharray'),
   origOffset: node.getAttribute('stroke-dashoffset'),
   progress: 0,
  };
  applyItemStroke(item);
  items.push(item);
 });
 return items;
}

export function updateDrawItems(items, radius, drawSpeed, frame, reduced) {
 const forceClear = !frame.active && frame.alpha === 0;
 const { inEase, outEase } = drawEaseRates(drawSpeed);
 for (const item of items) {
  const dist = frame.hasPosition ? boxDistanceToPoint(item.box, frame.x, frame.y) : Infinity;
  const target = forceClear ? 0 : computeTargetDraw(dist, radius, frame.alpha, item.stagger);
  const ease = target > item.progress ? inEase : outEase;
  item.progress = forceClear ? 0 : stepDrawProgress(item.progress, target, ease, reduced);
  applyItemStroke(item);
 }
}

export function computePulseOffsets(phase, speed, offset, direction) {
 const travel = (phase * speed * SPEED_SCALE + offset) % 1;
 const pos = (travel + 1) % 1;
 const tailOffset = direction === 1 ? FLOW_PATH_UNIT - pos * FLOW_PATH_UNIT : pos * FLOW_PATH_UNIT;
 const headOffset = direction === 1 ? tailOffset - (FLOW_TAIL_LEN - FLOW_HEAD_LEN) : tailOffset;
 const haloShift = (FLOW_GLOW_LEN - FLOW_TAIL_LEN) * 0.35;
 const glowOffset = direction === 1 ? tailOffset + haloShift : tailOffset - haloShift;
 return { glowOffset, tailOffset, headOffset };
}

export function roundedRectPath(x, y, w, h, r) {
 const cr = Math.min(r, w / 2, h / 2);
 return `M ${x + cr} ${y} H ${x + w - cr} A ${cr} ${cr} 0 0 1 ${x + w} ${y + cr} V ${y + h - cr} A ${cr} ${cr} 0 0 1 ${x + w - cr} ${y + h} H ${x + cr} A ${cr} ${cr} 0 0 1 ${x} ${y + h - cr} V ${y + cr} A ${cr} ${cr} 0 0 1 ${x + cr} ${y} Z`;
}

export function buildDashboardFlowTracks(width, height, cellSize) {
 const data = buildFrontendData(width, height, cellSize);
 const paths = [];
 for (const card of data.cards) paths.push(roundedRectPath(card.x, card.y, card.width, card.height, card.radius));
 for (let i = 0; i < data.tracks.length; i += 2) {
  const track = data.tracks[i];
  if (track) paths.push(`M ${track.x + 0.5} 0 V ${height}`);
 }
 return paths.slice(0, 14).map((d, index) => ({
  d, speed: SPEEDS[index % SPEEDS.length] ?? 1, offset: (index * 0.37) % 1, direction: index % 2 === 0 ? 1 : -1,
 }));
}

export function buildFlowOverlay(doc, id, width, height, cellSize, strength) {
 const glowId = `${id}-flow-glow`, level = strength / 100;
 const tracks = buildDashboardFlowTracks(width, height, cellSize);
 const group = svgEl(doc, 'g', { class: 'hero-technical-grid-flow', fill: 'none', stroke: 'currentColor', 'stroke-linecap': 'round' });
 const defs = svgEl(doc, 'defs');
 const filter = svgEl(doc, 'filter', { id: glowId, filterUnits: 'userSpaceOnUse', x: 0, y: 0, width, height });
 filter.append(svgEl(doc, 'feGaussianBlur', { stdDeviation: 2.8 }));
 defs.append(filter);
 const glowDash = `${FLOW_GLOW_LEN} ${FLOW_PATH_UNIT - FLOW_GLOW_LEN}`;
 const tailDash = `${FLOW_TAIL_LEN} ${FLOW_PATH_UNIT - FLOW_TAIL_LEN}`;
 const headDash = `${FLOW_HEAD_LEN} ${FLOW_PATH_UNIT - FLOW_HEAD_LEN}`;
 const glowPass = svgEl(doc, 'g', { filter: `url(#${glowId})`, 'stroke-width': 3.6, 'stroke-opacity': (0.44 * level).toFixed(3) });
 const corePass = svgEl(doc, 'g', { 'stroke-width': 1.35 });
 const bindings = tracks.map(track => {
  const glow = svgEl(doc, 'path', { d: track.d, pathLength: FLOW_PATH_UNIT, 'stroke-dasharray': glowDash, 'stroke-dashoffset': '0' });
  const tail = svgEl(doc, 'path', { d: track.d, pathLength: FLOW_PATH_UNIT, 'stroke-opacity': (0.46 * level).toFixed(3), 'stroke-dasharray': tailDash, 'stroke-dashoffset': '0' });
  const head = svgEl(doc, 'path', { d: track.d, pathLength: FLOW_PATH_UNIT, 'stroke-width': 1.6, 'stroke-opacity': (0.94 * level).toFixed(3), 'stroke-dasharray': headDash, 'stroke-dashoffset': '0' });
  glowPass.append(glow);
  corePass.append(tail, head);
  return { track, glow, tail, head };
 });
 group.append(defs, glowPass, corePass);
 return { group, bindings };
}

export function updateFlowOverlay(bindings, phase, speed) {
 for (const { track, glow, tail, head } of bindings) {
  const { glowOffset, tailOffset, headOffset } = computePulseOffsets(phase, speed * track.speed, track.offset, track.direction);
  glow.setAttribute('stroke-dashoffset', glowOffset.toFixed(1));
  tail.setAttribute('stroke-dashoffset', tailOffset.toFixed(1));
  head.setAttribute('stroke-dashoffset', headOffset.toFixed(1));
 }
}
