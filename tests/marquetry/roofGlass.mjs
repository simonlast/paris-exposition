// Sun that falls into a room through its roof, against what the disc of the sun leaves at each spot.
// Thin bars across the opening are the hard part: the shadow map holds them as a stair of single dots.
//   node tests/marquetry/roofGlass.mjs [--gpu] [--show]
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { openBrowser, sheet } from './browser.mjs'

const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-roof',
  optimizeDeps: { entries: ['index.html', 'tests/marquetry/*.js'] },
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
let failed = 0
try {
  for (const gpu of [false, true]) {
    const page = await browser.newPage()
    page.on('pageerror', (e) => (failed++, console.log(e.message)))
    page.on('console', (m) => m.type() === 'error' && (failed++, console.log(m.text().slice(0, 600))))
    await page.route('**/roof.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Roof</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'roof.html')
    const views = await page.evaluate(async (gpu) => {
      const { drawRoofGlass } = await import('/tests/marquetry/roofGlass.js')
      const canvas = document.createElement('canvas')
      if (gpu) {
        const { openWebGPU } = await import('/src/marquetry/webgpu.ts')
        const over = await openWebGPU(canvas, { show: false })
        return drawRoofGlass(canvas, over.gl, async () => (await over.read()).rows)
      }
      const gl = canvas.getContext('webgl2', { antialias: false, alpha: false })
      return drawRoofGlass(canvas, gl, (w, h) => {
        const dots = new Uint8Array(4 * w * h)
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, dots)
        return dots
      })
    }, gpu)
    await page.close()
    for (const [name, { drawn, right, wide, high }] of Object.entries(views)) {
      // How bright full sun is drawn.
      const full = drawn.map((v, i) => [v, right[i]]).filter(([, r]) => r > 0.3)
      const scale = full.map(([v, r]) => v / r).sort((a, b) => a - b)[Math.floor(0.8 * full.length)] || 1
      // Rooms look their shade up a little inside themselves, which moves it along a wall as a whole.
      const beside = (up) => {
        let off = 0,
          many = 0
        for (let y = 22; y < high - 22; y++)
          for (let x = 2; x < wide - 2; x++) {
            const i = y * wide + x
            const at = i + up * wide
            const near = [-2, -1, 0, 1, 2].flatMap((b) => [right[at + b * wide], right[at + b]])
            if (right[i] === 0 && drawn[i] === 0) continue
            if (Math.max(...near) - Math.min(...near) <= 0.02) continue
            many++
            off += (drawn[i] / scale - right[at]) ** 2
          }
        return Math.sqrt(off / Math.max(1, many))
      }
      const rms = Math.min(...Array.from({ length: 41 }, (_, i) => beside(i - 20)))
      // Along the shadow of a bar the light stays the same but for a slow change. A stair goes up and down
      // every few dots, so each spot is held against the mean of those before and after it on the same line.
      const jags = (from) => {
        let worst = 0
        for (let y = 4; y < high - 4; y++) {
          let sum = 0,
            many = 0
          for (let x = 14; x < wide - 14; x++) {
            // Where the true light says that the line runs on, by its own slope there.
            const row = Array.from({ length: 25 }, (_, k) => from(x + k - 12, y, x))
            if (row.some((v) => v === undefined)) continue
            sum += (row[12] - row.reduce((a, b) => a + b) / 25) ** 2
            many++
          }
          if (many > 40) worst = Math.max(worst, Math.sqrt(sum / many))
        }
        return worst
      }
      // The slope of the edges in this view, from the first row of the true picture in each column that is
      // half lit, on the face that has the bars.
      const edge = (x) => {
        for (let y = 0; y < high - 1; y++)
          if (right[y * wide + x] < 0.3 && right[(y + 1) * wide + x] >= 0.3) return y
      }
      const [p, q] = [20, 150].map(edge)
      const slope = (q - p) / 130
      const value = (list) => (x, y, middle) => {
        if (x > 160 || x < 4) return
        const at = y + slope * (x - middle),
          low = Math.floor(at)
        if (low < 0 || low > high - 2) return
        const [a, b] = [list[low * wide + x], list[(low + 1) * wide + x]]
        return (a + (b - a) * (at - low)) / (list === right ? 1 : scale)
      }
      const [stair, none] = [drawn, right].map((list) => jags(value(list)))
      const dark = right.flatMap((v, i) => (v === 0 ? [i] : []))
      const stray = dark.filter((i) => drawn[i] / scale > 0.05).length
      console.log(
        `${gpu ? 'WebGPU' : 'WebGL '} ${name}: beside edges off by ${rms.toFixed(3)} of the sun, ` +
          (stair ? `along them by ${stair.toFixed(3)} (truly ${none.toFixed(3)}), ` : '') +
          `${stray} of ${dark.length} dots in the shade lit`,
      )
      // Before 30 December 2026 the stairs were 0.072, and drawn right they would be 0.010.
      if (stair > 0.025 || rms > 0.11 || stray > 0.001 * dark.length) {
        failed++
        console.error(`The sun through a roof is wrong: ${name}`)
      }
      if (process.argv.includes('--show')) {
        const dots = (from) =>
          Buffer.from(from.flatMap((v) => [v, v, v, 1].map((x) => Math.min(255, 255 * x))))
        mkdirSync('.test/marquetry', { recursive: true })
        writeFileSync(
          `.test/marquetry/roof-${name}-${gpu ? 'gpu' : 'gl'}.png`,
          sheet(dots(drawn.map((v) => v / scale)), dots(right), wide, high),
        )
      }
    }
  }
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
