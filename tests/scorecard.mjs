import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { plate, outline } from '../src/archive/scoring/ronde.ts'
const server = process.env.SITE_URL
  ? null
  : await preview({ base: '/paris-exposition/', preview: { host: '127.0.0.1', port: 4222 } })
const base = process.env.SITE_URL || server.resolvedUrls.local[0]
const path = '.test/scorecard'
mkdirSync(path, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      permissions: ['clipboard-read', 'clipboard-write'],
    })
    page.on('pageerror', (e) => {
      console.error(e)
      errors.push(e.message)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') {
        console.error(m.text())
        errors.push(m.text())
      }
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    page.setDefaultTimeout(18000)
    const shot = (name) =>
      page.screenshot({ path: path + '/' + width + '-' + name + '.jpg', quality: 94 })
    const loaded = () => page.waitForSelector('#load[hidden]', { state: 'attached' })
    await page.goto(
      base +
        '#0,' +
        [plate.x, plate.z, plate.y, plate.yaw, plate.pitch, 0, -1, 'explore'].join(',') +
        '&match=751',
    )
    await loaded()
    await page.locator('#score').click()
    await page.waitForSelector('body[data-ready=true]')
    assert.equal(new URL(page.url()).searchParams.get('study'), 'ronde')
    assert.equal(new URL(page.url()).searchParams.get('v'), new URL(base).searchParams.get('v'))
    console.log(width, await page.locator('.metrics').innerText())
    const trace = await page.evaluate((path) => {
      const c = document.createElement('canvas').getContext('2d')
      const polygon = new Path2D(path)
      return [
        [420, 107],
        [350, 91],
        [250, 296],
        [120, 11],
      ].map(([x, y]) => c.isPointInPath(polygon, x, y, 'evenodd'))
    }, outline)
    assert.deepEqual(trace, [false, true, false, false], 'Check the source trace holes and centre head')
    await page.evaluate(() => document.fonts.ready)
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    await shot('matched')
    const before = await page
      .locator('figure canvas')
      .last()
      .evaluate((c) => c.toDataURL())
    for (const [i, name] of [
      [1, 'landmarks'],
      [2, 'contours'],
      [3, 'overlay'],
    ]) {
      await page.locator('nav button').nth(i).click()
      assert.notEqual(
        await page
          .locator('figure canvas')
          .last()
          .evaluate((c) => c.toDataURL()),
        before,
      )
      await shot(name)
      await page.locator('.plates').screenshot({ path: path + '/' + width + '-plates-' + name + '.jpg' })
    }
    await page.locator('input').fill('100')
    assert.equal(
      await page
        .locator('figure canvas')
        .last()
        .evaluate((c) => c.toDataURL()),
      before,
    )
    await page.locator('#points summary').click()
    await page.locator('[data-point="10"]').click()
    assert.equal(await page.locator('[data-mode="1"]').getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('.reports').first().locator('article').count(), 2)
    await page.locator('footer a').last().click()
    await loaded()
    const share = async () => {
      await page.click('#share')
      await page.waitForSelector('#toast:not([hidden])')
      return page.evaluate(async () =>
        new URL(await navigator.clipboard.readText()).hash.split(',').slice(1, 4).map(Number),
      )
    }
    assert.deepEqual(await share(), [-33, 63.45, -3.7])
    await shot('quay')
    await page.keyboard.down('w')
    await page.waitForTimeout(260)
    await page.keyboard.up('w')
    await page.waitForSelector('#toast[hidden]', { state: 'attached' })
    const [x, , y] = await share()
    assert.ok(x > -33 && y === -3.7)
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server?.close()
}
