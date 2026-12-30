import { address } from './address.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { flightFloor } from '../src/world/model.ts'
import { comparisonViews } from '../src/archive/matches.ts'
import { mkdirSync, writeFileSync } from 'node:fs'
import { preview } from 'vite'
import { publishedSite } from '../tools/site.mjs'
const remote = process.argv.includes('--live') ? publishedSite : process.env.SITE_URL
const server = remote
  ? null
  : await preview({ base: '/paris-exposition/', preview: { host: '127.0.0.1', port: 4248 } })
const base = remote || server.resolvedUrls.local[0]
const b = await chromium.launch({ channel: 'chrome' })
const dir = process.env.QA_DIR || '.test/cameras'
mkdirSync(dir, { recursive: true })
const links = {}
const errors = []
try {
  for (const mobile of [false, true]) {
    const page = await b.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      deviceScaleFactor: mobile ? 3 : 1,
      hasTouch: mobile,
      isMobile: mobile,
    })
    page.setDefaultTimeout(13000)
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200))
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const click = async (s) => (mobile ? await page.tap(s) : await page.click(s))
    const open = async (url) => {
      await page.goto(url)
      await page.waitForSelector('#load[hidden]', { state: 'attached' })
      await page.evaluate(() => document.fonts.ready)
    }
    const share = () => address(page)
    const point = (url) => new URL(url).hash.slice(1).split(',').slice(1, 3).map(Number)
    await open(base)
    for (const m of comparisonViews) {
      await click('#archiveBtn')
      await page.locator('.tile[data-photo="' + m.id + '"]').waitFor()
      await click('.tile[data-photo="' + m.id + '"]')
      await click('#comparePhoto')
      await page.waitForSelector('#original')
      await page.locator('#original').evaluate((i) => i.decode())
      assert.equal(await page.getAttribute('#pair', 'data-photo'), m.id)
      assert.ok(await page.isHidden('#stick'))
      const a = await page.locator('#frame').boundingBox(),
        c = await page.locator('#view').boundingBox()
      assert.equal(a.width, c.width)
      assert.equal(a.height, c.height)
      assert.ok(mobile ? a.y + a.height <= c.y : a.x + a.width <= c.x)
      assert.ok(c.y + c.height <= (await page.locator('#pairCredit').boundingBox()).y)
      await page.waitForTimeout(350)
      await page.screenshot({
        path: dir + '/' + (mobile ? 'phone-' : 'full-') + m.id + '.jpg',
        quality: 94,
      })
      const link = await share()
      assert.ok(link.includes('match=' + m.id))
      if (!mobile) {
        links[m.id] = link
        console.log(link)
        await page.goto('about:blank')
        await open(link)
        await page.waitForSelector('#closePair')
        assert.equal(await share(), link)
      }
      await click('#closePair')
      await click('#stepIn')
      await page.waitForSelector('#lightbox', { state: 'hidden' })
      assert.ok(await page.isHidden('#pair'))
      const departure = await share()
      assert.ok(!departure.includes('match='))
      const fields = new URL(departure).hash.split(',')
      assert.equal(+fields[6], Number(!!m.flight), m.id + ' departure mode')
      const height = m.flight ? Math.max(m.eye, flightFloor(m.x, m.z)) : 1.62
      assert.ok(Math.abs(+fields[3] - height) < 0.001, m.id + ' departure height')
      assert.deepEqual(
        point(departure),
        [m.x, m.z].map((n) => +n.toFixed(4)),
      )
      if (mobile) {
        const cd = await page.context().newCDPSession(page)
        const pad = await page.locator('#stick').boundingBox()
        await cd.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x: pad.x + 46, y: pad.y + 8 }],
        })
        await page.waitForTimeout(430)
        await cd.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      } else {
        await page.keyboard.down('w')
        await page.waitForTimeout(430)
        await page.keyboard.up('w')
      }
      const [x, z] = point(await share())
      const distance = Math.hypot(x - m.x, z - m.z)
      console.log(
        m.id,
        mobile ? 'phone' : 'desktop',
        'pair size',
        c.width,
        c.height,
        'moved',
        distance.toFixed(2),
        'm',
      )
      assert.ok(distance > 0.1)
    }
    await page.close()
  }
  assert.deepEqual(errors, [])
  writeFileSync(dir + '/links.json', JSON.stringify(links, null, 2) + '\n')
} finally {
  console.log('browser errors', errors.slice(0, 3))
  await b.close()
  await server?.close()
}
