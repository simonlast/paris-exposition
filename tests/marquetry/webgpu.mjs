// Whether WebGPU draws what WebGL does: small scenes, drawn with both, in software or on the card.
// node tests/marquetry/webgpu.mjs [--gpu]
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { onCard, openBrowser, sheet } from './browser.mjs'

const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-webgpu',
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
let failed = 0
try {
  if (onCard) {
    const page = await browser.newPage()
    await page.goto(server.resolvedUrls.local[0] + 'src/marquetry/README.md')
    const card = await page.evaluate(async () => {
      const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })
      if (!adapter) return null
      const { vendor, architecture, description, isFallbackAdapter } = adapter.info
      return { vendor, architecture, description, isFallbackAdapter, features: [...adapter.features] }
    })
    await page.close()
    console.log('The card:', JSON.stringify(card))
    if (!card) throw Error('This browser has no WebGPU')
  }
  const draw = async (gpu) => {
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
    const pictures = await page.evaluate(async (gpu) => {
      // The processor chooses 4 % finer than it must, so that its choice holds while the eye
      // moves a little. Let the card do the same, or a few edges fall otherwise.
      if (gpu) {
        let most = [0, Infinity, 0]
        const sifted = (all, first, second) =>
          (most = [all, Math.min(most[1], first), Math.max(most[2], second)])
        // The lists begin where those of a large scene end.
        window.renderProbe = { error: 0.48, sifted, listsFrom: 400000 }
        window.sifted = () => most
      }
      const { drawAll } = await import('/tests/marquetry/scenes.js')
      const { drawPieces } = await import('/tests/marquetry/pieces.js')
      const { openWebGPU } = await import('/src/marquetry/webgpu.ts')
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
      const all = await draw(drawAll)
      if (gpu) {
        // Once more with the shaders from a file, as visitors get them.
        const again = await draw(drawAll, JSON.parse(JSON.stringify(over.keep())))
        if (over.translating.made) console.error('Shaders missing in the file')
        // The card is asked for every way of drawing before the first draw, and for no other.
        const { asked, taken, late, unknown } = over.makes.told
        if (!asked || taken + late !== asked || unknown)
          console.error('Ways to draw: ' + JSON.stringify(over.makes.told))
        // And with a file that is behind. What is drawn only once, such as the light of the
        // sky, must not be missing then.
        const behind = await draw(drawAll, { lines: ['x'], shaders: { old: [0] } })
        for (const name in again)
          for (const other of [again, behind])
            if (other[name].some((v, i) => v !== all[name][i])) console.error('Another picture: ' + name)
      }
      const pieces = await draw(drawPieces)
      if (gpu && !over.count.waited)
        console.error('No draw of three.js waited until it was known what shows')
      if (gpu) {
        const [all, first, second] = window.sifted()
        console.info(
          `in balls: of ${all} triangles as few as ${first} drawn at once and up to ${second} later`,
        )
        if (!(first < all && second > 0)) console.error('No copy was left out')
      }
      if (gpu) {
        const { drawSlits } = await import('/tests/marquetry/slits.js')
        const off = await draw(drawSlits)
        if (off) console.error(`Left out behind slits: ${off} dots`)
      }
      // Written out number by number they would be too long for one message.
      const packed = {}
      for (const [name, picture] of Object.entries({ ...all, ...pieces }))
        packed[name] = await new Promise((done) => {
          const reader = new FileReader()
          reader.onload = () => done(reader.result.split(',')[1])
          reader.readAsDataURL(new Blob([new Uint8Array(picture)]))
        })
      return packed
    }, gpu)
    await page.close()
    for (const name in pictures) pictures[name] = Buffer.from(pictures[name], 'base64')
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
    if (share > 0.05) {
      failed++
      mkdirSync('.test/marquetry', { recursive: true })
      const path = `.test/marquetry/${name.replaceAll(' ', '-')}.png`
      writeFileSync(path, sheet(a, b, 320, a.length / 1280))
    }
    console.log(`${share > 0.05 ? 'DIFFERS' : 'same'}  ${name}: ${share.toFixed(2)} % of the pixels`)
  }
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
