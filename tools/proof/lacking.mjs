// Which pieces the view from the entrance still lacks once its file is there, every 200 ms until the door.
//   node lacking.mjs <address of the site> [out.json]      (from the root of the repository; opens a browser of its own, nothing kept)
// The line is taken as it is: use the same server of 100 Mbit/s as for a first visit.
import { createRequire } from 'node:module'
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const { chromium } = createRequire(join(process.cwd(), 'x.js'))('playwright')
const [url, out = 'lacking.json'] = process.argv.slice(2)
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--disable-quic'],
})
const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
page.setDefaultTimeout(240_000)
await page.addInitScript(() => {
  const told = { stages: [], pieces: [], when: [] }
  window.lacking = told
  const at = () => Math.round(performance.now())
  let asks, stage
  const ids = new Map()
  const look = () => {
    const { joined } = window.renderProbe
    const chooser = joined?.chooser?.()
    if (!chooser) return
    const all = []
    for (const { shape } of joined.store().present()) {
      const many = shape.under?.length ?? 0
      for (let s = 0; s < many; s++) {
        if (shape.here[s]) continue
        const { seen, around } = chooser.without(shape, s)
        if (seen <= 2 && around <= 4) continue
        const key = (shape.source?.where?.[0] ?? '?') + ':' + s
        if (!ids.has(key)) ids.set(key, ids.size)
        if (told.pieces.length < ids.size)
          told.pieces.push({ where: shape.source?.where?.slice(0, 2), s, bytes: shape.bytes?.[s], under: shape.under[s], ball: [...(shape.ball ?? [])] })
        all.push([ids.get(key), +seen.toFixed(1), +around.toFixed(1), shape.state?.[s] ?? -1])
      }
    }
    told.when.push({ at: at(), stage, told: { ...joined.told() }, surrounded: joined.surrounded(), all: all.slice(0, 4000) })
  }
  window.renderProbe = {
    begin(s) { stage = s; if (/^(first view|surroundings|shade)$/.test(s)) { told.stages.push([at(), s]); look() ; asks ??= setInterval(look, 200) } },
    end() {}, frame() {}, present() {},
    mark(s) { told.stages.push([at(), '= ' + s]) },
    door() { look(); clearInterval(asks); told.done = true },
  }
})
await page.goto(url, { waitUntil: 'commit' })
await page.waitForFunction(() => window.lacking.done)
const told = await page.evaluate(() => window.lacking)
writeFileSync(out, JSON.stringify(told))
console.log(told.when.map((w) => `${w.at} ${w.stage}: ${w.all.length} lacking, ${w.all.filter((a) => a[3] === 1).length} on their way, all round ${w.surrounded}`).join('\n'))
await browser.close()
