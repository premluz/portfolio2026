// Pure monochrome line wireframe layer (ported from Premlab WireframeLayer.tsx + WireframeMocks.tsx).
import {buildFrontendData} from './hero-technical-grid-geometry.js';
import {svgEl} from './hero-technical-grid-svg.js';

const CHART_HATCH_STEP = 6;
const BAR_RATIOS = [0.34, 0.56, 0.42, 0.78, 0.64, 0.92, 0.71, 0.85, 0.58, 0.74];
const MINI_BARS = [0.38, 0.62, 0.5, 0.84, 0.68, 0.92];
const NAV_WIDTHS = [0.58, 0.46, 0.66, 0.52, 0.42];
const FEED_WIDTHS = [0.46, 0.54, 0.38, 0.48];
const TABLE_WIDTHS = [
 [0.64, 0.48, 0.36, 0.3],
 [0.54, 0.52, 0.4, 0.3],
 [0.6, 0.44, 0.34, 0.3],
];

function wireTextLine(doc, x, y, width, height = 0, opacity = 0.34) {
 const w = Math.max(8, Math.round(width));
 if (height > 0) {
  return svgEl(doc, 'rect', { x, y, width: w, height, rx: height / 2, fill: 'none', stroke: 'currentColor', 'stroke-width': 1, 'stroke-opacity': opacity });
 }
 return svgEl(doc, 'line', { x1: x, y1: y, x2: x + w, y2: y, stroke: 'currentColor', 'stroke-width': 1, 'stroke-opacity': opacity, 'stroke-linecap': 'round' });
}

function radialMeterMock(doc, cx, cy, r, ratio, showCaption) {
 const circumference = 2 * Math.PI * r;
 const dash = `${(circumference * ratio).toFixed(1)} ${circumference.toFixed(1)}`;
 const g = svgEl(doc, 'g', { fill: 'none', stroke: 'currentColor' });
 g.append(svgEl(doc, 'circle', { cx, cy, r, 'stroke-width': 1, 'stroke-opacity': 0.22 }));
 g.append(svgEl(doc, 'circle', { cx, cy, r, 'stroke-width': 1.75, 'stroke-opacity': 0.62, 'stroke-dasharray': dash, 'stroke-linecap': 'round', transform: `rotate(-90 ${cx} ${cy})` }));
 g.append(svgEl(doc, 'circle', { cx, cy, r: Math.max(4, Math.round(r * 0.42)), 'stroke-width': 0.75, 'stroke-opacity': 0.18, 'stroke-dasharray': '2 3' }));
 g.append(wireTextLine(doc, cx - Math.round(r * 0.32), cy, r * 0.64, 0, 0.48));
 if (showCaption) g.append(wireTextLine(doc, cx - Math.round(r * 0.55), cy + r + 10, r * 1.1, 0, 0.32));
 return g;
}

function topbarMock(doc, ix, iy, iw, ih) {
 const pillH = Math.max(12, ih - 4), midY = iy + Math.round(ih / 2);
 const g = svgEl(doc, 'g', { stroke: 'currentColor', fill: 'none', 'stroke-width': 1 });
 g.append(svgEl(doc, 'circle', { cx: ix + 6, cy: midY, r: 4, 'stroke-opacity': 0.38 }));
 g.append(svgEl(doc, 'line', { x1: ix + 18, y1: midY, x2: ix + 74, y2: midY, 'stroke-opacity': 0.38, 'stroke-linecap': 'round' }));
 g.append(svgEl(doc, 'line', { x1: ix + 86, y1: midY, x2: ix + 122, y2: midY, 'stroke-opacity': 0.22, 'stroke-linecap': 'round' }));
 g.append(svgEl(doc, 'rect', { x: ix + iw - 108, y: iy + 2, width: 68, height: pillH, rx: 4, 'stroke-opacity': 0.28 }));
 g.append(svgEl(doc, 'line', { x1: ix + iw - 98, y1: midY, x2: ix + iw - 66, y2: midY, 'stroke-opacity': 0.24, 'stroke-linecap': 'round' }));
 g.append(svgEl(doc, 'rect', { x: ix + iw - 32, y: iy + 2, width: 30, height: pillH, rx: 4, 'stroke-opacity': 0.28 }));
 return g;
}

function barChartMock(doc, ix, iy, iw, ih, hatchId) {
 const topY = iy + 22, bottomY = iy + ih - 12, plotH = Math.max(24, bottomY - topY), gap = 8;
 const count = Math.min(BAR_RATIOS.length, Math.max(5, Math.floor((iw + gap) / 26)));
 const barW = Math.max(8, Math.floor((iw - gap * (count - 1)) / count));
 const midY = topY + Math.round(plotH * 0.5);
 const g = svgEl(doc, 'g', { stroke: 'currentColor' });
 g.append(wireTextLine(doc, ix, iy + 4, Math.min(72, iw * 0.24), 5, 0.4));
 g.append(wireTextLine(doc, ix + iw - 56, iy + 6, 56, 0, 0.26));
 g.append(svgEl(doc, 'line', { x1: ix, y1: bottomY, x2: ix + iw, y2: bottomY, fill: 'none', 'stroke-width': 1, 'stroke-opacity': 0.32 }));
 g.append(svgEl(doc, 'line', { x1: ix, y1: midY, x2: ix + iw, y2: midY, fill: 'none', 'stroke-width': 1, 'stroke-opacity': 0.16, 'stroke-dasharray': '2 4' }));
 for (let idx = 0; idx < count; idx += 1) {
  const ratio = BAR_RATIOS[idx], h = Math.round(plotH * ratio), x = ix + idx * (barW + gap), isPeak = ratio >= 0.9;
  g.append(svgEl(doc, 'rect', { x, y: bottomY - h, width: barW, height: h, rx: 2, fill: `url(#${hatchId})`, 'stroke-width': isPeak ? 1.25 : 1, 'stroke-opacity': isPeak ? 0.62 : 0.36 }));
 }
 g.append(wireTextLine(doc, ix, bottomY + 8, 22, 0, 0.26));
 g.append(wireTextLine(doc, ix + iw - 22, bottomY + 8, 22, 0, 0.26));
 return g;
}

function kpiMock(doc, card, ix, iy, iw, ih, hatchId) {
 const index = Number(card.id.split('-')[1] ?? 0);
 const showRadial = index === 2 && ih >= 48 && iw >= 110;
 const barAreaW = Math.min(54, Math.floor(iw * 0.38)), barX = ix + iw - barAreaW, barBaseY = iy + ih - 2;
 const g = svgEl(doc, 'g', { stroke: 'currentColor' });
 g.append(wireTextLine(doc, ix, iy + 2, Math.min(46, iw * 0.34), 0, 0.32));
 g.append(wireTextLine(doc, ix, iy + 12, Math.min(58, iw * 0.42), 8, 0.48));
 g.append(wireTextLine(doc, ix, iy + 28, Math.min(40, iw * 0.3), 0, 0.26));
 if (showRadial) {
  g.append(radialMeterMock(doc, ix + iw - 20, iy + Math.round(ih * 0.52), 15, 0.78, false));
 } else {
  const bars = svgEl(doc, 'g');
  const w = Math.max(4, Math.floor((barAreaW - 15) / MINI_BARS.length));
  MINI_BARS.forEach((ratio, idx) => {
   const h = Math.max(6, Math.round(24 * ratio));
   bars.append(svgEl(doc, 'rect', { x: barX + idx * (w + 3), y: barBaseY - h, width: w, height: h, rx: 1, fill: `url(#${hatchId})`, 'stroke-opacity': 0.38, 'stroke-width': 0.85 }));
  });
  g.append(bars);
 }
 return g;
}

function feedMock(doc, ix, iy, iw, ih) {
 const r = Math.min(34, Math.max(20, Math.floor(Math.min(iw * 0.28, ih * 0.22))));
 const meterCy = iy + 20 + r, rowsY = meterCy + r + 26, visibleRows = Math.max(0, Math.floor((iy + ih - rowsY) / 20));
 const g = svgEl(doc, 'g', { stroke: 'currentColor' });
 g.append(wireTextLine(doc, ix, iy + 4, Math.min(54, iw * 0.38), 5, 0.38));
 g.append(radialMeterMock(doc, ix + Math.round(iw / 2), meterCy, r, 0.74, true));
 for (let idx = 0; idx < Math.min(FEED_WIDTHS.length, visibleRows); idx += 1) {
  const y = rowsY + idx * 20;
  g.append(svgEl(doc, 'line', { x1: ix, y1: y - 10, x2: ix + iw, y2: y - 10, fill: 'none', 'stroke-width': 1, 'stroke-opacity': 0.14 }));
  g.append(wireTextLine(doc, ix, y, iw * FEED_WIDTHS[idx], 0, 0.34));
  g.append(wireTextLine(doc, ix + iw - 22, y, 22, 0, 0.44));
 }
 return g;
}

function sidebarMock(doc, ix, iy, iw, ih) {
 const g = svgEl(doc, 'g', { stroke: 'currentColor', fill: 'none' });
 g.append(wireTextLine(doc, ix, iy + 4, Math.min(62, iw * 0.48), 5, 0.4));
 NAV_WIDTHS.forEach((ratio, idx) => {
  const y = iy + 26 + idx * 22;
  g.append(svgEl(doc, 'circle', { cx: ix + 4, cy: y, r: 2.5, 'stroke-width': 1, 'stroke-opacity': idx === 0 ? 0.56 : 0.26 }));
  g.append(wireTextLine(doc, ix + 14, y, (iw - 18) * ratio, 0, idx === 0 ? 0.5 : 0.28));
 });
 if (ih >= 220) g.append(radialMeterMock(doc, ix + Math.round(iw / 2), iy + ih - 38, 22, 0.68, true));
 return g;
}

function tableMock(doc, ix, iy, iw, ih) {
 const colW = Math.floor(iw / 4), rows = Math.max(1, Math.min(TABLE_WIDTHS.length, Math.floor((ih - 22) / 18)));
 const g = svgEl(doc, 'g', { stroke: 'currentColor', fill: 'none' });
 for (let c = 0; c < 4; c += 1) g.append(wireTextLine(doc, ix + c * colW, iy + 6, colW * 0.42, 0, 0.4));
 g.append(svgEl(doc, 'line', { x1: ix, y1: iy + 16, x2: ix + iw, y2: iy + 16, 'stroke-width': 1, 'stroke-opacity': 0.22 }));
 for (let r = 0; r < rows; r += 1) {
  TABLE_WIDTHS[r].forEach((ratio, c) => g.append(wireTextLine(doc, ix + c * colW, iy + 28 + r * 18, colW * ratio, 0, c === 0 ? 0.36 : 0.24)));
 }
 return g;
}

function buildWireframeCard(doc, card, hatchId) {
 const ix = card.x + card.padding, iy = card.y + card.padding;
 const iw = Math.max(0, card.width - card.padding * 2), ih = Math.max(0, card.height - card.padding * 2);
 const g = svgEl(doc, 'g');
 g.append(svgEl(doc, 'rect', { x: card.x, y: card.y, width: card.width, height: card.height, rx: card.radius, fill: 'none', stroke: 'currentColor', 'stroke-width': 1, 'stroke-opacity': 0.34 }));
 if (card.kind === 'topbar') g.append(topbarMock(doc, ix, iy, iw, ih));
 else if (card.kind === 'chart') g.append(barChartMock(doc, ix, iy, iw, ih, hatchId));
 else if (card.kind === 'feed') g.append(feedMock(doc, ix, iy, iw, ih));
 else if (card.kind === 'sidebar') g.append(sidebarMock(doc, ix, iy, iw, ih));
 else if (card.kind === 'table') g.append(tableMock(doc, ix, iy, iw, ih));
 else g.append(kpiMock(doc, card, ix, iy, iw, ih, hatchId));
 return g;
}

export function buildWireframeLayer(doc, id, width, height, cellSize) {
 const hatchId = `${id}-bar-hatch`, data = buildFrontendData(width, height, cellSize);
 const layer = svgEl(doc, 'g');
 const defs = svgEl(doc, 'defs', { class: 'hero-technical-grid-ink' });
 const hatch = svgEl(doc, 'pattern', { id: hatchId, width: CHART_HATCH_STEP, height: CHART_HATCH_STEP, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
 hatch.append(svgEl(doc, 'line', { x1: 0, y1: 0, x2: 0, y2: CHART_HATCH_STEP, stroke: 'currentColor', 'stroke-width': 1, 'stroke-opacity': 0.26 }));
 defs.append(hatch);
 const tracks = svgEl(doc, 'g', { class: 'hero-technical-grid-tone' });
 for (const track of data.tracks) {
  tracks.append(svgEl(doc, 'line', { x1: track.x + 0.5, y1: 0, x2: track.x + 0.5, y2: height, stroke: 'currentColor', 'stroke-width': 1, 'stroke-opacity': 0.12 }));
 }
 const cards = svgEl(doc, 'g', { class: 'hero-technical-grid-ink' });
 for (const card of data.cards) cards.append(buildWireframeCard(doc, card, hatchId));
 const ruler = svgEl(doc, 'g', { class: 'hero-technical-grid-ink', fill: 'none', stroke: 'currentColor' });
 for (const tick of data.remTicks) {
  ruler.append(svgEl(doc, 'line', { x1: 0, y1: tick.pos, x2: tick.major ? 9 : 4, y2: tick.pos, 'stroke-width': 1, 'stroke-opacity': tick.major ? 0.38 : 0.18 }));
 }
 layer.append(defs, tracks, cards, ruler);
 return layer;
}
