import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const server = process.env.SITE_URL
  ? null
  : await preview({
      base: '/paris-exposition/',
      preview: { host: '127.0.0.1', port: 4207, strictPort: true },
    })
const site = process.env.SITE_URL || server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome' })
const folder = '.test/summer'
mkdirSync(folder, { recursive: true })
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: 'no-preference',
})
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 300))
})
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url())
})
async function open(pose) {
  await page.goto('about:blank')
  await page.goto(site + '#' + pose)
  await page.waitForSelector('#load[hidden]', { state: 'attached' })
  await page.waitForTimeout(375)
}
async function walking(x, z, yaw, pitch) {
  await open([1, x, z, 1.72, yaw, pitch, 0, -1, 'explore'].join(','))
  await page.keyboard.press('h')
  await page.waitForTimeout(300)
}
const shot = (label) => page.locator('#view').screenshot({ path: folder + '/' + label + '.png' })
try {
  // Take two real frames, with a fixed eye. Compare only the sky between
  // the shops and a control on the road clear of the animated water.
  await walking(0, 0, 0, 0)
  const first = await shot('avenue')
  await page.waitForTimeout(3400)
  const next = await shot('drift')
  const means = await page.evaluate(
    async (images) => {
      const c = document.createElement('canvas')
      c.width = 1440
      c.height = 900
      const ctx = c.getContext('2d', { willReadFrequently: true })
      const pixels = []
      for (const src of images) {
        const i = new Image()
        i.src = 'data:image/png;base64,' + src
        await i.decode()
        ctx.drawImage(i, 0, 0)
        pixels.push(ctx.getImageData(0, 0, 1440, 900).data)
      }
      function delta(top) {
        let sum = 0,
          total = 0
        for (let y = top; y < top + 180; y++)
          for (let x = 450; x < 990; x++) {
            const green = (y * 1440 + x) * 4 + 1
            sum += Math.abs(pixels[0][green] - pixels[1][green])
            total++
          }
        return sum / total
      }
      return { sky: delta(0), road: delta(680) }
    },
    [first, next].map((p) => p.toString('base64')),
  )
  console.log('Mean change on a 0–255 scale', means)
  assert.ok(means.sky > 0.4 && means.sky < 18, 'Clouds must move gently')
  assert.ok(means.road < 0.1, 'Ground should remain stable')
  for (const [name, ...args] of [
    ['arch', 17, -2.5, -70, 4],
    ['street', 2, 1, 157, 2],
    ['seine', -11, 0, -82, 7],
    ['kerb', 5.45, -1, 25, -53],
    ['threshold', 11.25, -2.8, 0, -18],
  ]) {
    await walking(...args)
    await shot(name)
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await walking(0, 0, 0, 0)
  const still = await shot('still')
  await page.waitForTimeout(800)
  assert.ok(still.equals(await shot('still-later')), 'Reduced motion should freeze the view')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await open('0,18.148,6.642,1.72,-22.581,1.108,0,-1,explore&match=A45530')
  await page.waitForSelector('#closePair')
  const plate = await shot('plate')
  await page.waitForTimeout(800)
  assert.ok(plate.equals(await shot('plate-later')), 'Historical view must stay still')
  assert.deepEqual(errors, [])
  console.log('Summer walk, cloud motion, reduced motion and static A45530 passed')
} finally {
  await browser.close()
  await server?.close()
}
