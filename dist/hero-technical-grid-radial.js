// Soft dashboard wireframe with sparklines, bars, radar web and segmented donuts (Premlab WireframeRadialLayer).
import {buildFrontendData} from './hero-technical-grid-geometry.js';
import {svgEl} from './hero-technical-grid-svg.js';

const KPI_DONUT = [
 { start: 2, end: 146, opacity: 0.34, hatched: true },
 { start: 150, end: 256, opacity: 0.24, hatched: false },
 { start: 260, end: 358, opacity: 0.16, hatched: false },
];
const HERO_DONUT = [
 { start: 2, end: 112, opacity: 0.34, hatched: true },
 { start: 116, end: 204, opacity: 0.26, hatched: false },
 { start: 208, end: 286, opacity: 0.32, hatched: true },
 { start: 290, end: 358, opacity: 0.18, hatched: false },
];
const RADAR_DATA = [0.84, 0.56, 0.78, 0.44, 0.9, 0.64];
const RADAR_UNIT = [1, 1, 1, 1, 1, 1];
const SPARK_POINTS = [0.68, 0.52, 0.62, 0.34, 0.44, 0.22, 0.3];
const MINI_BARS = [0.34, 0.62, 0.46, 0.82, 0.58];
const SOFT_BARS = [0.28, 0.48, 0.36, 0.56, 0.22, 0.78, 0.46, 0.62];
const HATCH_STEP = 6;

export function donutSectorPath(cx, cy, rInner, rOuter, startDeg, endDeg) {
 const rad = Math.PI / 180;
 const a0 = (startDeg - 90) * rad, a1 = (endDeg - 90) * rad;
 const large = endDeg - startDeg > 180 ? 1 : 0;
 const ox0 = (cx + Math.cos(a0) * rOuter).toFixed(1), oy0 = (cy + Math.sin(a0) * rOuter).toFixed(1);
 const ox1 = (cx + Math.cos(a1) * rOuter).toFixed(1), oy1 = (cy + Math.sin(a1) * rOuter).toFixed(1);
 const ix1 = (cx + Math.cos(a1) * rInner).toFixed(1), iy1 = (cy + Math.sin(a1) * rInner).toFixed(1);
 const ix0 = (cx + Math.cos(a0) * rInner).toFixed(1), iy0 = (cy + Math.sin(a0) * rInner).toFixed(1);
 return `M ${ox0} ${oy0} A ${rOuter.toFixed(1)} ${rOuter.toFixed(1)} 0 ${large} 1 ${ox1} ${oy1} L ${ix1} ${iy1} A ${rInner.toFixed(1)} ${rInner.toFixed(1)} 0 ${large} 0 ${ix0} ${iy0} Z`;
}

export function radarPolygonPath(cx, cy, radius, ratios) {
 const step = (Math.PI * 2) / Math.max(3, ratios.length);
 return `${ratios.map((ratio, idx) => {
  const angle = idx * step - Math.PI / 2;
  return `${idx === 0 ? 'M' : 'L'} ${(cx + Math.cos(angle) * radius * ratio).toFixed(1)} ${(cy + Math.sin(angle) * radius * ratio).toFixed(1)}`;
 }).join(' ')} Z`;
}

function segmentedDonut(doc, cx, cy, rOuter, slices, hatchId) {
 const rInner = Math.max(4, rOuter * 0.54);
 const g = svgEl(doc, 'g', { stroke: 'currentColor', 'stroke-width': 0.9 });
 for (const s of slices) {
  g.append(svgEl(doc, 'path', { d: donutSectorPath(cx, cy, rInner, rOuter, s.start, s.end), fill: s.hatched ? `url(#${hatchId})` : 'none', 'stroke-opacity': s.opacity }));
 }
 return g;
}

function spiderChartCard(doc, ix, iy, iw, ih, hatchId) {
 const r = Math.max(22, Math.min(46, Math.floor(Math.min(iw * 0.36, ih * 0.29))));
 const cx = ix + Math.round(iw / 2), cy = iy + 26 + r;
 const rowsY = cy + r + 22, rowCount = Math.max(0, Math.min(3, Math.floor((iy + ih - rowsY) / 20)));
 const step = (Math.PI * 2) / RADAR_DATA.length;
 const g = svgEl(doc, 'g', { fill: 'none', stroke: 'currentColor' });
 g.append(svgEl(doc, 'line', { x1: ix, y1: iy + 5, x2: ix + Math.min(54, iw * 0.42), y2: iy + 5, 'stroke-width': 1, 'stroke-opacity': 0.24, 'stroke-linecap': 'round' }));
 for (const scale of [0.38, 0.7, 1]) {
  g.append(svgEl(doc, 'path', { d: radarPolygonPath(cx, cy, r * scale, RADAR_UNIT), 'stroke-width': 0.75, 'stroke-opacity': 0.14 }));
 }
 RADAR_DATA.forEach((ratio, idx) => {
  const angle = idx * step - Math.PI / 2;
  g.append(svgEl(doc, 'line', { x1: cx, y1: cy, x2: cx + Math.cos(angle) * r, y2: cy + Math.sin(angle) * r, 'stroke-width': 0.75, 'stroke-opacity': 0.14 }));
  g.append(svgEl(doc, 'circle', { cx: cx + Math.cos(angle) * r * ratio, cy: cy + Math.sin(angle) * r * ratio, r: 2, 'stroke-width': 0.85, 'stroke-opacity': 0.34 }));
 });
 g.append(svgEl(doc, 'path', { d: radarPolygonPath(cx, cy, r, RADAR_DATA), fill: `url(#${hatchId})`, 'stroke-width': 1, 'stroke-opacity': 0.34 }));
 for (let idx = 0; idx < rowCount; idx += 1) {
  g.append(svgEl(doc, 'line', { x1: ix, y1: rowsY + idx * 20, x2: ix + Math.round(iw * (0.44 + (idx % 2) * 0.24)), y2: rowsY + idx * 20, 'stroke-width': 1, 'stroke-opacity': 0.18, 'stroke-linecap': 'round' }));
 }
 return g;
}

function kpiVisual(doc, idx, plotX, iy, plotW, plotH, ih, hatchId) {
 const g = svgEl(doc, 'g');
 if (idx === 0) {
  const d = SPARK_POINTS.map((y, i) => `${i === 0 ? 'M' : 'L'} ${(plotX + (i / (SPARK_POINTS.length - 1)) * plotW).toFixed(1)} ${(iy + 8 + y * plotH).toFixed(1)}`).join(' ');
  g.append(svgEl(doc, 'path', { d, 'stroke-width': 1.1, 'stroke-opacity': 0.34, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  g.append(svgEl(doc, 'circle', { cx: plotX + plotW, cy: iy + 8 + SPARK_POINTS[SPARK_POINTS.length - 1] * plotH, r: 2.2, 'stroke-width': 1, 'stroke-opacity': 0.42 }));
  return g;
 }
 if (idx === 1) {
  const barW = Math.max(5, Math.floor((plotW - 16) / MINI_BARS.length));
  MINI_BARS.forEach((ratio, i) => {
   const h = Math.max(6, Math.round(plotH * ratio));
   g.append(svgEl(doc, 'rect', { x: plotX + i * (barW + 4), y: iy + ih - 2 - h, width: barW, height: h, rx: 1.5, fill: i === 3 ? `url(#${hatchId})` : 'none', 'stroke-width': 0.85, 'stroke-opacity': 0.28 }));
  });
  return g;
 }
 if (idx === 2) {
  const rOuter = Math.max(12, Math.min(22, Math.floor(Math.min(ih * 0.42, plotW * 0.42))));
  return segmentedDonut(doc, plotX + plotW - rOuter - 2, iy + Math.round(ih * 0.5), rOuter, KPI_DONUT, hatchId);
 }
 const y = iy + Math.round(ih * 0.44);
 g.append(svgEl(doc, 'rect', { x: plotX, y, width: Math.round(plotW * 0.44), height: 7, rx: 1.5, fill: `url(#${hatchId})`, 'stroke-width': 0.85, 'stroke-opacity': 0.3 }));
 g.append(svgEl(doc, 'rect', { x: plotX + Math.round(plotW * 0.48), y, width: Math.round(plotW * 0.3), height: 7, rx: 1.5, 'stroke-width': 0.85, 'stroke-opacity': 0.22 }));
 g.append(svgEl(doc, 'rect', { x: plotX + Math.round(plotW * 0.82), y, width: Math.round(plotW * 0.18), height: 7, rx: 1.5, 'stroke-width': 0.85, 'stroke-opacity': 0.16 }));
 return g;
}

function mixedKpiCard(doc, card, ix, iy, iw, ih, hatchId) {
 const idx = Number(card.id.split('-')[1] ?? 0) % 4;
 const plotW = Math.min(62, Math.floor(iw * 0.42));
 const g = svgEl(doc, 'g', { fill: 'none', stroke: 'currentColor' });
 g.append(svgEl(doc, 'line', { x1: ix, y1: iy + 6, x2: ix + Math.min(42, iw * 0.32), y2: iy + 6, 'stroke-width': 1, 'stroke-opacity': 0.24, 'stroke-linecap': 'round' }));
 g.append(svgEl(doc, 'rect', { x: ix, y: iy + 15, width: Math.min(48, Math.round(iw * 0.36)), height: 7, rx: 3.5, 'stroke-width': 0.85, 'stroke-opacity': 0.26 }));
 g.append(svgEl(doc, 'line', { x1: ix, y1: iy + ih - 4, x2: ix + Math.min(34, iw * 0.28), y2: iy + ih - 4, 'stroke-width': 1, 'stroke-opacity': 0.16, 'stroke-linecap': 'round' }));
 g.append(kpiVisual(doc, idx, ix + iw - plotW, iy, plotW, Math.max(18, ih - 12), ih, hatchId));
 return g;
}

function softTooltipBars(doc, ix, iy, iw, ih, hatchId) {
 const topY = iy + 22, bottomY = iy + ih - 12, plotH = Math.max(20, bottomY - topY), gap = 10;
 const count = Math.min(SOFT_BARS.length, Math.max(5, Math.floor((iw + gap) / 30)));
 const barW = Math.max(7, Math.floor((iw - gap * (count - 1)) / count));
 const tipX = ix + Math.round(iw * 0.56), tipY = topY + Math.round(plotH * 0.22);
 const g = svgEl(doc, 'g', { fill: 'none', stroke: 'currentColor' });
 g.append(svgEl(doc, 'line', { x1: ix, y1: iy + 6, x2: ix + Math.min(56, iw * 0.24), y2: iy + 6, 'stroke-width': 1, 'stroke-opacity': 0.22, 'stroke-linecap': 'round' }));
 g.append(svgEl(doc, 'line', { x1: ix, y1: bottomY, x2: ix + iw, y2: bottomY, 'stroke-width': 1, 'stroke-opacity': 0.18 }));
 for (let idx = 0; idx < count; idx += 1) {
  const h = Math.round(plotH * SOFT_BARS[idx]);
  g.append(svgEl(doc, 'rect', { x: ix + idx * (barW + gap), y: bottomY - h, width: barW, height: h, rx: 2, fill: idx === 5 ? `url(#${hatchId})` : 'none', 'stroke-width': 0.85, 'stroke-opacity': idx === 5 ? 0.3 : 0.2 }));
 }
 g.append(svgEl(doc, 'rect', { x: tipX, y: tipY, width: 44, height: 18, rx: 3, 'stroke-width': 0.9, 'stroke-opacity': 0.32 }));
 g.append(svgEl(doc, 'line', { x1: tipX + 6, y1: tipY + 7, x2: tipX + 34, y2: tipY + 7, 'stroke-width': 0.9, 'stroke-opacity': 0.28, 'stroke-linecap': 'round' }));
 g.append(svgEl(doc, 'line', { x1: tipX + 6, y1: tipY + 12, x2: tipX + 24, y2: tipY + 12, 'stroke-width': 0.9, 'stroke-opacity': 0.2, 'stroke-linecap': 'round' }));
 return g;
}

function radialCardInterior(doc, card, hatchId) {
 const ix = card.x + card.padding, iy = card.y + card.padding;
 const iw = Math.max(0, card.width - card.padding * 2), ih = Math.max(0, card.height - card.padding * 2);
 if (card.kind === 'kpi') return mixedKpiCard(doc, card, ix, iy, iw, ih, hatchId);
 if (card.kind === 'feed') return spiderChartCard(doc, ix, iy, iw, ih, hatchId);
 if (card.kind === 'chart') return softTooltipBars(doc, ix, iy, iw, ih, hatchId);
 if (card.kind === 'topbar') {
  const midY = iy + Math.round(ih / 2);
  const g = svgEl(doc, 'g', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1 });
  g.append(svgEl(doc, 'line', { x1: ix, y1: midY, x2: ix + 58, y2: midY, 'stroke-opacity': 0.24, 'stroke-linecap': 'round' }));
  g.append(svgEl(doc, 'rect', { x: ix + iw - 74, y: iy + 3, width: 72, height: Math.max(10, ih - 6), rx: 4, 'stroke-opacity': 0.18 }));
  return g;
 }
 const rows = Math.max(2, Math.min(card.kind === 'table' ? 3 : 5, Math.floor((ih - 16) / 26)));
 const g = svgEl(doc, 'g', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1, 'stroke-opacity': 0.16 });
 for (let idx = 0; idx < rows; idx += 1) {
  g.append(svgEl(doc, 'line', { x1: ix, y1: iy + 18 + idx * 24, x2: ix + Math.round(iw * 0.65), y2: iy + 18 + idx * 24, 'stroke-linecap': 'round' }));
 }
 if (card.kind === 'sidebar' && ih >= 220) g.append(segmentedDonut(doc, ix + Math.round(iw / 2), iy + ih - 38, 26, HERO_DONUT, hatchId));
 return g;
}

export function buildWireframeRadialLayer(doc, id, width, height, cellSize) {
 const hatchId = `${id}-donut-hatch`, data = buildFrontendData(width, height, cellSize);
 const layer = svgEl(doc, 'g', { class: 'hero-technical-grid-ink', fill: 'none', stroke: 'currentColor' });
 const defs = svgEl(doc, 'defs');
 const hatch = svgEl(doc, 'pattern', { id: hatchId, width: HATCH_STEP, height: HATCH_STEP, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
 hatch.append(svgEl(doc, 'line', { x1: 0, y1: 0, x2: 0, y2: HATCH_STEP, stroke: 'currentColor', 'stroke-width': 0.85, 'stroke-opacity': 0.16 }));
 defs.append(hatch);
 layer.append(defs);
 for (const track of data.tracks) {
  layer.append(svgEl(doc, 'line', { x1: track.x + 0.5, y1: 0, x2: track.x + 0.5, y2: height, 'stroke-width': 1, 'stroke-opacity': 0.07 }));
 }
 for (const card of data.cards) {
  const g = svgEl(doc, 'g');
  g.append(svgEl(doc, 'rect', { x: card.x, y: card.y, width: card.width, height: card.height, rx: card.radius, 'stroke-width': 0.9, 'stroke-opacity': 0.22 }));
  g.append(radialCardInterior(doc, card, hatchId));
  layer.append(g);
 }
 return layer;
}
