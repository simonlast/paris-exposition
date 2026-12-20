// node tests/glassMotion.mjs, or GLASS_BASE=1 for the saved streetMaterials.ts.
// Keep the same scene, shadow cache and probes throughout each sequence.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { rad, walkable } from '../src/model.ts'

const baseline = process.env.GLASS_BASE === '1'
const source = readFileSync(baseline ? '.test/engine/glass.ts' : 'src/streetMaterials.ts', 'utf8')
const directory = '.test/engine/glass-' + (baseline ? 'base' : 'current')
mkdirSync(directory, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 4273, hmr: false, watch: null },
  plugins: [
    {
      name: 'glass-snapshot',
      enforce: 'pre',
      load(id) {
        if (id.endsWith('/src/streetMaterials.ts')) return source
      },
    },
  ],
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (
    m.type() === 'error' ||
    /GL_INVALID|WebGL.*(?:error|context lost)|INVALID_(?:VALUE|OPERATION|ENUM)/i.test(m.text())
  )
    errors.push(m.text().slice(0, 250))
})
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url())
})

async function shot(label, x, z, yaw) {
  assert.ok(walkable(x, z), label)
  const hash = [1, x, z, 1.72, yaw, 0, 0, -1, 'explore'].join(',')
  if (page.url() === 'about:blank') {
    await page.goto(server.resolvedUrls.local[0] + '#' + hash)
    await page.waitForSelector('#load[hidden]', { state: 'attached' })
  } else {
    await page.evaluate(
      (hash) =>
        new Promise((resolve) => {
          addEventListener(
            'hashchange',
            () => requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            { once: true },
          )
          location.hash = hash
        }),
      hash,
    )
  }
  await page.keyboard.press('h')
  await page.waitForSelector('body.immersive', { state: 'attached' })
  const png = await page.locator('#view').screenshot({ path: directory + '/' + label + '.png' })
  await page.evaluate(async (src) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + src
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.width
    canvas.height = img.height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0)
    if (img.width !== 1440 || img.height !== 900) throw new Error('Unexpected capture size')
    const frames = (window.glassFrames ??= [])
    const pixels = ctx.getImageData(0, 0, img.width, img.height).data
    let min = 255,
      max = 0
    for (let i = 1; i < pixels.length; i += 4 * 113) {
      min = Math.min(min, pixels[i])
      max = Math.max(max, pixels[i])
    }
    if (max - min < 70) throw new Error('Blank or low-contrast frame')
    frames.push(pixels)
  }, png.toString('base64'))
  return png
}

// In pure yaw at fixed eye and zero pitch, every stationary reflected ray
// follows the same rotation as the room. Reproject into both neighbours
// before measuring the second difference. Translation has real parallax,
// so measure small symmetric steps without assuming a single scene depth.
function measure({ patches, angle }) {
  const [a, left, , right, before, after] = window.glassFrames
  window.glassFrames = []
  const f = 450 / Math.tan((55 * Math.PI) / 360)
  function rotate(img, x, y, s) {
    const u = x + 0.5 - 720,
      v = y + 0.5 - 450
    const c = Math.cos(angle),
      d = s * Math.sin(angle)
    const k = f / (f * c + u * d)
    const X = (u * c - f * d) * k + 719.5,
      Y = v * k + 449.5
    const ix = Math.floor(X),
      iy = Math.floor(Y),
      dx = X - ix,
      dy = Y - iy
    const i = 4 * (iy * 1440 + ix) + 1,
      j = i + 1440 * 4
    return (img[i] * (1 - dx) + img[i + 4] * dx) * (1 - dy) + (img[j] * (1 - dx) + img[j + 4] * dx) * dy
  }
  const rows = []
  for (const [name, x0, y0, w, h] of patches) {
    const metrics = [[], []]
    for (let y = y0; y < y0 + h; y++)
      for (let x = x0; x < x0 + w; x++) {
        const i = (y * 1440 + x) * 4 + 1
        metrics[0].push(Math.abs(a[i] - 0.5 * (rotate(left, x, y, -1) + rotate(right, x, y, 1))))
        metrics[1].push(Math.abs(a[i] - 0.5 * (before[i] + after[i])))
      }
    for (const [index, values] of metrics.entries()) {
      values.sort((a, b) => a - b)
      const mean = values.reduce((a, b) => a + b, 0) / values.length
      rows.push({
        name,
        step: ['yaw', 'strafe'][index],
        mean: +mean.toFixed(4),
        p999: +values[Math.floor(0.999 * values.length)].toFixed(2),
        pctAbove10: +((100 * values.filter((x) => x > 10).length) / values.length).toFixed(3),
        max: +values.at(-1).toFixed(2),
      })
    }
  }
  return rows
}

const rows = []
try {
  const angle = 0.01,
    step = 0.0005
  for (const [name, x, z, yaw, patches] of [
    [
      'street',
      4,
      -18.375,
      90,
      [
        ['flat', 430, 190, 580, 510],
        ['stone', 1080, 190, 65, 510],
      ],
    ],
    [
      'delza',
      11.25,
      -2.75,
      0,
      [
        ['bow', 735, 450, 95, 140],
        ['mullion', 932, 450, 20, 140],
        ['transom', 880, 210, 73, 102],
        ['disc', 680, 126, 80, 24],
      ],
    ],
  ]) {
    const initial = await shot(name, x, z, yaw)
    await shot(name + '-left', x, z, yaw - angle)
    const back = await shot(name + '-back', x, z, yaw)
    assert.ok(initial.equals(back), name + ' changed at identical pose')
    await shot(name + '-right', x, z, yaw + angle)
    const dx = step * Math.cos(yaw * rad),
      dz = step * Math.sin(yaw * rad)
    await shot(name + '-before', x - dx, z - dz, yaw)
    await shot(name + '-after', x + dx, z + dz, yaw)
    rows.push(...(await page.evaluate(measure, { patches, angle: angle * rad })))
  }
  console.table(rows)
  writeFileSync(directory + '/metrics.json', JSON.stringify({ angle, step, rows }, null, 2))
  assert.deepEqual(errors, [])
  for (const row of rows) {
    // The narrow, highly reflective metal control includes two bright edge pixels.
    const limit = row.name === 'stone' ? 3 : 0.2
    assert.ok(row.pctAbove10 < limit, row.name + ' discontinuity on ' + row.step)
    if (row.name === 'mullion') assert.ok(row.p999 < 14, 'Thin metal highlight shimmer')
    if (!baseline && row.name === 'flat') assert.ok(row.p999 < 8, 'Flat reflection shimmer')
    if (row.name === 'bow' || row.name === 'transom') assert.ok(row.p999 < 5, row.name + ' shimmer')
  }
  for (const name of ['flat', 'bow', 'transom'])
    assert.ok(
      rows.some((r) => r.name === name && r.step === 'strafe' && r.mean > 0),
      name + ' did not move',
    )
} finally {
  await browser.close()
  await server.close()
}
