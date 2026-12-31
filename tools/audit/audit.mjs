// What really happens while somebody moves through the published fair: page, browser, card's process and card on one clock.
//   node tools/audit/audit.mjs --url=https://simonlast.org/paris-exposition/ --out=<folder> --run=trace|passes [--slow=<load of the gate>] [--only=court,moser]
// `trace` changes nothing in the page and has the browser write down what every thread does. `passes` times every step on the card.
import { mkdirSync, writeFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execSync } from 'node:child_process'
import { chromium } from 'playwright'
import { mouse, trackpad, wheel } from '../gate/hand.mjs'
import { told } from './told.mjs'
const option = (name, or) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const url = option('url', 'https://simonlast.org/paris-exposition/'), out = option('out', '.test/audit'), run = option('run', 'trace'), only = option('only')?.split(',')
const local = '/opt/pw-browsers/chromium', here = existsSync(local), wait = (ms) => new Promise((d) => setTimeout(d, ms)), slow = +option('slow', 0)
const times = here ? 6 : 1
mkdirSync(out, { recursive: true })
const folder = mkdtempSync(join(tmpdir(), 'audit-'))
const context = await chromium.launchPersistentContext(folder, {
  viewport: here ? { width: 640, height: 400 } : { width: 1512, height: 982 }, deviceScaleFactor: here ? 1 : 2,
  ...(here ? { executablePath: local, proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost' } } : { channel: 'chromium' }),
  args: ['--mute-audio', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', ...(here ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--disable-gpu-watchdog'] : ['--use-angle=metal', '--enable-dawn-features=allow_unsafe_apis,use_user_defined_labels_in_backend'])],
})
const page = context.pages()[0] ?? (await context.newPage())
page.setDefaultTimeout(9e5)
page.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 200)))
page.on('console', (m) => m.type() !== 'log' && console.log(m.type(), m.text().slice(0, 200)))
await page.addInitScript(({ probe }) => { window.renderProbe = { asVisited: true, begin() {}, end() {}, frame() {}, mark() {}, present() {}, ...probe } }, { probe: {} })
if (process.env.PRETEND) await page.addInitScript({ content: readFileSync(process.env.PRETEND, 'utf8') })
await page.addInitScript({ content: readFileSync(new URL(run === 'passes' ? './card.js' : './marks.js', import.meta.url), 'utf8') })
if (slow) { await page.addInitScript({ content: readFileSync(new URL('./loader.js', import.meta.url), 'utf8') }); await page.addInitScript((n) => (window.auditLoad = n), slow) }
const browserCdp = await context.newCDPSession(page)
const footprint = () => { if (here || process.platform !== 'darwin') return; try { const pids = execSync(`ps -axo pid,command | grep ${folder} | grep -v grep`).toString().trim().split('\n').map((l) => [l.trim().split(/\s+/)[0], /--type=([\w-]+)/.exec(l)?.[1] ?? 'browser']); return Object.fromEntries(pids.map(([p, n]) => { try { return [n + ' ' + p, /phys_footprint: ([\d.]+ \w+)/.exec(execSync(`footprint -p ${p}`).toString())?.[1]] } catch { return [n + ' ' + p, '?'] } })) } catch (e) { return String(e.message).slice(0, 80) } }
const kinds = ['-*', 'blink.user_timing', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'toplevel', 'v8', 'disabled-by-default-v8.gc', 'gpu', 'gpu.angle', 'disabled-by-default-gpu.service', 'disabled-by-default-gpu.dawn', 'viz', 'cc', 'benchmark', 'input', 'latencyInfo', 'loading']
let tracing = false
const begin = async () => { if (run !== 'trace') return; const s = browserCdp; tracing = s
  await s.send('Tracing.start', { transferMode: 'ReturnAsStream', streamFormat: 'json', traceConfig: { recordMode: 'recordAsMuchAsPossible', traceBufferSizeInKb: 1_200_000, includedCategories: kinds.slice(1), excludedCategories: ['*'] } }) }
const end = async (name) => { if (run !== 'trace') return; const s = tracing; const done = new Promise((ok) => s.once('Tracing.tracingComplete', ok)); await s.send('Tracing.end'); const { stream } = await done
  const parts = []; for (;;) { const r = await s.send('IO.read', { handle: stream, size: 1 << 24 }); parts.push(r.base64Encoded ? Buffer.from(r.data, 'base64') : Buffer.from(r.data)); if (r.eof) break } await s.send('IO.close', { handle: stream })
  const whole = Buffer.concat(parts); const got = told(JSON.parse(whole.toString()).traceEvents ?? []); writeFileSync(`${out}/${name}.trace-told.json`, JSON.stringify(got)); if (process.argv.includes('--keep')) writeFileSync(`${out}/${name}.trace.json`, whole)
  console.log(name, 'trace', (whole.length / 1e6).toFixed(0), 'MB'); if (process.argv.includes('--say')) console.log(JSON.stringify(got, null, 1).slice(0, 6000)) }
const [wide, high] = here ? [640, 400] : [1512, 982]
const stamp = (n) => page.evaluate((n) => { performance.mark(n); window.auditStage = n }, n)
// The hand: what a person's mouse, trackpad or keys would tell the page, at their own times.
const hands = {
  rest: async (ms) => wait(ms),
  look: async (ms, speed = 420) => { const l = mouse({ speed, ms }); let x = wide / 2, t0 = Date.now(); await page.mouse.move(x, high / 2); await page.mouse.down(); for (const [t, d] of l) { const w = t - (Date.now() - t0); if (w > 1) await wait(w); x += d; await page.mouse.move(x, high / 2) } await page.mouse.up() },
  pad: async () => { const l = trackpad({ strokes: 8 }), t0 = Date.now(); await page.mouse.move(wide / 2, high / 2); for (const [t, d] of l) { const w = t - (Date.now() - t0); if (w > 1) await wait(w); await page.mouse.wheel(0, d) } },
  wheel: async () => { const l = wheel({ notches: 18 }), t0 = Date.now(); await page.mouse.move(wide / 2, high / 2); for (const [t, d] of l) { const w = t - (Date.now() - t0); if (w > 1) await wait(w); await page.mouse.wheel(0, d) } },
  walk: async (ms) => { await page.keyboard.down('w'); await wait(ms); await page.keyboard.up('w') },
}
const go = async (h) => page.evaluate((h) => { location.hash = h }, h)
const places = {
  court: '0,-1.15,533.8,1.62,180,-12,0,-1,explore', moser: '0,183.6,-190,1.62,180,-6,0,-1,explore', bridge: '0,0,60,1.62,0,0,0,-1,explore', entrance: '0,0,-190,1.62,180,0,0,-1,explore', flight: '0,0.4,-250,45,180,-14,1,-1,explore',
}
const plan = [
  ['court', ['rest', 'look', 'walk', 'pad', 'wheel']], ['moser', ['rest', 'look', 'walk', 'pad']], ['bridge', ['rest', 'look', 'walk']], ['entrance', ['rest', 'look', 'walk']], ['flight', ['rest', 'walk', 'look']],
]
const save = (name, x) => writeFileSync(`${out}/${name}.json`, JSON.stringify(x))
const wants = (n) => !only || only.includes(n)
const memory = {}
if (wants('opening')) await begin()
await page.goto(url + '#' + places.entrance, { waitUntil: 'commit' })
await page.waitForSelector('#poster.ready', { state: 'attached' }); await page.click('#poster', { force: true }).catch(() => {})
await page.waitForSelector('#outlook', { state: 'detached' }); console.log('open'); memory.door = footprint()
if (wants('opening')) { await wait(1500); if (run === 'passes') save('opening', await page.evaluate(() => auditTake())); await end('opening') }
await wait(6000 * times)
for (const [place, ways] of plan) {
  if (!wants(place)) continue
  // A jump, from the picture before it to two seconds after it, then a wait until nothing arrives any more.
  await begin(); await page.evaluate(() => window.auditTake?.()); await stamp('jump'); await go(places[place]); await wait(2500 * times); await stamp('end')
  if (run === 'passes') save(place + '-jump', await page.evaluate(() => auditTake())); await end(place + '-jump')
  await wait(9000 * times); memory[place] = footprint()
  for (const way of ways) {
    await begin(); await page.evaluate(() => window.auditTake?.()); await wait(300); await stamp(way); await hands[way](way === 'rest' ? 1500 : 3200); await stamp('end'); await wait(150)
    if (run === 'passes') save(`${place}-${way}`, await page.evaluate(() => auditTake())); await end(`${place}-${way}`)
    await go(places[place]); await wait(2500 * times)
  }
}
if (wants('glide')) for (const id of ['A-144_0047']) {
  // From the archive's photograph into the scene, as a visitor steps in.
  await go(places.bridge); await wait(3000 * times); await page.evaluate(() => { location.hash = '#archive' }); await page.locator('nav >> text=Archive').first().click({ timeout: 3000 }).catch(() => {}); await wait(1500)
  const tile = page.locator(`.tile[data-photo="${id}"]`); await page.mouse.move(wide / 2, high / 2)
  for (let i = 0; i < 80 && !(await tile.count()); i++) { await page.mouse.wheel(0, 3000); await wait(150) }
  await tile.scrollIntoViewIfNeeded({ timeout: 5000 }); await tile.click(); await page.waitForFunction(() => document.querySelector('dialog[open]')?.className.includes('live')); await wait(1500)
  await begin(); await page.evaluate(() => window.auditTake?.()); await stamp('glide'); await page.locator('#stepIn').click()
  await wait(3500 * times); await stamp('end'); if (run === 'passes') save('glide', await page.evaluate(() => auditTake())); await end('glide'); memory.glide = footprint()
}
save('memory', memory)
await context.close(); rmSync(folder, { recursive: true, force: true })
