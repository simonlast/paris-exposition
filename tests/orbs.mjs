import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { matches } from '../src/matches.ts'
import { walkable } from '../src/model.ts'
import { preview } from 'vite'
const server = process.env.SITE_URL
  ? null
  : await preview({
      base: '/paris-exposition/',
      preview: { host: '127.0.0.1', port: 4207, strictPort: true },
    })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 393, height: 852 } : { width: 1270, height: 800 },
      reducedMotion: 'reduce',
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: 0.75,
    })
    page.setDefaultTimeout(7000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    const visible = page.locator('.photo-orb:visible')
    const click = (q) => (mobile ? page.tap(q) : page.click(q))
    await page.goto(process.env.SITE_URL || server.resolvedUrls.local[0])
    await page.waitForSelector('#load[hidden]', { state: 'attached' })
    await page.waitForSelector('.photo-orbs', { state: 'attached' })
    const station = async (x, z, yaw, flight = false) => {
      await page.evaluate(
        ({ x, z, yaw, flight }) =>
          (location.hash = '#0,' + [x, z, 1.72, yaw, 0, Number(flight), -1, 'explore'].join(',')),
        { x, z, yaw, flight },
      )
      await page.waitForTimeout(140)
    }
    for (const m of matches) {
      const yaw = [0, 180, 90, -90].find((y) =>
        walkable(m.x - Math.sin((y * Math.PI) / 180) * 2.5, m.z + Math.cos((y * Math.PI) / 180) * 2.5),
      )
      assert.notEqual(yaw, undefined)
      await station(
        m.x - Math.sin((yaw * Math.PI) / 180) * 2.5,
        m.z + Math.cos((yaw * Math.PI) / 180) * 2.5,
        yaw,
      )
      const target = page.locator('.photo-orb[data-photo="' + m.id + '"]')
      await target.waitFor({ state: 'visible' })
      if (mobile) await target.tap()
      else {
        await target.hover()
        await target.locator('.orb-preview').waitFor({ state: 'visible' })
        const glow = await target.evaluate((button) =>
          ['::before', '::after'].map((part) => {
            const style = getComputedStyle(button, part)
            return [style.isolation, style.opacity]
          }),
        )
        assert.deepEqual(glow, [
          ['isolate', '1'],
          ['isolate', '1'],
        ])
        await target.focus()
        await target.locator('img').evaluate((img) => img.decode())
        if (m.id === 'A45530') await target.click()
        else await target.press('Enter')
      }
      await page.waitForSelector('#pair:visible')
      assert.equal(await visible.count(), 0)
      assert.ok((await page.getAttribute('#original', 'src')).includes(m.id))
      await click('#fromHere')
      console.log(mobile ? 'touch' : 'keyboard', m.id)
    }
    const id = 'A45530'
    await station(0, 29, (Math.atan2(18.148, 29 - 6.642) * 180) / Math.PI)
    assert.equal(
      await page.locator('.photo-orb[data-photo="' + id + '"]:visible').count(),
      0,
      'occluded by east gallery',
    )
    // The skewed northeast pylon blocks the line of sight from its east side.
    // On the bridge side the same British entrance must be discoverable.
    for (const [x, z, expected, flight] of [
      [18, -65, true, false],
      [30, -76, true, false],
      // Preserve all three original probes above the open stairwell in flight.
      [30, -75, true, true],
      [30, -69, false, true],
      [30, -65, false, true],
    ]) {
      assert.equal(walkable(x, z), !flight)
      const front = matches.find((m) => m.id === 'A45534')
      await station(x, z, (Math.atan2(front.x - x, z - front.z) * 180) / Math.PI, flight)
      assert.equal(await page.locator('.photo-orb[data-photo="A45534"]').isVisible(), expected)
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
  await server?.close()
}
