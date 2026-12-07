// Merlin case-study composition (docs/CASE_STUDY_IMAGES.md, step 2).
// Places CSS-px regions of the 4x captures as rounded panes on a 3200x2400
// #191919 canvas, one HTML page per image, and screenshots each page.
// Usage: node scripts/merlin-shots/compose.mjs <raw-dir> <out-dir>
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { diagramPane } from './diagram.mjs'

const P = process.env.MERLIN_DIR ?? '/Users/przemek/Merlin'
const [RAW, OUT] = process.argv.slice(2)
if (!RAW || !OUT) throw new Error('compose.mjs: pass <raw-dir> <out-dir>')
const { chromium } = await import(P + '/node_modules/.pnpm/playwright@1.61.1/node_modules/playwright/index.mjs')
const B = JSON.parse(fs.readFileSync(`${RAW}/boxes.json`, 'utf8'))
const S = 4 // capture density

const box = (key) => { const b = B[key]; if (!b) throw new Error(`compose.mjs: no box "${key}" in boxes.json`); return b }
const fileURL = (name) => pathToFileURL(`${RAW}/${name}.png`).href
// region {x,y,w,h} in CSS px; scale = canvas px per CSS px
const crop = (file, { x = 0, y = 0, w, h }, left, top, scale) =>
  `<div class="pane" style="left:${left}px;top:${top}px;width:${w * scale}px;height:${h * scale}px">
     <img src="${fileURL(file)}" style="transform-origin:0 0;transform:scale(${scale / S});left:${-x * scale}px;top:${-y * scale}px">
   </div>`
const label = (text, left, top) => `<div class="label" style="left:${left}px;top:${top}px">${text}</div>`
// A box grown by `pad` CSS px, so a card's own border and shadow stay inside the pane.
const pad = ({ x, y, w, h }, p = 0) => ({ x: x - p, y: y - p, w: w + 2 * p, h: h + 2 * p })

const THEMES = [['default', 'Default'], ['glass', 'Glass'], ['glass-light', 'Glass light'], ['ops-dark', 'Ops dark'], ['safe-one', 'Safe one']]

const images = {
  // 01 Start: the landing composer and its suggestions, centred.
  '01': () => crop('landing', { x: 500, y: 290, w: 724, h: 320 }, 369, 656, 3.4),
  // 02 Answer: reasoning trail open beside the generated dossier. Bleeds right and bottom.
  '02': () => crop('dossier', { x: 56, y: 0, w: 1384, h: 900 }, 240, 240, 2.6),
  // 03 One card system: Discover's first card row above the same cards in a chat answer.
  '03': () => {
    const row = box('discover.NordBond 2029')
    return crop('discover', pad({ x: row.x, y: row.y, w: 1416 - row.x, h: row.h }, 1), 240, 240, 2.4)
      + crop('inline', { x: 510, y: 270, w: 704, h: 430 }, 240, 920, 3.0)
  },
  // 04 Asset detail: chart and consensus on top, explanation and key issues below.
  '04': () => {
    const c = box('entity.consensus'), w = box('entity.why'), k = box('entity.issues')
    return crop('entity', { x: 88, y: 105, w: 875, h: 414 }, 200, 200, 2.6)
      + crop('entity', pad(c, 1), 2560, 200, 2.6)
      + crop('entity', pad(w, 1), 200, 1360, 2.6)
      + crop('entity', pad(k, 1), 1440, 1360, 2.6)
  },
  // 05 Portfolio: Risk and Overview, then Allocation and the value waterfall. Right column bleeds.
  '05': () => {
    const o = box('portfolio-default.overview'), r = box('portfolio-default.risk'), a = box('portfolio-default.allocation'), v = box('portfolio-default.waterfall')
    const s = 2.6, gap = 64, top = 240, left = 200
    return crop('portfolio-default', pad(r, 1), left, top, s) + crop('portfolio-default', pad(o, 1), left + (r.w + 2) * s + gap, top, s)
      + crop('portfolio-default', pad(a, 1), left, top + (o.h + 2) * s + gap, s) + crop('portfolio-default', pad(v, 1), left + (a.w + 2) * s + gap, top + (o.h + 2) * s + gap, s)
  },
  // 06 Screener: popular screens, then the filter bar with the Yield popover open.
  '06': () => crop('screener', pad(box('screener.screens'), 1), 240, 240, 2.6) + crop('screener', { x: 72, y: 305, w: 1368, h: 595 }, 240, 855, 2.6),
  // 07 System diagram.
  '07': () => diagramPane(),
  // 08 Themes: the same Risk card in all five themes.
  '08': () => {
    const s = 2.15, gap = 64
    return THEMES.map(([id, name], i) => {
      const b = box(`portfolio-${id}.risk`), r = { w: b.w + 2, h: b.h + 2 }, w = r.w * s, h = r.h * s
      const perRow = i < 3 ? 3 : 2, col = i < 3 ? i : i - 3
      const rowW = perRow * w + (perRow - 1) * gap
      const l = (3200 - rowW) / 2 + col * (w + gap), top = 380 + (i < 3 ? 0 : h + 180)
      return crop(`risk-${id}`, r, l, top, s) + label(name, l + 8, top + h + 40)
    }).join('')
  },
}

const page = await (await chromium.launch()).newPage({ viewport: { width: 3200, height: 2400 }, deviceScaleFactor: 1 })
fs.mkdirSync(OUT, { recursive: true })
let failures = 0
for (const [n, build] of Object.entries(images)) {
  try {
    const html = `<!doctype html><meta charset="utf-8"><style>
      body { width: 3200px; height: 2400px; margin: 0; background: #191919; position: relative; overflow: hidden }
      .pane { position: absolute; overflow: hidden; border-radius: 40px; background: #141414; box-shadow: 0 60px 160px rgba(0,0,0,.55) }
      .pane.light { background: #fff }
      .pane img { position: absolute; max-width: none }
      .label { position: absolute; font: 500 44px -apple-system, 'Inter', sans-serif; color: #a1a1aa }
    </style><body>${build()}</body>`
    const file = `${OUT}/merlin-asset-${n}.html`
    fs.writeFileSync(file, html)
    await page.goto(pathToFileURL(file).href)
    // One at a time: five 5760x3600 captures decoded in parallel exceed Chromium's decode budget.
    await page.evaluate(async () => { for (const i of document.images) await i.decode() })
    await page.screenshot({ path: `${OUT}/merlin-asset-${n}.png` })
    fs.rmSync(file)
    console.log('ok', n)
  } catch (e) { failures++; console.log('FAIL', n, e.message.split('\n')[0]) }
}
await page.context().browser().close()
console.log(failures === 0 ? 'compose: all ok' : `compose: ${failures} FAIL`)
if (failures > 0) process.exitCode = 1
