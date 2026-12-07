// Merlin case-study captures (docs/CASE_STUDY_IMAGES.md, step 1).
// Runs Merlin's own Playwright and Vite in demo data mode at 4x density.
// Writes window PNGs plus boxes.json (card rects in CSS px) to OUT.
// Needs Merlin's gateway on :8787 (cd Merlin/mcp-server && node src/server.ts).
// Usage: node scripts/merlin-shots/capture.mjs <out-dir>
import fs from 'node:fs'

const P = process.env.MERLIN_DIR ?? '/Users/przemek/Merlin'
const OUT = process.argv[2]
if (!OUT) throw new Error('capture.mjs: pass an output folder for the raw captures')
const THEMES = ['default', 'glass', 'glass-light', 'ops-dark', 'safe-one']
const { chromium } = await import(P + '/node_modules/.pnpm/playwright@1.61.1/node_modules/playwright/index.mjs')
const { createServer } = await import(P + '/app/node_modules/vite/dist/node/index.js')

fs.mkdirSync(OUT, { recursive: true })
const server = await createServer({ root: P + '/app', configFile: P + '/app/vite.config.ts', server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' })
await server.listen()
const base = server.resolvedUrls.local[0].replace(/\/$/, '')
const browser = await chromium.launch()
// ONLY=<name prefix> re-runs some shots and keeps the other boxes.
const ONLY = process.env.ONLY
const boxes = ONLY && fs.existsSync(`${OUT}/boxes.json`) ? JSON.parse(fs.readFileSync(`${OUT}/boxes.json`, 'utf8')) : {}
let failures = 0

// Nearest rounded ancestor of the deepest visible element whose text starts
// with `text` (headings often carry an icon, so they are not leaf nodes).
function cardRect([text, minWidth, self]) {
  const hit = (el) => el.textContent.trim().startsWith(text)
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight }
  const leaf = [...document.querySelectorAll('body *')].find((el) => hit(el) && visible(el) && ![...el.children].some(hit))
  if (!leaf) return null
  if (self) { const r = leaf.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height } }
  for (let el = leaf; el && el !== document.body; el = el.parentElement) {
    const r = el.getBoundingClientRect()
    if (parseFloat(getComputedStyle(el).borderTopLeftRadius) >= 8 && r.width >= minWidth) return { x: r.x, y: r.y, w: r.width, h: r.height }
  }
  return null
}

async function shot(name, fn, height = 900) {
  if (ONLY && !name.startsWith(ONLY)) return
  const ctx = await browser.newContext({ viewport: { width: 1440, height }, deviceScaleFactor: 4 })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => console.log('pageerror', name, e.message))
  const box = async (key, text, minWidth = 160, self = false) => {
    const r = await page.evaluate(cardRect, [text, minWidth, self])
    if (!r) { failures++; console.log('FAIL box', name, key); return }
    boxes[`${name}.${key}`] = r
  }
  try {
    await page.goto(base + '/')
    await page.getByText('Where should we start?').waitFor()
    await page.waitForTimeout(1500)
    await fn(page, box)
    await page.screenshot({ path: `${OUT}/${name}.png` })
    console.log('ok', name)
  } catch (e) {
    failures++; console.log('FAIL', name, e.message.split('\n')[0])
    await page.screenshot({ path: `${OUT}/${name}-fail.png`, scale: 'css' })
  }
  await ctx.close()
}

const nav = async (page, label) => { await page.getByRole('navigation').getByRole('button', { name: label, exact: true }).first().click(); await page.waitForTimeout(2500) }
const ask = async (page, q) => { const b = page.getByRole('textbox').last(); await b.click(); await b.fill(q); await b.press('Enter') }
const seen = (page, text) => page.getByText(text, { exact: true }).filter({ visible: true }).first()

await shot('landing', async (p, box) => {
  await box('heading', 'Where should we start?', 0, true)
  await box('suggestion', 'Full picture on Aldergate Estates', 100)
})

await shot('dossier', async (p) => {
  await p.getByText('Full picture on Aldergate Estates').click()
  await p.getByText(/^Thought for/).first().waitFor({ timeout: 30000 })
  await p.waitForTimeout(2000)
  await p.getByText(/^Thought for/).first().click()
  await p.waitForTimeout(1500)
})

await shot('inline', async (p, box) => {
  await ask(p, 'what are the hottest assets this week')
  await seen(p, 'Brightlane DAO').waitFor({ timeout: 30000 })
  await p.waitForTimeout(2500)
  await box('lead', 'Zenith Protocol leads', 0, true)
  await box('brightlane', 'Brightlane DAO')
})

await shot('discover', async (p, box) => {
  await nav(p, 'Discover'); await p.waitForTimeout(1500)
  for (const n of ['NordBond 2029', 'Ostrand Kreditbank 2030', 'Solberg Sparbank 2032', 'Kesteren Hypotheek Note']) await box(n, n)
  await box('movers', 'Notable movers'); await box('trending', 'Trending')
})

await shot('entity', async (p, box) => {
  await nav(p, 'Discover')
  await seen(p, 'South Bow Corp').click()
  await p.getByText('Why is this moving?').waitFor(); await p.waitForTimeout(3000)
  await box('stats', 'Key statistics'); await box('why', 'Why is this moving?')
  await box('consensus', 'Analyst consensus'); await box('issues', 'Key issues')
}, 1240)

await shot('pulse', async (p, box) => {
  await nav(p, 'Market Pulse'); await p.waitForTimeout(2000)
  await box('summary', 'Market summary', 500); await box('sentiment', 'Market sentiment')
})

for (const theme of THEMES) {
  await shot(`portfolio-${theme}`, async (p, box) => {
    await nav(p, 'Portfolio')
    await p.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme)
    await p.waitForTimeout(2500)
    await box('overview', 'Portfolio value', 500); await box('risk', 'Against Merlin'); await box('allocation', 'Allocation')
    await box('waterfall', 'Where today’s value came from')
    // Image 08 places five of these; five full 4x windows on one page will not decode.
    const r = boxes[`portfolio-${theme}.risk`]
    if (r) await p.screenshot({ path: `${OUT}/risk-${theme}.png`, clip: { x: r.x - 1, y: r.y - 1, width: r.w + 2, height: r.h + 2 } })
  })
}

await shot('screener', async (p, box) => {
  await nav(p, 'Screener')
  await box('screens', 'Popular screens', 600)
  await p.getByRole('button', { name: /^Yield/ }).first().click(); await p.waitForTimeout(1200)
  await box('popover', 'Only assets with a yield match.', 120)
})

fs.writeFileSync(`${OUT}/boxes.json`, JSON.stringify(boxes, null, 1))
await browser.close(); await server.close()
console.log(failures === 0 ? 'capture: all ok' : `capture: ${failures} FAIL`)
if (failures > 0) process.exitCode = 1
