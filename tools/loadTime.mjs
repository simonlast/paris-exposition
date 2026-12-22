// Where the wait before the first view goes. Builds the scene, opens it in
// fresh pages and reports each loading stage. With --profile, also samples
// the processor and names the busiest source files and functions.
// With --sync, waits for the graphics card after every stage, so each one owns
// the uploads and shader work it causes. Totals are then longer than a visit.
// Software drawing inflates shader and upload stages. Compare like with like.
import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const profile = process.argv.includes('--profile')
const runs = Number(process.argv.find((a) => a.startsWith('--runs='))?.slice(7) ?? 3)
// Measure another checkout, such as a worktree of main, with --root=path.
const root = resolve(process.argv.find((a) => a.startsWith('--root='))?.slice(7) ?? '.')
const outDir = join(root, '.test/load')
mkdirSync(join(root, '.test'), { recursive: true })
const entry = join(root, 'tools/load.html')
const own = join(import.meta.dirname, 'load.html')
if (entry !== own) copyFileSync(own, entry)
// Readable names cost little and make the samples legible.
if (!process.argv.includes('--built'))
  await build({
    root,
    base: './',
    logLevel: 'error',
    build: { outDir, emptyOutDir: true, minify: false, rollupOptions: { input: entry } },
  })
const server = await preview({
  root,
  build: { outDir },
  preview: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
})
const sync = process.argv.includes('--sync')
const gpu = process.argv.includes('--gpu')
const browser = await chromium.launch({
  ...(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}),
  ...(gpu ? { channel: 'chromium' } : {}),
  args: gpu
    ? ['--use-angle=metal', '--ignore-gpu-blocklist']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const samples = []
let device
try {
  const url = server.resolvedUrls.local[0]
  for (let run = 0; run < runs; run++) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    page.setDefaultTimeout(60000)
    page.on('pageerror', (e) => console.error(e.message))
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.error(m.text()))
    await page.addInitScript((sync) => {
      // One pixel read back returns only once the card has caught up.
      const settle = () => {
        const gl = sync && document.querySelector('#view')?.getContext('webgl2')
        if (!gl) return
        // Reading the canvas alone would not wait for work in another target.
        gl.finish()
        const bound = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, bound)
      }
      const row = (window.loadStages = {})
      const open = []
      let previous = 0
      window.renderProbe = {
        begin(name) {
          if (document.querySelector('#view').dataset.ready) settle()
          previous = performance.now()
          open.push([name, previous])
        },
        mark(part) {
          const now = performance.now()
          row[open.at(-1)[0] + ' / ' + part] = now - previous
          previous = now
        },
        end() {
          const [name, start] = open.pop()
          if (name === 'renderer') document.querySelector('#view').dataset.ready = 'yes'
          settle()
          // Later frames reuse these names. Keep the first.
          row[name] ??= performance.now() - start
        },
        frame() {},
        present() {},
      }
    }, sync)
    await page.goto(url + 'tools/load.html')
    await page.waitForFunction(() => window.openWorld)
    const cdp = profile && run === runs - 1 && (await context.newCDPSession(page))
    if (cdp) {
      await cdp.send('Profiler.enable')
      await cdp.send('Profiler.setSamplingInterval', { interval: 500 })
      await cdp.send('Profiler.start')
    }
    const {
      device: name,
      loaded,
      firstView,
      secondView,
    } = await page.evaluate((f) => window.openWorld(f), gpu)
    device = name
    if (cdp) {
      const { profile: p } = await cdp.send('Profiler.stop')
      writeFileSync('.test/load.cpuprofile', JSON.stringify(p))
      const nodes = new Map(p.nodes.map((n) => [n.id, n]))
      const parent = new Map()
      for (const n of p.nodes) for (const id of n.children ?? []) parent.set(id, n.id)
      const self = new Map(),
        total = new Map()
      const add = (map, key, v) => map.set(key, (map.get(key) ?? 0) + v)
      p.samples.forEach((id, i) => {
        const ms = p.timeDeltas[i] / 1000
        add(self, nodes.get(id).callFrame.functionName || '(anonymous)', ms)
        const seen = new Set()
        for (let n = id; n; n = parent.get(n)) {
          const f = nodes.get(n).callFrame
          const key = (f.functionName || '(anonymous)') + ':' + f.lineNumber
          if (!seen.has(key)) add(total, key, ms)
          seen.add(key)
        }
      })
      const top = (map, n) =>
        [...map]
          .sort((a, b) => b[1] - a[1])
          .slice(0, n)
          .map(([name, ms]) => ({ name, ms: Math.round(ms) }))
      console.log('Own time')
      console.table(top(self, 30))
      console.log('Including calls')
      console.table(top(total, 90))
    }
    const stages = await page.evaluate(() => window.loadStages)
    samples.push({ ...stages, LOADED: loaded, 'first view': firstView, 'same view again': secondView })
    await context.close()
  }
} finally {
  await browser.close()
  await server.close()
}
const table = {}
for (const key of new Set(samples.flatMap(Object.keys))) {
  // The browser keeps compiled shaders, so the first run stands for a new visitor.
  const first = Math.round(samples[0][key] ?? 0)
  const values = samples.map((s) => s[key] ?? 0).sort((a, b) => a - b)
  table[key] = {
    first,
    median: Math.round(values[values.length >> 1]),
    slowest: Math.round(values.at(-1)),
  }
}
console.log(device)
console.table(table)
