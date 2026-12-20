import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

const file = pathToFileURL('.test/Paris-1925-Laser-Study.html').href
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 568],
    [820, 700],
  ]) {
    const p = await browser.newPage({ viewport: { width, height } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 300))
    })
    p.setDefaultTimeout(6500)
    await p.goto(file)
    await p.waitForSelector('canvas[data-ready=true]').catch((e) => {
      console.log(errors)
      throw e
    })
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth))
    const box = await p.locator('canvas').boundingBox(),
      w = box.width,
      h = box.height
    const capture = async (key) => {
      const buf = await p.screenshot({ path: '.test/survey-' + width + key + '.png' })
      return p.evaluate(async (data) => {
        const image = await createImageBitmap(
          await (await fetch('data:image/png;base64,' + data)).blob(),
        )
        const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d')
        ctx.drawImage(image, 0, 0)
        const samples = ctx.getImageData(
          10,
          80,
          Math.min(innerWidth, document.querySelector('canvas').offsetWidth) - 20,
          document.querySelector('canvas').offsetHeight - 160,
        ).data
        const hash = await crypto.subtle.digest('SHA-256', samples)
        return new Uint8Array(hash).join(',')
      }, buf.toString('base64'))
    }
    const a = await capture('model')
    const click = async (name) => p.getByRole('button', { name, exact: true }).click()
    await click('Overlay')
    const b = await capture('overlay')
    assert(await p.locator('#key').isVisible())
    await click('Survey')
    const c = await capture('survey')
    await click('Sculpture')
    await p.mouse.move(w * 0.5, h * 0.5)
    await p.mouse.down()
    await p.mouse.move(w * 0.3, h * 0.5, { steps: 3 })
    await p.mouse.up()
    const d = await capture('turned')
    assert.equal(new Set([a, b, c, d]).size, 4)
    await click('Reset')
    await p.mouse.move(2, 3)
    await p.evaluate(() => scrollTo(0, 0))
    assert.equal(await capture('reset'), a)
    assert.deepEqual(errors, [])
    console.log(width, 'passed')
    await p.close()
  }
} finally {
  await browser.close()
}
