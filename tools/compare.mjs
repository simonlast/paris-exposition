import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { matches } from '../src/matches.ts'

const server = process.env.SITE_URL
  ? null
  : await createServer({ server: { host: '127.0.0.1', port: 4217 }, logLevel: 'error' })
await server?.listen()
const url = process.env.SITE_URL || server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome' })
const dir = '.test/comparisons'
mkdirSync(dir, { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1120 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  for (const m of matches) {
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
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server?.close()
}
