// node far.mjs [folder of far.html] : times the page and keeps a picture of each way. CHROME names the browser.
import { createServer } from 'node:http'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const here = process.argv[2] ?? '.', out = process.env.OUT ?? '/tmp'
const { chromium } = createRequire((process.env.REPO ?? process.cwd()) + '/package.json')('playwright')
const s = createServer((q, a) => { try { const f = q.url.split('?')[0].slice(1).replace(/[^a-z.]/g, ''); a.setHeader('content-type', f.endsWith('js') ? 'text/javascript' : f.endsWith('html') ? 'text/html' : 'application/json'); a.end(readFileSync(`${here}/${f}`)) } catch { a.statusCode = 404; a.end() } }).listen(0, '127.0.0.1')
await new Promise((r) => s.once('listening', r))
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chromium' }), args: ['--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])], headless: !process.env.SHOW }), rows = []
for (const [away, up] of [[150, 25], [300, 25], [300, 200], [600, 120]]) { const p = await b.newPage({ viewport: { width: 1338, height: 806 } }); p.on('pageerror', (e) => console.log(e.message)); await p.goto(`http://127.0.0.1:${s.address().port}/far.html?away=${away}&up=${up}`); await p.waitForFunction('window.ready', undefined, { timeout: 60000 })
  for (const w of ['nothing', 'today', 'clumps', 'one', 'eight', 'today', 'clumps', 'one', 'eight']) { const r = await p.evaluate(([w, n]) => window.time(w, n), [w, +(process.env.N ?? 40)]); console.log(away, up, JSON.stringify(r)); rows.push({ away, up, ...r }) }
  for (const w of ['today', 'clumps', 'one', 'eight']) { const u = await p.evaluate((w) => { draw(w); return document.querySelector('canvas').toDataURL('image/png') }, w); writeFileSync(`${out}/far-${away}-${up}-${w}.png`, Buffer.from(u.split(',')[1], 'base64')) } await p.close() }
writeFileSync(`${out}/far-times.json`, JSON.stringify(rows, null, 1)); await b.close(); s.close()
