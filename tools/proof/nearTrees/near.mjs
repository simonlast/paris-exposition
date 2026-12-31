// node near.mjs [folder of near.html] : times the page and keeps a picture of each way. CHROME names the browser.
import { createServer } from 'node:http'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { gunzipSync } from 'node:zlib'
const here = process.argv[2] ?? '.', out = process.env.OUT ?? '/tmp'
const { chromium } = createRequire((process.env.REPO ?? process.cwd()) + '/package.json')('playwright')
const s = createServer((q, a) => { try { const f = q.url.split('?')[0].slice(1).replace(/[^a-z0-9.]/g, ''); a.setHeader('content-type', f.endsWith('js') ? 'text/javascript' : f.endsWith('html') ? 'text/html' : 'application/json'); a.end(f === 'near.json' ? gunzipSync(readFileSync(`${here}/near.json.gz`)) : readFileSync(`${here}/${f}`)) } catch { a.statusCode = 404; a.end() } }).listen(0, '127.0.0.1')
await new Promise((r) => s.once('listening', r))
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chromium' }), args: ['--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])], headless: !process.env.SHOW }), rows = []
for (const [away, up] of JSON.parse(process.env.AT ?? '[[25,2],[40,2],[60,2],[40,30]]')) { const p = await b.newPage({ viewport: { width: 1338, height: 806 } }); p.on('pageerror', (e) => console.log(e.message)); await p.goto(`http://127.0.0.1:${s.address().port}/${process.env.PAGE ?? 'near.html'}?away=${away}&up=${up}`); await p.waitForFunction('window.ready', undefined, { timeout: 60000 })
  if (!process.env.LOOK) for (const w of ['nothing', 'today', 'open', 'single', 'today', 'open', 'single']) { const r = await p.evaluate(([w, n]) => window.time(w, n), [w, +(process.env.N ?? 40)]); console.log(away, up, JSON.stringify(r)); rows.push({ away, up, ...r }) }
  for (const w of ['today', 'open', 'single']) { const u = await p.evaluate((w) => { draw(w); return document.querySelector('canvas').toDataURL('image/png') }, w); console.log(w, await p.evaluate((w) => tris(w), w)); writeFileSync(`${out}/near-${away}-${up}-${w}.png`, Buffer.from(u.split(',')[1], 'base64')) } await p.close() }
writeFileSync(`${out}/near-times.json`, JSON.stringify(rows, null, 1)); await b.close(); s.close()
