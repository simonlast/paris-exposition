// Run against the production build or SITE_URL. Moving the camera by 0.6 mm
// across a boundary should only affect a few antialiased edge pixels.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { matches } from '../src/matches.ts'
import { walkable } from '../src/model.ts'
import { sunAt } from '../src/renderer/sky.ts'

const server = process.env.SITE_URL
  ? null
  : await preview({
      base: '/paris-exposition/',
      preview: { host: '127.0.0.1', port: 4209, strictPort: true },
    })
const site = process.env.SITE_URL || server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({
  viewport: { width: 1120, height: 700 },
  reducedMotion: 'reduce',
  permissions: ['clipboard-read', 'clipboard-write'],
})
const folder = '.test/shadow-walk'
mkdirSync(folder, { recursive: true })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 300))
})
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url())
})

// Follow the same renderer and cached shadow map throughout. A page reload
// would never test a cached map moving while walking through the passage.
async function frame(label, x, z, yaw, pitch, flight = false) {
  if (!flight) assert.ok(walkable(x, z), label + ' must be reachable')
  const hash = [1, x, z, flight ? -3 : 1.72, yaw, pitch, Number(flight), -1, 'explore'].join(',')
  if (page.url() === 'about:blank') {
    await page.goto(site + '#' + hash)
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
  const pixels = await page
    .locator('#view')
    .screenshot({ path: folder + '/' + label + '.png', animations: 'disabled' })
  return pixels.toString('base64')
}
// Reproduce the reported walk using the real archive exit and controls.
// The camera reaches the parapet, then slides along it past z = 18 m.
async function backAway() {
  const m = matches.find(({ id }) => id === 'A45530')
  await page.goto('about:blank')
  await page.goto(
    site + '#' + [m.stop, m.x, m.z, m.y, m.yaw, m.pitch, 0, -1, 'explore'].join(',') + '&match=' + m.id,
  )
  await page.waitForSelector('#load[hidden]', { state: 'attached' })
  await page.click('#fromHere')
  await page.keyboard.press('h')
  await page.keyboard.down('Shift')
  await page.keyboard.down('s')
  try {
    for (let i = 0; i < 3; i++) {
      await page.waitForTimeout(1100)
      await page.locator('#view').screenshot({ path: folder + '/reverse-' + i + '.png' })
    }
  } finally {
    await page.keyboard.up('s')
    await page.keyboard.up('Shift')
  }
  await page.keyboard.press('h')
  await page.click('#share')
  await page.waitForFunction(() => document.querySelector('#toast').textContent === 'View link copied')
  const url = await page.evaluate(() => navigator.clipboard.readText())
  const [, x, z, , , , flight] = new URL(url).hash.split(',').map(Number)
  assert.ok(flight === 0 && walkable(x, z) && z > 18 && x > 19, 'Unexpected reverse walk ' + url)
  console.log('Backwards from DELZA', url)
}

async function difference(images) {
  return page.evaluate(async (images) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    const data = []
    for (const src of images) {
      const image = new Image()
      image.src = 'data:image/png;base64,' + src
      await image.decode()
      canvas.width = image.width
      canvas.height = image.height
      ctx.drawImage(image, 0, 0)
      data.push(ctx.getImageData(0, 0, canvas.width, canvas.height).data)
    }
    let sum = 0,
      changed = 0
    const [a, b] = data
    for (let i = 0; i < a.length; i += 4) {
      const d =
        (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) / 3
      sum += d
      if (d > 10) changed++
    }
    return { mean: (4 * sum) / a.length, percent: (400 * changed) / a.length }
  }, images)
}
try {
  const sun = sunAt(169, 17.5, 48.863646, 2.313536, 4)
  const tileZ = (9 * Math.hypot(sun.x, sun.z) - 18 * sun.z) / -sun.x
  const failures = []
  for (const [name, x, z, yaw, pitch, lateral] of [
    ['delza', 18, 6, -23, 2],
    ['tile', 18, tileZ, -23, 2],
    ['radius', 18, 14, -23, 2],
    ['shop', 18, 18, -23, 2],
    ['north', 2, -36, 180, -7],
    ['south', 2, 80, 0, 0],
    // Same x and altitude as the last shot. The former cache expired at +27 m.
    ['quay', 2, 107.0003, -47, -4],
    ['side', 21, 75, -21, -5, true],
    ['abutment', 21, 62, -21, -5, true],
  ]) {
    const dx = lateral ? 0.0003 : 0,
      dz = lateral ? 0 : 0.0003
    const a = await frame(name + '-before', x - dx, z - dz, yaw, pitch)
    const b = await frame(name + '-after', x + dx, z + dz, yaw, pitch)
    const { mean, percent } = await difference([a, b])
    console.log(name, 'mean', mean.toFixed(3), 'pixels >10', percent.toFixed(3) + '%')
    // Contact boundaries include the deck and abutment geometry.
    const contact = ['south', 'side', 'abutment'].includes(name)
    if (mean <= 0 || mean > (contact ? 0.88 : 0.45) || percent > (contact ? 1.1 : 0.7))
      failures.push(name)
  }
  // Travel along the west side of the span. Start at the centre of the
  // 48 m light-space tile so its 9 m threshold is crossed between captures.
  const station = (distance) => (distance * Math.hypot(sun.x, sun.z) + 29 * sun.z) / -sun.x
  await frame('span-start', -29, station(48), 48, 4, true)
  const pair = []
  for (const offset of [-0.0003, 0.0003])
    pair.push(await frame('span-' + offset, -29, station(57) + offset, 48, 4, true))
  const span = await difference(pair)
  console.log('span', span)
  if (span.mean <= 0 || span.mean > 0.45 || span.percent > 0.7) failures.push('span')
  await backAway()
  assert.deepEqual(errors, [])
  assert.deepEqual(failures, [], 'Inspect shadow transitions in ' + folder)
} finally {
  await browser.close()
  await server?.close()
}
