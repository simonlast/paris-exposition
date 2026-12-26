// Render every face from the footway in one scene load. Public sharing and
// fresh-document checks remain in tests/snapshots.mjs with the same names.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { shopViews } from './shopViews.mjs'

const dir = process.env.QA_DIR || '.test/shopSurvey'
mkdirSync(dir, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1' }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/shopSurvey.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><canvas style="width:960px;height:640px"></canvas>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'shopSurvey.html')
  await page.evaluate(async () => {
    const { world } = await import('/src/app/world.ts')
    window.drawShop = await world(document.querySelector('canvas'))
  })
  const views = shopViews()
  for (const name of Object.keys(views).sort()) {
    const [, x, z, y, yaw, pitch] = views[name].split(',').map(Number)
    const data = await page.evaluate(
      (v) => {
        const canvas = document.querySelector('canvas')
        window.drawShop(v, 0)
        return canvas.toDataURL('image/jpeg', 0.95).split(',')[1]
      },
      { x, z, y, yaw, pitch },
    )
    const bytes = Buffer.from(data, 'base64')
    assert.ok(bytes.length > 10000, 'Empty view ' + name)
    writeFileSync(dir + '/' + name + '.jpg', bytes)
  }
  assert.deepEqual(errors, [])
  console.log(Object.keys(views).length, 'shop views in', dir)
} finally {
  await browser.close()
  await server.close()
}
