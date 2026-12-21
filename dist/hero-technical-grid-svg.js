// SVG builders for the home hero technical drafting grid (Premlab frontend + plasmatic mask).
import {buildFrontendData} from './hero-technical-grid-geometry.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const HATCH_STEP = 8;
const DISPLACEMENT_RATIO = 0.36;
const PLASMA_BLUR = 14;
const LOBE_COUNT = 4;

export function svgEl(doc, tag, attrs = {}, text = null) {
 const node = doc.createElementNS(SVG_NS, tag);
 for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
 if (text !== null) node.textContent = text;
 return node;
}

function appendStackedRowLines(doc, group, ix, iy, iw, ih, maxRows) {
 const count = Math.min(maxRows, Math.max(2, Math.floor((ih - 18) / 26)));
 const rows = svgEl(doc, 'g', { stroke: 'currentColor', fill: 'none', 'stroke-width': 1, 'stroke-opacity': 0.28 });
 for (let idx = 0; idx < count; idx += 1) {
  const y = iy + 20 + idx * 24;
  const attrs = { x1: ix, y1: y, x2: ix + iw, y2: y };
  if (idx > 0) attrs['stroke-dasharray'] = '2 4';
  rows.append(svgEl(doc, 'line', attrs));
 }
 group.append(rows);
}

function appendCardWireDetail(doc, group, card) {
 const ix = card.x + card.padding, iy = card.y + card.padding;
 const iw = Math.max(0, card.width - card.padding * 2), ih = Math.max(0, card.height - card.padding * 2);
 if (card.kind === 'topbar') {
  const bar = svgEl(doc, 'g', { stroke: 'currentColor', fill: 'none', 'stroke-width': 1, 'stroke-opacity': 0.34 });
  const h = Math.max(12, ih - 4);
  bar.append(svgEl(doc, 'rect', { x: ix + iw - 116, y: iy + 2, width: 72, height: h, rx: 4, 'stroke-dasharray': '2 3' }));
  bar.append(svgEl(doc, 'rect', { x: ix + iw - 36, y: iy + 2, width: 34, height: h, rx: 4 }));
  group.append(bar);
  return;
 }
 if (card.kind === 'sidebar' || card.kind === 'feed' || card.kind === 'table') {
  appendStackedRowLines(doc, group, ix, iy, iw, ih, card.kind === 'table' ? 3 : 6);
  return;
 }
 if (card.kind === 'chart') {
  const baseY = iy + ih - 8, midY = iy + Math.round(ih * 0.56), topY = iy + Math.round(ih * 0.28);
  const path = `M ${ix} ${baseY} L ${ix + iw * 0.22} ${midY} L ${ix + iw * 0.48} ${midY + 14} L ${ix + iw * 0.74} ${topY} L ${ix + iw} ${midY - 8}`;
  const chart = svgEl(doc, 'g', { stroke: 'currentColor', fill: 'none', 'stroke-width': 1 });
  chart.append(svgEl(doc, 'line', { x1: ix, y1: baseY, x2: ix + iw, y2: baseY, 'stroke-opacity': 0.3 }));
  chart.append(svgEl(doc, 'line', { x1: ix, y1: midY, x2: ix + iw, y2: midY, 'stroke-opacity': 0.18, 'stroke-dasharray': '3 4' }));
  chart.append(svgEl(doc, 'path', { d: path, 'stroke-opacity': 0.5 }));
  group.append(chart);
  return;
 }
 const kpi = svgEl(doc, 'g', { stroke: 'currentColor', fill: 'none', 'stroke-width': 1, 'stroke-opacity': 0.34 });
 kpi.append(svgEl(doc, 'rect', { x: ix, y: iy + Math.max(16, ih - 14), width: Math.round(iw * 0.62), height: 6, rx: 2 }));
 group.append(kpi);
}

function buildDashboardCardNode(doc, card, hatchId) {
 const ix = card.x + card.padding, iy = card.y + card.padding;
 const iw = Math.max(0, card.width - card.padding * 2), ih = Math.max(0, card.height - card.padding * 2);
 const root = svgEl(doc, 'g');
 const ink = svgEl(doc, 'g', { class: 'hero-technical-grid-ink' });
 ink.append(svgEl(doc, 'rect', { x: card.x, y: card.y, width: card.width, height: card.height, rx: card.radius, fill: `url(#${hatchId})`, stroke: 'currentColor', 'stroke-width': 1, 'stroke-opacity': 0.38 }));
 ink.append(svgEl(doc, 'rect', { x: ix, y: iy, width: iw, height: ih, fill: 'none', stroke: 'currentColor', 'stroke-width': 1, 'stroke-opacity': 0.24, 'stroke-dasharray': '3 4' }));
 appendCardWireDetail(doc, ink, card);
 ink.append(svgEl(doc, 'text', { x: ix + 2, y: iy + 10, fill: 'currentColor', 'fill-opacity': 0.68, class: 'hero-technical-grid-label' }, card.tag));
 if (card.width >= 150) ink.append(svgEl(doc, 'text', { x: card.x + card.width - 8, y: card.y - 5, 'text-anchor': 'end', fill: 'currentColor', 'fill-opacity': 0.5, class: 'hero-technical-grid-label' }, card.meta));
 root.append(ink);
 if (card.kind === 'chart' || card.kind === 'topbar') {
  const accent = svgEl(doc, 'g', { class: 'hero-technical-grid-accent' });
  accent.append(svgEl(doc, 'circle', { cx: card.x + card.radius, cy: card.y + card.radius, r: card.radius, fill: 'none', stroke: 'currentColor', 'stroke-width': 1, 'stroke-opacity': 0.56, 'stroke-dasharray': '2 3' }));
  accent.append(svgEl(doc, 'line', { x1: card.x, y1: card.y + card.height / 2, x2: ix, y2: card.y + card.height / 2, stroke: 'currentColor', 'stroke-width': 1.25, 'stroke-opacity': 0.68 }));
  root.append(accent);
 }
 return root;
}

function buildPatternDefs(doc, hatchId, remGridId) {
 const defs = svgEl(doc, 'defs', { class: 'hero-technical-grid-tone' });
 const hatch = svgEl(doc, 'pattern', { id: hatchId, width: HATCH_STEP, height: HATCH_STEP, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
 hatch.append(svgEl(doc, 'line', { x1: 0, y1: 0, x2: 0, y2: HATCH_STEP, stroke: 'currentColor', 'stroke-width': 1, 'stroke-opacity': 0.12 }));
 const remPat = svgEl(doc, 'pattern', { id: remGridId, width: 16, height: 16, patternUnits: 'userSpaceOnUse' });
 remPat.append(svgEl(doc, 'circle', { cx: 0.5, cy: 0.5, r: 0.75, fill: 'currentColor', 'fill-opacity': 0.16 }));
 defs.append(hatch, remPat);
 return defs;
}

function buildTracksGroups(doc, tracks, height, hatchId) {
 const tone = svgEl(doc, 'g', { class: 'hero-technical-grid-tone' });
 const ink = svgEl(doc, 'g', { class: 'hero-technical-grid-ink' });
 tracks.forEach((track, index) => {
  tone.append(svgEl(doc, 'line', { x1: track.x + 0.5, y1: 0, x2: track.x + 0.5, y2: height, stroke: 'currentColor', 'stroke-width': 1, 'stroke-opacity': 0.18 }));
  tone.append(svgEl(doc, 'line', { x1: track.gapX + 0.5, y1: 0, x2: track.gapX + 0.5, y2: height, stroke: 'currentColor', 'stroke-width': 1, 'stroke-opacity': 0.18 }));
  if (index < tracks.length - 1) tone.append(svgEl(doc, 'rect', { x: track.gapX, y: 0, width: track.gapWidth, height, fill: `url(#${hatchId})` }));
  ink.append(svgEl(doc, 'text', { x: track.x + 5, y: 14, fill: 'currentColor', 'fill-opacity': 0.55, class: 'hero-technical-grid-label' }, track.label));
 });
 return [tone, ink];
}

export function buildFrontendLayer(doc, id, width, height, cellSize) {
 const hatchId = `${id}-hatch`, remGridId = `${id}-rem`, data = buildFrontendData(width, height, cellSize);
 const layer = svgEl(doc, 'g');
 const bg = svgEl(doc, 'g', { class: 'hero-technical-grid-tone' });
 bg.append(svgEl(doc, 'rect', { width, height, fill: `url(#${remGridId})` }));
 layer.append(buildPatternDefs(doc, hatchId, remGridId), bg, ...buildTracksGroups(doc, data.tracks, height, hatchId));
 for (const card of data.cards) layer.append(buildDashboardCardNode(doc, card, hatchId));
 const labels = svgEl(doc, 'g', { class: 'hero-technical-grid-ink' });
 for (const item of data.labels) labels.append(svgEl(doc, 'text', { x: item.x, y: item.y, fill: 'currentColor', 'fill-opacity': 0.62, class: 'hero-technical-grid-label' }, item.text));
 const ruler = svgEl(doc, 'g', { class: 'hero-technical-grid-ink' });
 for (const tick of data.remTicks) {
  ruler.append(svgEl(doc, 'line', { x1: 0, y1: tick.pos, x2: tick.length, y2: tick.pos, stroke: 'currentColor', 'stroke-width': 1, 'stroke-opacity': tick.major ? 0.54 : 0.24 }));
  if (tick.label) ruler.append(svgEl(doc, 'text', { x: 13, y: tick.pos + 3, fill: 'currentColor', 'fill-opacity': 0.58, class: 'hero-technical-grid-label' }, tick.label));
 }
 layer.append(labels, ruler);
 return layer;
}

export function buildPlasmaticDefs(doc, maskId, width, height, radius) {
 const gradId = `${maskId}-plasma-grad`, filterId = `${maskId}-plasma-filter`;
 const defs = svgEl(doc, 'defs');
 const grad = svgEl(doc, 'radialGradient', { id: gradId });
 for (const [offset, opacity] of [['0%', 0.86], ['28%', 0.46], ['54%', 0.14], ['78%', 0.03], ['100%', 0]]) {
  grad.append(svgEl(doc, 'stop', { offset, 'stop-color': 'white', 'stop-opacity': opacity }));
 }
 const filter = svgEl(doc, 'filter', { id: filterId, filterUnits: 'userSpaceOnUse', x: 0, y: 0, width, height });
 filter.append(svgEl(doc, 'feTurbulence', { type: 'fractalNoise', baseFrequency: '0.011 0.013', numOctaves: 2, seed: 7, result: 'noise' }));
 filter.append(svgEl(doc, 'feDisplacementMap', { in: 'SourceGraphic', in2: 'noise', scale: Math.round(radius * DISPLACEMENT_RATIO), xChannelSelector: 'R', yChannelSelector: 'G', result: 'warped' }));
 filter.append(svgEl(doc, 'feGaussianBlur', { in: 'warped', stdDeviation: PLASMA_BLUR }));
 const mask = svgEl(doc, 'mask', { id: maskId, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width, height });
 mask.append(svgEl(doc, 'rect', { width, height, fill: 'black' }));
 const lobeGroup = svgEl(doc, 'g', { filter: `url(#${filterId})` });
 const lobes = Array.from({ length: LOBE_COUNT }, () => {
  const ellipse = svgEl(doc, 'ellipse', { cx: 0, cy: 0, rx: 0, ry: 0, fill: `url(#${gradId})`, 'fill-opacity': 0 });
  lobeGroup.append(ellipse);
  return ellipse;
 });
 mask.append(lobeGroup);
 defs.append(grad, filter, mask);
 return { defs, lobes };
}

export function updatePlasmaLobes(lobeNodes, specs) {
 for (let i = 0; i < lobeNodes.length; i += 1) {
  const node = lobeNodes[i], lobe = specs[i];
  node.setAttribute('cx', lobe.cx.toFixed(1));
  node.setAttribute('cy', lobe.cy.toFixed(1));
  node.setAttribute('rx', lobe.rx.toFixed(1));
  node.setAttribute('ry', lobe.ry.toFixed(1));
  node.setAttribute('fill-opacity', String(lobe.opacity));
 }
}
