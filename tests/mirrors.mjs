// Whether everything flat and shiny mirrors what really stands there: a pool, a window and a door in a made-up street,
// held against the street itself on the far side of each. Needs a browser, but neither the fair nor a card: some
// seconds. `--webgpu` draws as a Mac does, `--gpu` on its card.
//   node tests/mirrors.mjs [--webgpu] [--gpu]
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { openBrowser } from './marquetry/browser.mjs'

const gpu = process.argv.includes('--gpu') || process.argv.includes('--webgpu')
mkdirSync('.test/mirrors', { recursive: true })
const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-mirrors',
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
const wrong = []
const ok = (fine, what) => {
  console.log(fine ? 'ok  ' : 'NOT ', what)
  if (!fine) wrong.push(what)
}
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => ok(false, e.message))
  page.on('console', (m) => m.type() === 'error' && ok(false, m.text().slice(0, 600)))
  page.on('console', (m) => m.type() === 'info' && console.log('    ', m.text()))
  await page.route('**/mirrors.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Mirrors</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'mirrors.html')
  const { told, pictures } = await page.evaluate(async (gpu) => {
    const { drawMirrors } = await import('/tests/marquetry/mirrors.js')
    const canvas = document.createElement('canvas')
    const over =
      gpu && (await (await import('/src/marquetry/webgpu.ts')).openWebGPU(canvas, { show: false }))
    const gl = over ? over.gl : canvas.getContext('webgl2', { antialias: false, alpha: false })
    const read = async (w, h) => {
      if (over) return (await over.read()).rows
      const rows = new Uint8Array(4 * w * h)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rows)
      return rows
    }
    const { told, pictures } = await drawMirrors(canvas, gl, read)
    const shown = {}
    for (const [name, dots] of Object.entries(pictures)) {
      const flat = Object.assign(document.createElement('canvas'), { width: 320, height: 200 }),
        over = flat.getContext('2d'),
        image = over.createImageData(320, 200)
      for (let y = 0; y < 200; y++)
        image.data.set(dots.slice(1280 * y, 1280 * (y + 1)), 1280 * (199 - y))
      for (let i = 3; i < image.data.length; i += 4) image.data[i] = 255
      over.putImageData(image, 0, 0)
      shown[name] = flat.toDataURL('image/png').split(',')[1]
    }
    return { told, pictures: shown }
  }, gpu)
  for (const [name, picture] of Object.entries(pictures))
    writeFileSync(`.test/mirrors/${name.replaceAll(' ', '-')}.png`, Buffer.from(picture, 'base64'))
  for (const { name, share, all } of told)
    ok(share < 0.02, `${name}: ${(100 * share).toFixed(1)} % of ${all} dots show something else`)
  ok(told.length > 3, `${told.length} planes looked at`)
} finally {
  await browser.close()
  await server.close()
}
if (wrong.length) {
  console.error(`${wrong.length} wrong, see .test/mirrors`)
  process.exit(1)
}
