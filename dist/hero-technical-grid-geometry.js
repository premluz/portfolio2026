// Ported from Premlab's technical-grid (frontendGeometry.ts + revealMath.ts) for the home hero.

const REM_PX = 16;
const GAP_RATIO = 0.2;
const MIN_GAP = 12;
const CORNER_RADIUS = 10;
const TICK_MINOR = 4;
const TICK_MAJOR = 10;
const FULL_DASHBOARD_MIN_W = 680;
const FULL_DASHBOARD_MIN_H = 440;

const FOLLOW_SPEED = 0.011;
const VELOCITY_DAMP = 0.008;
const MAX_WAKE_OFFSET = 42;
const PHASE_SPEED = 0.0014;
const BREATH_BASE = 0.76;
const BREATH_SPAN = 0.24;
const PROGRESS_EPSILON = 0.001;
const MAX_DT_MS = 64;
const VELOCITY_BLEND = 0.45;
const WAKE_SCALE = 1.6;

export const MOVE_THRESHOLD_PX = 1;

function formatRem(px) {
 const rem = px / REM_PX;
 return Number.isInteger(rem) ? `${rem}rem` : `${rem.toFixed(1)}rem`;
}

function snapRem(px) {
 return Math.max(REM_PX, Math.round(px / REM_PX) * REM_PX);
}

function buildRemAxis(height, stepPx) {
 const minor = Math.max(REM_PX, Math.round(stepPx / 4 / REM_PX) * REM_PX);
 const major = minor * 4;
 const ticks = [];
 for (let y = minor; y < height; y += minor) {
  const isMajor = y % major === 0;
  ticks.push({ pos: y + 0.5, length: isMajor ? TICK_MAJOR : TICK_MINOR, major: isMajor, label: isMajor ? formatRem(y) : null });
 }
 return ticks;
}

function buildTrackStrips(width, cellSize, gapWidth) {
 const margin = Math.round(cellSize * 0.5);
 const stride = cellSize + gapWidth;
 const tracks = [];
 for (let index = 0; margin + index * stride + cellSize < width - gapWidth; index += 1) {
  const x = margin + index * stride;
  tracks.push({ x, width: cellSize, gapX: x + cellSize, gapWidth, label: '1fr' });
 }
 return tracks;
}

function buildKpiRow(x, y, totalW, gap, count, height) {
 const cardW = Math.floor((totalW - gap * (count - 1)) / count);
 return Array.from({ length: count }, (_, index) => ({
  id: `kpi-${index}`,
  kind: 'kpi',
  x: x + index * (cardW + gap),
  y,
  width: cardW,
  height,
  padding: 12,
  radius: CORNER_RADIUS,
  tag: `card.kpi-${index + 1}`,
  meta: `1fr · p: ${formatRem(12)}`,
 }));
}

function buildFullDashboard(width, height, gap) {
 const pad = snapRem(Math.min(48, width * 0.05));
 const innerX = pad + 16;
 const innerW = Math.max(320, width - innerX - pad);
 const topY = 32;
 const topH = 48;
 const sideW = snapRem(Math.min(192, innerW * 0.22));
 const mainX = innerX + sideW + gap;
 const mainW = Math.max(240, innerW - sideW - gap);
 const bodyY = topY + topH + gap;
 const bodyH = Math.max(260, height - bodyY - 28);
 const kpiH = snapRem(Math.min(96, bodyH * 0.22));
 const midY = bodyY + kpiH + gap;
 const midH = snapRem(Math.max(128, (bodyH - kpiH - gap * 2) * 0.58));
 const tableY = midY + midH + gap;
 const tableH = Math.max(64, bodyY + bodyH - tableY);
 const chartW = Math.floor((mainW - gap) * 0.64);
 const feedW = Math.max(120, mainW - chartW - gap);
 return [
  { id: 'topbar', kind: 'topbar', x: innerX, y: topY, width: innerW, height: topH, padding: 12, radius: CORNER_RADIUS, tag: 'header.topbar', meta: `h: ${formatRem(topH)} · flex` },
  { id: 'sidebar', kind: 'sidebar', x: innerX, y: bodyY, width: sideW, height: bodyH, padding: 14, radius: CORNER_RADIUS, tag: 'aside.nav', meta: `w: ${formatRem(sideW)}` },
  ...buildKpiRow(mainX, bodyY, mainW, gap, mainW >= 540 ? 4 : 3, kpiH),
  { id: 'chart', kind: 'chart', x: mainX, y: midY, width: chartW, height: midH, padding: 16, radius: CORNER_RADIUS, tag: 'section.chart', meta: `col-span-8 · r: ${CORNER_RADIUS}px` },
  { id: 'feed', kind: 'feed', x: mainX + chartW + gap, y: midY, width: feedW, height: midH, padding: 14, radius: CORNER_RADIUS, tag: 'aside.feed', meta: 'col-span-4 · stack' },
  { id: 'table', kind: 'table', x: mainX, y: tableY, width: mainW, height: tableH, padding: 14, radius: CORNER_RADIUS, tag: 'table.events', meta: `grid-cols-4 · gap: ${formatRem(gap)}` },
 ];
}

function buildCompactDashboard(width, height, gap) {
 const innerX = 48;
 const innerW = Math.max(220, width - innerX - 28);
 const topY = 30;
 const topH = 40;
 const kpiY = topY + topH + gap;
 const kpiH = 72;
 const mainY = kpiY + kpiH + gap;
 const mainH = Math.max(112, height - mainY - 24);
 const chartW = Math.floor((innerW - gap) * 0.65);
 const feedW = Math.max(96, innerW - chartW - gap);
 return [
  { id: 'topbar', kind: 'topbar', x: innerX, y: topY, width: innerW, height: topH, padding: 10, radius: CORNER_RADIUS, tag: 'header.topbar', meta: `flex · gap: ${formatRem(gap)}` },
  ...buildKpiRow(innerX, kpiY, innerW, gap, 3, kpiH),
  { id: 'chart', kind: 'chart', x: innerX, y: mainY, width: chartW, height: mainH, padding: 14, radius: CORNER_RADIUS, tag: 'section.chart', meta: `p: ${formatRem(14)} · r: ${CORNER_RADIUS}px` },
  { id: 'feed', kind: 'feed', x: innerX + chartW + gap, y: mainY, width: feedW, height: mainH, padding: 12, radius: CORNER_RADIUS, tag: 'aside.feed', meta: 'stack · 1fr' },
 ];
}

export function buildFrontendData(width, height, cellSize) {
 const gapWidth = Math.max(MIN_GAP, Math.round((cellSize * GAP_RATIO) / 4) * 4);
 const tracks = buildTrackStrips(width, cellSize, gapWidth);
 const isFull = width >= FULL_DASHBOARD_MIN_W && height >= FULL_DASHBOARD_MIN_H;
 const cards = isFull ? buildFullDashboard(width, height, gapWidth) : buildCompactDashboard(width, height, gapWidth);
 const labels = [
  { x: 52, y: Math.max(22, height - 10), text: `display: grid · repeat(${tracks.length}, minmax(0, 1fr)) · gap: ${formatRem(gapWidth)}` },
 ];
 return { tracks, cards, remTicks: buildRemAxis(height, cellSize), labels };
}

export function hasMovedEnough(prev, next) {
 if (prev === null) return true;
 return Math.hypot(next.x - prev.x, next.y - prev.y) >= MOVE_THRESHOLD_PX;
}

export function smootherstep(value) {
 const t = Math.max(0, Math.min(1, value));
 return t * t * t * (t * (t * 6 - 15) + 10);
}

export function revealScale(easedAlpha) {
 return BREATH_BASE + BREATH_SPAN * easedAlpha;
}

export function stepRevealFrame(prev, input) {
 const dt = Math.min(MAX_DT_MS, Math.max(0, input.dtMs));
 const follow = 1 - Math.exp(-dt * FOLLOW_SPEED);
 const nextX = prev.x + (input.targetX - prev.x) * follow;
 const nextY = prev.y + (input.targetY - prev.y) * follow;
 const decay = Math.exp(-dt * VELOCITY_DAMP);
 const vx = prev.vx * decay + (nextX - prev.x) * VELOCITY_BLEND;
 const vy = prev.vy * decay + (nextY - prev.y) * VELOCITY_BLEND;
 const rate = input.active ? 1 / Math.max(1, input.fadeInMs) : -1 / Math.max(1, input.fadeOutMs);
 const rawProgress = prev.progress + dt * rate;
 const progress = rawProgress <= PROGRESS_EPSILON && !input.active ? 0 : Math.max(0, Math.min(1, rawProgress));
 return { x: nextX, y: nextY, vx, vy, progress, phase: prev.phase + dt * PHASE_SPEED };
}

function clampOffset(value) {
 return Math.max(-MAX_WAKE_OFFSET, Math.min(MAX_WAKE_OFFSET, value));
}

export function buildPlasmaLobes(x, y, radius, phase, vx, vy) {
 const wakeX = clampOffset(-vx * WAKE_SCALE);
 const wakeY = clampOffset(-vy * WAKE_SCALE);
 const stretch = 1 + Math.min(0.14, Math.hypot(vx, vy) * 0.004);
 return [
  { cx: x, cy: y, rx: radius * (0.94 + 0.06 * Math.sin(phase * 1.1)) * stretch, ry: radius * (0.92 + 0.06 * Math.cos(phase * 0.9)), opacity: 0.9 },
  { cx: x + Math.cos(phase * 0.85) * radius * 0.26 + wakeX * 0.55, cy: y + Math.sin(phase * 1.05) * radius * 0.24 + wakeY * 0.55, rx: radius * 0.72, ry: radius * 0.62, opacity: 0.48 },
  { cx: x + Math.cos(phase * 1.25 + 2.1) * radius * 0.3 + wakeX * 0.85, cy: y + Math.sin(phase * 0.95 + 1.4) * radius * 0.28 + wakeY * 0.85, rx: radius * 0.64, ry: radius * 0.76, opacity: 0.42 },
  { cx: x + Math.cos(phase * 0.7 + 4.3) * radius * 0.22 + wakeX, cy: y + Math.sin(phase * 1.35 + 3.7) * radius * 0.22 + wakeY, rx: radius * 0.58, ry: radius * 0.54, opacity: 0.36 },
 ];
}
