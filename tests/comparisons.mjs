import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync } from 'node:fs'
import { comparisonViews } from '../src/matches.ts'
const server = process.env.SITE_URL
  ? null
  : await preview({ base: '/paris-exposition/', preview: { host: '127.0.0.1', port: 4245 } })
const site = process.env.SITE_URL || server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome' })
mkdirSync('.test/gallery', { recursive: true })
const errors = []
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const mobile = width === 390
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
      permissions: ['clipboard-read', 'clipboard-write'],
    })
    const click = (s) => (mobile ? p.tap(s) : p.click(s))
    p.setDefaultTimeout(20000)
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text())
        console.error(m.text())
      }
    })
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const shot = (name) =>
      p.screenshot({ path: '.test/gallery/' + width + '-' + name + '.jpg', quality: 92 })
    await p.goto(site)
    await p.waitForSelector('#load[hidden]', { state: 'attached' })
    await click('#comparisonsBtn')
    const thumbs = p.locator('.pairThumb')
    assert.equal(await thumbs.count(), comparisonViews.length)
    await p.waitForFunction(() => !document.querySelector('.pairThumb canvas[hidden]'))
    await p.waitForFunction(() =>
      [...document.querySelectorAll('.pairThumb img')].every((im) => im.complete && im.naturalWidth > 0),
    )
    assert.ok(
      await p.evaluate(() =>
        [...document.querySelectorAll('.pairThumb canvas')].every((c) =>
          c
            .getContext('2d')
            .getImageData(0, 0, c.width, c.height)
            .data.some((v, i) => i % 4 === 1 && v > 60),
        ),
      ),
    )
    await shot('grid')
    await click('#share')
    const link = await p.evaluate(() => navigator.clipboard.readText())
    assert.match(link, /,comparisons&/)
    await click('.pairThumb')
    await p.waitForSelector('#inspection[open]')
    await p.waitForFunction(() => document.querySelector('#simDetail').width >= 600)
    await p.evaluate(() => document.getElementById('scanDetail').decode())
    const pixels = () =>
      p.evaluate(() => document.querySelector('#simDetail').toDataURL('image/jpeg', 0.4))
    const base = await pixels()
    await shot('pair')
    await click('#twin .frame')
    await p.waitForFunction(() => document.getElementById('fitPair').textContent === '2.5×')
    await p.waitForTimeout(140)
    assert.notEqual(await pixels(), base)
    await shot('zoom')
    await click('#inspectShare')
    await p.waitForSelector('#inspectNotice:not([hidden])')
    const detail = await p.evaluate(() => navigator.clipboard.readText())
    const crop = await p.locator('#scanDetail').evaluate((el) => el.style.transform)
    assert.match(decodeURIComponent(detail), /detail=A45530,2.5,/)
    await p.goto('about:blank')
    await p.goto(detail)
    await p.waitForSelector('#inspection[open]')
    await p.waitForFunction(() => document.getElementById('simDetail').width >= 600)
    assert.equal(await p.innerText('#fitPair'), '2.5×')
    assert.equal(await p.locator('#scanDetail').evaluate((el) => el.style.transform), crop)
    await p.evaluate(() => document.getElementById('scanDetail').decode())
    await click('#fitPair')
    await click('#inspectPrev')
    assert.equal(
      await p.innerText('#inspectIndex'),
      comparisonViews.length + ' / ' + comparisonViews.length,
    )
    await click('#inspectNext')
    const ids = []
    for (let i = 0; i < comparisonViews.length; i++) {
      await p.evaluate(() => document.getElementById('scanDetail').decode())
      ids.push((await p.innerText('#inspectTitle')).split(' · ').at(-1))
      assert.ok(
        await p.evaluate(() =>
          [...document.querySelectorAll('.frame,.inspectBar button,nav button')].every((n) => {
            const r = n.getBoundingClientRect()
            return r.left >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1
          }),
        ),
      )
      if (mobile) await click('#inspectNext')
      else await p.keyboard.press('ArrowRight')
    }
    assert.deepEqual(ids.sort(), comparisonViews.map((m) => m.id).sort())
    await click('#inspectEnter')
    await p.waitForSelector('#fromHere')
    assert.match(await p.innerText('#historical'), /A45530/)
    await click('#fromHere')
    await click('#comparisonsBtn')
    await click('.cardActions button')
    await p.waitForSelector('#fromHere')
    await p.goto('about:blank')
    await p.goto(link)
    await p.waitForSelector('#comparisons:not([hidden])')
    console.log(width, link, ids.length, 'pairs')
    await p.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server?.close()
}
