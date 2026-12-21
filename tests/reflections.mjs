import { chromium } from 'playwright'
import * as T from 'three'
import assert from 'node:assert/strict'
import { deck, eastAxis, eastCentral } from '../src/model.ts'
import { delzaFrame } from '../src/drapery.ts'
import { preview } from 'vite'
import { mkdirSync } from 'node:fs'
mkdirSync('.test', { recursive: true })
const server = process.env.SITE_URL
  ? null
  : await preview({
      base: '/paris-exposition/',
      preview: { host: '127.0.0.1', port: 4207, strictPort: true },
    })
const base = process.env.SITE_URL || server.resolvedUrls.local[0]
const name = process.env.SITE_URL ? 'public' : 'local'
const b = await chromium.launch({ channel: 'chrome' })
const page = await b.newPage({
  viewport: { width: 1440, height: 900 },
  permissions: ['clipboard-read', 'clipboard-write'],
})
const failures = []
page.on('pageerror', (e) => failures.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') failures.push(m.text().slice(0, 250))
})
async function sample(label) {
  await page.click('#share')
  await page.waitForFunction(() => document.querySelector('#toast').textContent === 'View link copied')
  const link = await page.evaluate(() => navigator.clipboard.readText())
  const [, x, z, height, yaw, pitch] = new URL(link).hash.split(',').map(Number)
  await page.keyboard.press('h')
  await page.waitForSelector('#toast', { state: 'hidden' })
  await page.waitForTimeout(220)
  const path = '.test/' + name + '-' + label + '.png'
  const shot = await page.screenshot({ path })
  const cam = new T.PerspectiveCamera(55, 1440 / 900, 0.12, 2500)
  cam.position.set(x, height + deck(x, z) + 0.174, z)
  cam.rotation.set((pitch * Math.PI) / 180, (-yaw * Math.PI) / 180, 0, 'YXZ')
  cam.updateMatrixWorld()
  const xy = (u, y, d) => {
    const p = new T.Vector3(11.25 + u, deck(0, eastAxis - eastCentral.half) + y, delzaFrame.z + d).project(cam)
    return [Math.round((p.x + 1) * 720), Math.round((1 - p.y) * 450)]
  }
  const grid = (xl, xr, lo, hi, d) => {
    const out = []
    for (let yy = lo; yy < hi; yy += 0.012)
      for (let xx = xl; xx < xr; xx += 0.012) out.push(xy(xx, yy, d))
    return out
  }
  // Follow the same patches in world space across the moving camera.
  // Sample both panes and a reference area on the opaque enamel.
  const grids = [
    grid(-1.24, -0.8, 2.54, 3.21, 0.085),
    grid(0.78, 1.19, 2.58, 3.152, 0.085),
    grid(0.025, 0.46, 1.22, 2, 0.24),
    grid(0.68, 0.99, 1.19, 2, 0.228),
    grid(-0.25, 0.25, 3.376, 3.49, 0.2055),
  ]
  const pixels = await page.evaluate(
    async ({ grids, img }) => {
      const photo = new Image()
      photo.src = 'data:image/png;base64,' + img
      await photo.decode()
      const c = document.createElement('canvas')
      c.width = 1440
      c.height = 900
      const ctx = c.getContext('2d')
      ctx.drawImage(photo, 0, 0)
      const data = ctx.getImageData(0, 0, 1440, 900).data
      return grids.map((grid) => grid.map(([x, y]) => data[(y * 1440 + x) * 4 + 1]))
    },
    { grids, img: shot.toString('base64') },
  )
  await page.keyboard.press('h')
  await page.waitForTimeout(150)
  console.log(label, x, z, pitch, yaw)
  return { x, pixels }
}
try {
  await page.goto(base + '#1,10.38,-3.32,1.72,0,12,0,-1,explore')
  await page.waitForSelector('#load[hidden]', { state: 'attached' })
  const a = await sample('glassLeft')
  await page.keyboard.down('Shift')
  await page.keyboard.down('d')
  await page.waitForTimeout(412)
  await page.keyboard.up('d')
  await page.keyboard.up('Shift')
  await page.waitForTimeout(250)
  const r = await sample('glassRight')
  assert.ok(r.x - a.x > 1.1)
  const difference = r.pixels.map(
    (row, i) => row.reduce((sum, x, j) => sum + Math.abs(x - a.pixels[i][j]), 0) / row.length,
  )
  console.log(
    'Mean changes over upper pane left/right, lower left/right, control on disc',
    difference.map((n) => n.toFixed(2)),
  )
  assert.ok(Math.max(...difference.slice(0, 2)) > 3 && Math.max(...difference.slice(2, 4)) > 3)
  assert.ok(difference[4] < Math.max(...difference.slice(0, 2)))
  assert.deepEqual(failures, [])
} finally {
  await b.close()
  await server?.close()
}
