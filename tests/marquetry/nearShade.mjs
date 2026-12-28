// Whether the sun's shadows look the same from the files of nearShade.ts as drawn from their shapes, in
// software or on the card. node tests/marquetry/nearShade.mjs [--gpu]
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { openBrowser, sheet } from './browser.mjs'

const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-webgpu',
  optimizeDeps: { entries: ['index.html', 'tests/marquetry/*.js'] },
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
let failed = false
try {
  const draw = async (files) => {
    const page = await browser.newPage()
    page.on('pageerror', (e) => console.log(e.message))
    page.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 600)))
    await page.route('**/scenes.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Scenes</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'scenes.html')
    const got = await page.evaluate(async (files) => {
      window.renderProbe = { packs: true }
      const { drawSun } = await import('/tests/marquetry/sun.js')
      const { openWebGPU } = await import('/src/marquetry/webgpu.ts')
      const { block, together } = await import('/src/renderer/nearShade.ts')
      const canvas = document.createElement('canvas')
      canvas.width = 320
      canvas.height = 200
      const over = await openWebGPU(canvas, { show: false })
      const near = {}
      const text = (bytes) => {
        let out = ''
        for (let i = 0; i < bytes.length; i += 8192)
          out += String.fromCharCode(...bytes.subarray(i, i + 8192))
        return btoa(out)
      }
      if (files) {
        near.files = {}
        for (const [name, { packed, tiles }] of Object.entries(files)) {
          const bytes = Uint8Array.from(atob(packed), (c) => c.charCodeAt(0))
          near.files[name] = { url: URL.createObjectURL(new Blob([bytes])), tiles }
        }
      }
      const dots = await drawSun(canvas, over.gl, async () => (await over.read()).rows, near)
      const out = {}
      if (!files) {
        const { tiles, dots, left } = near.read
        const blocks = new Map()
        for (const { at, range, numbers } of tiles) {
          const [a, b] = at.map((v) => Math.floor(v / block))
          const name = `${a},${b}`
          if (!blocks.has(name))
            blocks.set(name, { tiles: Array(16).fill(null), of: Array(16).fill(null) })
          const one = blocks.get(name),
            n = at[0] - block * a + block * (at[1] - block * b)
          one.tiles[n] = range
          one.of[n] = numbers
        }
        for (const [name, { tiles, of }] of blocks) {
          const body = new Blob([together(of, dots)]).stream().pipeThrough(new CompressionStream('gzip'))
          out[name] = { tiles, packed: text(new Uint8Array(await new Response(body).arrayBuffer())) }
        }
        if (left) console.error(`${left} tiles are not as fine as they get`)
      }
      return { dots: text(Uint8Array.from(dots)), files: out, drawn: near.read.tiles.length }
    }, files)
    await page.close()
    return { ...got, dots: Buffer.from(got.dots, 'base64') }
  }
  const drawn = await draw()
  const files = Object.values(drawn.files)
  const kb = files.reduce((sum, { packed }) => sum + 0.75 * packed.length, 0) / 1e3
  console.log(`${files.length} files, ${kb.toFixed(0)} KB`)
  const kept = await draw(drawn.files)
  // Whatever came from a file is not drawn.
  if (kept.drawn) throw Error(`${kept.drawn} of ${drawn.drawn} tiles were drawn from shapes`)
  let off = 0
  for (let i = 0; i < drawn.dots.length; i += 4)
    if ([0, 1, 2].some((k) => Math.abs(drawn.dots[i + k] - kept.dots[i + k]) > 8)) off++
  const share = (400 * off) / drawn.dots.length
  failed = share > 0.05
  mkdirSync('.test/marquetry', { recursive: true })
  writeFileSync('.test/marquetry/near-shade.png', sheet(drawn.dots, kept.dots, 320, 200))
  console.log(`${failed ? 'DIFFERS' : 'same'}  shadows from files: ${share.toFixed(2)} % of the pixels`)
} finally {
  await browser.close()
  await server.close()
}
process.exitCode = failed ? 1 : 0
