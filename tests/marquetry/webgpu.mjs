// Whether WebGPU draws what WebGL does: small scenes, drawn with both in software.
// node tests/marquetry/webgpu.mjs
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
  const draw = async (gpu) => {
    const page = await browser.newPage()
    page.on('pageerror', (e) => console.log(e.message))
    page.on('console', (m) => {
      if (m.type() !== 'error' && !(gpu && m.type() === 'warning')) return
      if (gpu) failed++
      console.log(m.text().slice(0, 600))
    })
    await page.route('**/scenes.html', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><title>Scenes</title><canvas></canvas>',
      }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'scenes.html')
    const pictures = await page.evaluate(async (gpu) => {
      const canvas = document.querySelector('canvas')
      const { drawAll } = await import('/tests/marquetry/scenes.js')
      if (gpu) {
        const { openWebGPU } = await import('/src/marquetry/webgpu.ts')
        const over = await openWebGPU(canvas, { show: false })
        return drawAll(canvas, over.gl, async () => (await over.read()).rows)
      }
      const gl = canvas.getContext('webgl2', { antialias: false, alpha: false })
      return drawAll(canvas, gl, (w, h) => {
        const rows = new Uint8Array(4 * w * h)
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rows)
        return rows
      })
    }, gpu)
    await page.close()
    return pictures
  }
  const [then, now] = await Promise.all([draw(false), draw(true)])
  for (const name in then) {
    const a = then[name],
      b = now[name]
    let off = 0
    for (let i = 0; i < a.length; i += 4)
      if ([0, 1, 2].some((k) => !(Math.abs(a[i + k] - b[i + k]) <= 4))) off++
    const share = (400 * off) / a.length
    if (share > 0.05) failed++
    console.log(`${share > 0.05 ? 'DIFFERS' : 'same'}  ${name}: ${share.toFixed(2)} % of the pixels`)
  }
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
