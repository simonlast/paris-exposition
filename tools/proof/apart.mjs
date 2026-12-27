// Is a walk smoother when a worker draws it, while the page is held up by what arrives? Draws the made-up
// valley of examples/marquetry both ways and judges them by the rule at the end.
//   node tools/proof/apart.mjs [--gpu] [--seconds=30] [--ratio=2] [--out=.test/apart] [--query=trees=20&…]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const option = (name, or) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const gpu = process.argv.includes('--gpu')
const seconds = +option('seconds', 30),
  out = option('out', '.test/apart'),
  query = option('query', '')
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  headless: !gpu,
  ...(gpu ? { channel: 'chrome' } : {}),
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: gpu
    ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--start-fullscreen']
    : [
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--enable-unsafe-webgpu',
        '--enable-features=Vulkan',
        '--use-webgpu-adapter=swiftshader',
      ],
})
const server = await createServer({
  cacheDir: '.test/vite-apart',
  logLevel: 'error',
  server: { host: '127.0.0.1', hmr: false, watch: null },
})
await server.listen()
const base = server.resolvedUrls.local[0].replace('127.0.0.1', 'localhost') + 'examples/marquetry/apart/'
mkdirSync(out, { recursive: true })

const part = (list, q) =>
  list.sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(q * list.length))]
const round = (n) => +(n ?? NaN).toFixed(1)

async function run(name, worker, hold) {
  const context = await browser.newContext({
    viewport: gpu ? { width: 1512, height: 982 } : { width: 320, height: 208 },
    deviceScaleFactor: gpu ? +option('ratio', 2) : 1,
  })
  const page = await context.newPage(),
    faults = []
  page.setDefaultTimeout(300_000)
  page.on('pageerror', (e) => faults.push(e.message))
  page.on(
    'console',
    (m) =>
      m.type() === 'error' &&
      (faults.push(m.text().slice(0, 600)), !gpu && console.log(m.text().slice(0, 300))),
  )
  await page.goto(
    `${base}?hold=${hold}${worker ? '&worker' : ''}${gpu ? '' : '&hidden'}${query && '&' + query}`,
  )
  await page.waitForFunction(() => window.trial)
  // What is made in the first seconds is not what a walk costs.
  const turn = async (until) => {
    for (let i = 0; performance.now() < until; i++) {
      await page.mouse.move(100 + (i % 200), 100)
      await new Promise((done) => setTimeout(done, 15))
    }
  }
  await turn(performance.now() + (gpu ? 5000 : 500))
  await page.evaluate(() => window.trial.take())
  await turn(performance.now() + seconds * 1000)
  const { pictures, held } = await page.evaluate(() => window.trial.take())
  // A blank picture is quick to draw.
  const colours = await page.evaluate(async () => {
    const all = new Uint32Array((await window.trial.read()).slice().buffer)
    return new Set(all.filter((_, i) => i % 7 === 0)).size
  })
  await page.screenshot({ path: join(out, `${name}.png`) }).catch(() => {})
  await context.close()
  const between = pictures.slice(1).map((p, i) => p[0] - pictures[i][0])
  // From a turn of the mouse to the first picture that has it.
  const seen = new Map()
  for (const [, , ended, at] of pictures) if (at && !seen.has(at)) seen.set(at, ended - at)
  const lag = [...seen.values()]
  const row = {
    name,
    pictures: pictures.length,
    'middle ms': round(part([...between], 0.5)),
    '95 %': round(part([...between], 0.95)),
    worst: round(Math.max(...between)),
    'over 20 ms': between.filter((ms) => ms > 20).length,
    'over 34 ms': between.filter((ms) => ms > 34).length,
    'drawing ms': round(
      part(
        pictures.map((p) => p[2] - p[1]),
        0.5,
      ),
    ),
    'turn to picture': round(part([...lag], 0.5)),
    'turn, 95 %': round(part([...lag], 0.95)),
    held: held.length,
    colours,
    faults: faults.length,
  }
  if (faults.length) console.log(name, [...new Set(faults)].slice(0, 4))
  writeFileSync(join(out, `${name}.json`), JSON.stringify({ row, pictures, held, faults }))
  return row
}

const rows = []
const only = option('only')?.split(',')
for (const [name, worker, hold] of [
  ['page-calm', false, '0'],
  ['worker-calm', true, '0'],
  ['page-held-1', false, '5,40'],
  ['worker-held-1', true, '5,40'],
  ['page-held-2', false, '5,40'],
  ['worker-held-2', true, '5,40'],
].filter(([name]) => !only || only.some((o) => name.startsWith(o)))) {
  console.log(name)
  rows.push(await run(name, worker, hold))
}
console.table(rows)
const of = (name) => rows.filter((r) => r.name.startsWith(name))
const worst = (list, key) => Math.max(...list.map((r) => r[key]))
// The rule was set before anything was measured: stretch/drawing-in-a-worker.md.
if (!only) {
  const apart = of('worker-held')
  const smooth = apart.every((r) => r['over 20 ms'] === 0),
    prompt = worst(apart, 'turn to picture') <= worst(of('page-held'), 'turn to picture') + 16.7,
    whole = rows.every((r) => r.colours > 100 && !r.faults)
  console.log(`No picture over 20 ms in the worker: ${smooth ? 'yes' : 'no'}`)
  console.log(`A turn is seen at most one picture later: ${prompt ? 'yes' : 'no'}`)
  console.log(`Every picture has something in it, and nothing failed: ${whole ? 'yes' : 'no'}`)
  console.log(smooth && prompt && whole ? 'PASSED' : 'NOT PASSED')
}
await browser.close()
await server.close()
process.exit()
