import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { matches } from '../src/matches.ts'

// Compare contrast across broad facets in the paired A45530 crops.
// Use ratios of neighbouring strips, since exposure and colour on the
// autochrome vary. A geometrically correct cut can still look flat.
async function checkJamb(page, jpeg, left) {
  const samples = await page.evaluate(
    async ({ src, pairs }) => {
      const img = new Image()
      img.src = 'data:image/jpeg;base64,' + src
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(img, 0, 0)
      function mean(x, y) {
        const { data } = ctx.getImageData(x - 12, y, 24, 405)
        let sum = 0
        for (let i = 0; i < data.length; i += 4) sum += data[i] + data[i + 1] + data[i + 2]
        return sum / ((3 * data.length) / 4)
      }
      return pairs.flatMap(([a, b]) =>
        [430, 840, 1245].map((y) =>
          [0, 912].map((offset) => {
            const dark = mean(offset + a, y),
              light = mean(offset + b, y)
            return (light - dark) / (light + dark)
          }),
        ),
      )
    },
    {
      src: jpeg.toString('base64'),
      pairs: left
        ? [[440, 501]]
        : [
            [328, 400],
            [590, 685],
          ],
    },
  )
  for (const [plate, rendered] of samples) {
    console.log('Jamb contrast, plate and model', plate.toFixed(3), rendered.toFixed(3))
    assert.ok(
      plate > 0.08 && rendered > 0.6 * plate && rendered < 1.55 * plate,
      'Inspect facet lighting on the ' + (left ? 'left' : 'right') + ' jamb',
    )
  }
}

const west = process.argv.includes('--west')
const details = west || process.argv.includes('--details')
if (details && process.env.SITE_URL)
  throw Error('Detail renders require a local checkout. Unset SITE_URL.')
const server = process.env.SITE_URL
  ? null
  : await createServer({ server: { host: '127.0.0.1', port: 4217 }, logLevel: 'error' })
await server?.listen()
const url = process.env.SITE_URL || server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome' })
const dir = process.env.COMPARE_DIR || '.test/comparisons'
mkdirSync(dir, { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1120 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  for (const m of matches) {
    if (west && !['751', 'A73764X'].includes(m.id)) continue
    await page.goto(url + '#1,0,0,1.72,0,0,0,-1,explore&match=' + m.id)
    await page.waitForSelector('#load[hidden]', { state: 'attached' })
    await page.waitForSelector('#query', { state: 'attached' })
    await page.waitForFunction(
      (id) => document.getElementById('original').src.endsWith(id + '.jpg'),
      m.id,
    )
    await page.evaluate(async () => {
      await document.fonts.ready
      await document.getElementById('original').decode()
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    const a = await page.locator('#original').boundingBox(),
      b = await page.locator('#view').boundingBox()
    assert.equal(a.width, b.width)
    assert.equal(a.height, b.height)
    assert.ok(Math.abs(b.width / b.height - m.aspect) < 0.004)
    await page.screenshot({
      path: dir + '/' + m.id + '.jpg',
      quality: 96,
      clip: { x: a.x, y: a.y - 25, width: b.x - a.x + b.width, height: b.height + 25 },
    })
    console.log(dir + '/' + m.id + '.jpg')
  }
  if (details) {
    // A bare page loads the same scene without starting the walking controls.
    await page.route('**/study.html', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><meta charset="utf-8">
       <style>body{background:#162f31;color:#fff;font:17px system-ui;margin:16px;display:flex;gap:12px}figure{margin:0}canvas{display:block;margin-top:10px}</style>
       <figure><span></span><canvas id="scan"></canvas></figure>
       <figure>Reconstruction · same camera and crop<canvas id="model"></canvas></figure>`,
      }),
    )
    await page.setViewportSize({ width: 1920, height: 2240 })
    await page.goto(url + 'study.html')
    await page.evaluate(async () => {
      const { world } = await import('/src/world.ts')
      window.drawDetail = await world(document.querySelector('#model'))
    })
    // Scan size and crop rectangle in the registration tests' pixel coordinates.
    for (const [id, label, width, height, x, y, w, h] of [
      ['751', 'Passage', 8470, 6167, 6520, 2660, 1950, 2270],
      ['751', 'Ironwork', 8470, 6167, 4850, 2500, 1870, 1744],
      ['751', 'Candelabrum', 8470, 6167, 6390, 1040, 1220, 2100],
      ['751', 'Landing', 8470, 6167, 4100, 4120, 3330, 1350],
      ['A73764X', 'Moorings', 2560, 1900, 1590, 625, 970, 790],
      ['A45530', 'DELZA facade', 2560, 1900, 631, 965, 932, 795],
      ['A45530', 'DELZA left jamb', 2560, 1900, 641, 1040, 306, 684],
      ['A45530', 'DELZA right jamb', 2560, 1900, 1250, 1010, 320, 710],
      ['A45530', 'DELZA window', 2560, 1900, 855, 1331, 492, 405],
      ['A45530', 'DELZA', 1180, 876, 397, 497, 218, 164],
      ['A45530', 'DELZA ornament', 1180, 876, 398, 508, 96, 82],
      ['A47154', 'LINA MOUTON', 1180, 876, 923, 434, 218, 106],
      ['A47195', 'L ACROPOLE', 1135, 1530, 169, 475, 798, 134],
      ['A47195', 'Relief', 1135, 1530, 235, 0, 664, 464],
    ]) {
      if (west && !['751', 'A73764X'].includes(id)) continue
      const m = matches.find((m) => m.id === id)
      const crop = { width, height, x, y, w, h }
      const clip = await page.evaluate(
        async ({ m, label, crop }) => {
          const img = new Image()
          img.src = './photos/full/' + m.id + '.jpg'
          await img.decode()
          if (m.id === 'A45530' && (img.naturalWidth !== 2560 || img.naturalHeight !== 1900))
            throw Error('Expected the full 2560 × 1900 plate for A45530')
          const source = document.querySelector('#scan'),
            target = document.querySelector('#model')
          document.querySelector('span').textContent =
            label + (m.id === '751' ? ' · Agence Rol · ' : ' · 1925 · ') + m.id
          const { width, height, x, y, w, h } = crop
          const sx = img.naturalWidth / width,
            sy = img.naturalHeight / height
          source.width = 900
          source.height = Math.round((900 * h) / w)
          target.style.width = source.width + 'px'
          target.style.height = source.height + 'px'
          source
            .getContext('2d')
            .drawImage(img, x * sx, y * sy, w * sx, h * sy, 0, 0, source.width, source.height)
          window.drawDetail(m, 0, m, crop)
          return {
            x: 0,
            y: 0,
            width: 1844,
            height: Math.ceil(target.getBoundingClientRect().bottom) + 16,
          }
        },
        { m, label, crop },
      )
      assert.ok(clip.height <= page.viewportSize().height, 'Incomplete crop: ' + label)
      const path = dir + '/' + id + '-' + label.toLowerCase().replaceAll(' ', '-') + '.jpg'
      const pair = await page.screenshot({ path, quality: 97, clip })
      if (label.endsWith('jamb')) await checkJamb(page, pair, label.includes('left'))
      console.log(path)
    }
    if (west)
      for (const [name, x, z, y, yaw, pitch] of [
        ['mouth', -31, 60.25, -5.25, 94, 12],
        ['oblique', -27, 50, -4, 142, 13],
        ['balcony', -17.4, 60, 1.72, -65, 0],
        ['west', -49, 30, -2, 120, 3],
        ['bow', -61, 35, -3.2, 159, 0],
        ['span', -29, 42, -3, 48, 4],
        ['lamps', -17.7, 49, 1.72, -155, 25],
        ['return', -29, 63, -4, 76, 10],
        ['water', -90, 17, 2, 95, 0],
      ]) {
        const frame = await page.evaluate(
          ({ x, z, y, yaw, pitch }) => {
            const c = document.querySelector('#model')
            c.style.width = '1440px'
            c.style.height = '900px'
            window.drawDetail({ x, z, y, yaw, pitch }, 1500)
            return c.toDataURL('image/jpeg', 0.965).split(',')[1]
          },
          { x, z, y, yaw, pitch },
        )
        writeFileSync(dir + '/' + name + '.jpg', Buffer.from(frame, 'base64'))
      }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server?.close()
}
