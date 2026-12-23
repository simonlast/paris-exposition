// Whether WebGPU draws what WebGL does: small scenes, drawn with both in software.
// node tests/marquetry/webgpu.mjs [--bare]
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
  const draw = async (gpu, every) => {
    const page = await browser.newPage()
    page.on('pageerror', (e) => console.log(e.message))
    page.on('console', (m) => {
      if (m.type() === 'info') console.log(m.text())
      if (m.type() !== 'error' && !(gpu && m.type() === 'warning')) return
      if (gpu) failed++
      console.log(m.text().slice(0, 600))
    })
    await page.route('**/scenes.html', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><title>Scenes</title>',
      }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'scenes.html')
    const pictures = await page.evaluate(
      async ([gpu, every]) => {
        // The processor chooses 4 % finer than it must, so that its choice holds while the eye
        // moves a little. Let the card do the same, or a few edges fall otherwise.
        if (gpu) window.renderProbe = { error: 0.48, every }
        const { drawAll } = await import('/tests/marquetry/scenes.js')
        const { drawPieces } = await import('/tests/marquetry/pieces.js')
        const { openWebGPU } = await import('/src/marquetry/webgpu.ts')
        const { keep } = await import('/src/marquetry/kept.ts')
        let over
        const draw = async (scenes, kept) => {
          const canvas = document.createElement('canvas')
          if (gpu) {
            over = await openWebGPU(canvas, { show: false, kept })
            return scenes(canvas, over.gl, async () => (await over.read()).rows, over.idle)
          }
          const gl = canvas.getContext('webgl2', { antialias: false, alpha: false })
          const read = (w, h) => {
            const rows = new Uint8Array(4 * w * h)
            gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rows)
            return rows
          }
          return scenes(canvas, gl, read, () => new Promise((done) => setTimeout(done)))
        }
        if (every !== undefined) return draw(drawPieces)
        const all = await draw(drawAll)
        if (gpu) {
          // Once more with the shaders from a file, as visitors get them.
          const again = await draw(drawAll, keep(over.shaders))
          if (over.translating.made) console.error('Shaders missing in the file')
          for (const name in again)
            if (again[name].some((v, i) => v !== all[name][i])) console.error('Another picture: ' + name)
        }
        return { ...all, ...(await draw(drawPieces)) }
      },
      [gpu, every],
    )
    await page.close()
    return pictures
  }
  // First only where everything stands, then the finish of what shows: the same picture.
  // With --bare only that is compared.
  const alone = process.argv.includes('--bare')
  const [then, now, whole, bare] = await Promise.all([
    alone ? {} : draw(false),
    alone ? {} : draw(true),
    draw(true, true),
    draw(true, false),
  ])
  for (const name in bare) {
    then[name + ', what shows'] = whole[name]
    now[name + ', what shows'] = bare[name]
  }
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
