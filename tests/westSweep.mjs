// Revisit identical camera poses in reverse order with the world clock held.
// Reveal history-dependent shadows, stale mirrors and LOD changes. The pixel
// readback is synchronous and deliberately separate from the latency tests.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { flightFloor } from '../src/world/model.ts'
const routes = {
  // At grazing angles, subpixel joints used to create bright specks
  // which move with the eye but reproduce perfectly on the way back.
  apron: [
    [-45.18, 82.7, 1.72, 18.84, -18.11],
    [-44.88, 82.7, 1.72, 18.84, -18.11],
    [-44.58, 82.7, 1.72, 18.84, -18.11],
  ],
  bow: [
    [-36, 46, -5.95, -10, -14],
    [-36, 52.55, -5.95, -54, -22],
    [-36.35, 53.65, -5.97, -90, -42],
    [-37.94, 54.96, -5.97, 30, -28],
    [-38.26, 53.58, -6, 94, -33],
  ],
  west: [
    [-25.5, 42.4, -3, 90, 0],
    [-28.6, 42, -2, 121, 3],
    [-29.5, 43, 1.72, 143, -8],
    [-33, 48, 1.72, 176, -13],
    [-37, 53, 1.72, 244, -6],
    [-53, 47, 1.72, 238, -15],
    [-72, 47, -2, 198, -4],
    [-96, 38, -2, 149, -5],
    [-114, 27, -1, 133, -3],
  ],
  // Sweep the full table and both near legs in each light. The decks
  // have a 1:10 berth angle. Stay in the open aisle at seated groups.
  oak: [
    [-96.54, 58.925, -3.58, 66, -17],
    [-95.34, 58.805, -3.58, 53.14, -21],
    [-94.14, 58.685, -3.58, 29, -23],
  ],
  yellow: [
    [-117.927, 61.526, -3.71, 64, -18],
    [-116.727, 61.406, -3.71, 50.42, -22],
    [-115.527, 61.286, -3.71, 26, -20],
  ],
  galley: [
    [-23.8, 0.4, 0.8, 119, 8],
    [-24, 2.2, 1, 90, 0],
    [-24.4, 4, 1.2, 63, 3],
  ],
  // Approach the projecting courses and look across the recessed
  // joints in the arch. Keep the walk and reverse in identical light.
  pier: [
    [-31, 61.5, -3.7, 51, -23],
    [-27.5, 60.9, -3.7, 69, 14],
    [-25.8, 62.65, -3.7, 59, 7],
    [-25.5, 63.35, -3.7, 51, 11],
  ],
  // Follow the fall of the coping, keeping the terminal and its shadow in frame.
  curl: [
    [-31, 61.5, -3.7, 51, -23],
    [-27.4, 60.2, -3.7, 56, -21],
    [-25.24, 59.88, -3.72, 34, -40],
    [-25.25, 62.65, -3.7, 35, -12],
  ],
  dolphin: [
    [-28, 52.5, -2.45, 115, 0],
    [-26.1, 53.95, -3.45, 137, 0],
    [-25.35, 57.05, -3.72, 144, -39],
  ],
  galleryLamps: Array.from({ length: 10 }, (_, i) => [11.25, 5.75 - i * 1.25, 1.72, 0, 14]),
  brackets: [
    [-26.7, 29.08, -1.55, 90, 2],
    [-30, 21, -0.7, 90, 2],
    [-26.7, 15.3, -1.45, 90, 6],
  ],
  spring: [
    [-3.8, 5.5, 1.72, -114, 39],
    [-4.95, 4.5, 1.72, -122, 44],
    [-5.4, 3.75, 1.72, -132, 49],
  ],
  north: [
    [-34, -47, -3.7, 44, -4],
    [-32, -47, -3.7, 29, -4],
    [-30, -47, -3.7, 9, -5],
  ],
}
const route = process.argv[2] || 'west'
assert.ok(Object.hasOwn(routes, route))
const stops = routes[route]
const samples = 20
const path = stops
  .slice(1)
  .flatMap((next, i) =>
    Array.from({ length: samples }, (_, k) =>
      next.map((b, j) => stops[i][j] + ((b - stops[i][j]) * k) / samples),
    ),
  )
path.push(stops.at(-1))
for (const [x, z, y] of path) assert.ok(y >= flightFloor(x, z), 'Unreachable ' + [x, z, y])
const server = await createServer({
  server: { host: '127.0.0.1', port: 4251, strictPort: true, hmr: false, watch: null },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 700 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 250))
  })
  await page.route('**/path.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<canvas style="width:960px;height:600px"></canvas>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'path.html')
  const result = await page.evaluate(
    async ({ path, samples, route }) => {
      const { world } = await import('/src/app/world.ts')
      const canvas = document.querySelector('canvas')
      const draw = await world(canvas)
      const gl = canvas.getContext('webgl2')
      const saved = new Map(),
        stats = []
      const spread = document.createElement('canvas')
      spread.width = 3 * 480
      spread.height = Math.ceil((path.length - 1 + samples) / (samples * 3)) * 300
      const context = spread.getContext('2d')
      const diff = document.createElement('canvas')
      diff.width = spread.width
      diff.height = spread.height
      const differences = diff.getContext('2d')
      const overlay = document.createElement('canvas')
      overlay.width = 960
      overlay.height = 600
      const ink = overlay.getContext('2d')
      const highlight = ink.createImageData(960, 600)
      const worst = Array(1 + (path.length - 1) / samples).fill(-1)
      const pixels = new Uint8Array(960 * 600 * 4)
      // Shaded pavement only, clear of the foreground trees and the
      // sunlit edge. Count isolated highlights above a 3×3 median.
      const specks = []
      const block = new Uint8Array(9)
      function scanApron() {
        let n = 0
        for (let y = 318; y < 365; y++)
          for (let x = 394; x < 696; x++) {
            const p = ((599 - y) * 960 + x) * 4 + 1
            let j = 0
            for (const dy of [-3840, 0, 3840])
              for (const dx of [-4, 0, 4]) block[j++] = pixels[p + dx + dy]
            if (pixels[p] - block.sort()[4] >= 32) n++
          }
        specks.push(n)
      }
      for (const backwards of [false, true]) {
        for (let j = 0; j < path.length; j++) {
          const i = backwards ? path.length - 1 - j : j
          const [x, z, y, yaw, pitch] = path[i]
          draw({ x, z, y, yaw, pitch }, 1500)
          if (i % (samples / 4) !== 0) continue
          gl.readPixels(0, 0, 960, 600, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
          if (gl.getError() !== 0 || !pixels.some((c, i) => i % 4 === 1 && c > 70))
            throw Error('Missing image at ' + i)
          if (route === 'apron') scanApron()
          if (!backwards) {
            if (i % samples === 0)
              context.drawImage(
                canvas,
                480 * ((i / samples) % 3),
                300 * Math.floor(i / samples / 3),
                480,
                300,
              )
            saved.set(i, pixels.slice())
          } else {
            const original = saved.get(i)
            let sum = 0,
              high = 0,
              max = 0
            const rgba = highlight.data
            for (let k = 0; k < pixels.length; k += 4) {
              const d = Math.max(
                Math.abs(original[k] - pixels[k]),
                Math.abs(original[k + 1] - pixels[k + 1]),
                Math.abs(original[k + 2] - pixels[k + 2]),
              )
              // WebGL reads bottom to top. Mark a repeatability error in red.
              const dest = (599 - Math.floor(k / 3840)) * 3840 + (k % 3840)
              const value = pixels[k + 1] * 0.45
              rgba[dest] = d > 10 ? 255 : value
              rgba[dest + 1] = d > 10 ? 5 : value
              rgba[dest + 2] = d > 10 ? 5 : value
              rgba[dest + 3] = 255
              sum += d
              if (d > 10) high++
              max = Math.max(max, d)
            }
            const slot = Math.round(i / samples)
            if (high > worst[slot]) {
              ink.putImageData(highlight, 0, 0)
              const left = 480 * (slot % 3),
                top = 300 * Math.floor(slot / 3)
              differences.drawImage(overlay, left, top, 480, 300)
              differences.font = '16px monospace'
              differences.fillStyle = 'white'
              differences.fillText('Frame ' + i + '   ' + high + ' pixels', left + 12, top + 24)
              worst[slot] = high
            }
            stats.push({ i, mean: sum / (960 * 600), percent: (100 * high) / (960 * 600), max })
          }
        }
      }
      return {
        stats,
        specks,
        errors: diff.toDataURL('image/png').split(',')[1],
        preview: spread.toDataURL('image/jpeg', 0.95).split(',')[1],
      }
    },
    { path, samples, route },
  )
  const out = '.test/' + route + '-roundtrip'
  mkdirSync(out, { recursive: true })
  writeFileSync(out + '/differences.png', Buffer.from(result.errors, 'base64'))
  writeFileSync(out + '/views.jpg', Buffer.from(result.preview, 'base64'))
  writeFileSync(
    out + '/results.json',
    JSON.stringify({ path, samples, stats: result.stats, specks: result.specks }, null, 2),
  )
  console.log('Forward and back', path.length * 2, 'frames,', result.stats.length, 'matched positions')
  console.table(result.stats.sort((a, b) => b.mean - a.mean).slice(0, 7))
  if (route === 'apron') {
    console.log('Isolated bright pixels', result.specks.join(' '))
    assert.ok(result.specks.length === result.stats.length * 2 && Math.max(...result.specks) <= 3)
  }
  assert.deepEqual(errors, [])
  // A 0.2% change at the readback size is 1,152 pixels. Track the more
  // diffuse component separately. Include isolated edge pixels in the mean.
  for (const { i, mean, percent } of result.stats) {
    // Through the parapet the upper gallery can switch between two
    // grids. At the three obliques, allow a few unstable edge pixels.
    if (route === 'galley' && [5, 10, 15].includes(i))
      assert.ok(percent < 0.02, 'Broad gallery pop at ' + i + ': ' + percent + '%')
    assert.ok(
      mean < 0.1 && percent < 0.2,
      'Revisit drift at ' + i + ': ' + JSON.stringify({ mean, percent }),
    )
  }
} finally {
  await browser.close()
  await server.close()
}
