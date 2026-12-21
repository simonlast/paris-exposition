// One warm walk through the independent camera census. Share/reload
// checks remain cold in snapshots.mjs.
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { shopViews } from '../tools/shopViews.mjs'
import { shopFaces } from '../src/shopGuide.ts'
import { future } from '../src/future.ts'
import { displays, museumViews, secondViews } from '../src/shopDisplays.ts'
import { publishedSite } from '../tools/site.mjs'

const live = process.argv.includes('--live')
const server = live
  ? undefined
  : await preview({ base: '/paris-exposition/', preview: { host: '127.0.0.1', port: 4261 } })
const base = server?.resolvedUrls.local[0] ?? publishedSite
const dir = process.env.QA_DIR || '.test/shopWalk'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch ? { width: 393, height: 852 } : { width: 1440, height: 900 },
      hasTouch: touch,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    const views = shopViews()
    await page.goto(base + '#' + views.ENStreet5)
    await page.waitForSelector('#load[hidden]', { state: 'attached' })
    await page.evaluate(() => document.fonts.ready)
    const tag = touch ? 'touch' : 'desktop'
    let visited = 0
    for (const [id, hash] of Object.entries(views)) {
      if (
        touch &&
        ![
          'WNStreet2',
          'WNRiver2',
          'ESStreet2',
          'ENStreet5',
          'ENStreet6',
          'ENRiver3',
          'WSEnd2',
          'WSEnd4',
          'WSRiver7',
          'WSStreet7',
          'WNStreet7',
          'WNEnd2',
          'ESRiver6',
          'ESStreet4',
        ].includes(id)
      )
        continue
      const shop = shopFaces.find((f) => f.id === id)
      await page.goto(base + '#' + hash)
      await page.waitForFunction(
        (num) => document.querySelector('#zone.shop')?.textContent.startsWith('№ ' + num + ' · '),
        shop.number,
        { timeout: 3500 },
      )
      const caption = await page.locator('#zone').innerText()
      if (!['ENStreet3', 'WNStreet4'].includes(id))
        assert.ok(caption.includes(shop.name), id + ' ' + caption)
      assert.ok(
        await page.locator('#zone').evaluate((e) => e.getBoundingClientRect().right <= innerWidth),
        id,
      )
      if (['ENStreet5', 'ENRiver3', 'WSEnd2', 'WSEnd4'].includes(id))
        await page.screenshot({ path: dir + '/' + tag + id + '.jpg' })
      const click = async (sel) => (touch ? page.tap(sel) : page.click(sel))
      await click('#details')
      assert.ok((await page.innerText('#notes')).includes(displays[id]), id)
      const links = await page
        .locator('#notes .links a')
        .evaluateAll((items) => items.map((a) => a.getAttribute('href')))
      const sources = [museumViews[id], secondViews[id], 'CNAM-V-21', 'CNAM-V-22'].filter(Boolean)
      assert.deepEqual(
        links,
        sources.map((key) => future.find((s) => s.id === key).source),
        id,
      )
      if (['ENStreet6', 'WNStreet4', 'ESStreet1'].includes(id))
        await page.screenshot({ path: dir + '/' + tag + id + 'Notes.jpg' })
      await click('#closeNotes')
      visited++
    }
    await page.goto(base + '#1,0,0,1.62,90,0,0,-1,explore')
    await page.waitForSelector('#zone:not(.shop)')
    assert.deepEqual(errors, [])
    console.log(tag, visited, 'shop captions, field notes and returns')
    await page.close()
  }
} finally {
  await browser.close()
  await server?.close()
}
