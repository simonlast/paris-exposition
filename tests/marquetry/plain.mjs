// Whether draws that are made from what was kept look like those that three works out anew.
// node tests/marquetry/plain.mjs
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync } from 'node:fs'

const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--enable-unsafe-webgpu',
    '--enable-features=Vulkan',
    '--use-webgpu-adapter=swiftshader',
  ],
})
const server = await createServer({
  cacheDir: '.test/perf/vite-webgpu',
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
let failed = 0
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => (failed++, console.log(e.message)))
  page.on('console', (m) => {
    if (m.type() !== 'error' && m.type() !== 'warning') return
    failed++
    console.log(m.text().slice(0, 600))
  })
  await page.route('**/plain.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Plain draws</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'plain.html')
  const { off, told } = await page.evaluate(async () => {
    const { film } = await import('/tests/marquetry/plain.js')
    const { openWebGPU } = await import('/src/marquetry/webgpu.ts')
    const run = async (plain) => {
      const canvas = document.createElement('canvas')
      return film(canvas, await openWebGPU(canvas, { show: false }), plain)
    }
    const [a, b] = [await run(false), await run(true)]
    return {
      told: b.told,
      off: a.pictures.map((p, f) => {
        let n = 0
        for (let i = 0; i < p.length; i++) if (Math.abs(p[i] - b.pictures[f][i]) > 1) n++
        return n
      }),
    }
  })
  off.forEach((n, f) => {
    if (!n) return
    failed++
    console.log(`DIFFERS  frame ${f}: ${n} values`)
  })
  const kept = told.reduce((n, t) => n + t.plain, 0),
    all = told.reduce((n, t) => n + t.plain + t.usual, 0)
  console.log(
    `${off.length} frames, ${((100 * kept) / all).toFixed(0)} % of ${all} draws from what was kept`,
  )
  for (const f of [5, 40, 69, 85, 128, 170, 205, 215, 259]) console.log(f, JSON.stringify(told[f]))
  if (kept < 0.4 * all) failed++
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
