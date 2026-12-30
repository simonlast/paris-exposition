import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { comparisonViews, photoPath } from '../src/archive/matches.ts'
import { walkable, flightFloor } from '../src/world/model.ts'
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
    page.setDefaultTimeout(20000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    const visible = page.locator('.photo-orb:visible')
    const click = (q) => (mobile ? page.tap(q) : page.click(q))
    await page.goto(process.env.SITE_URL || server.resolvedUrls.local[0])
    await page.waitForSelector('#load[hidden]', { state: 'attached', timeout: 180000 })
    await page.waitForSelector('.photo-orbs', { state: 'attached' })
    const station = async (x, z, yaw, flight = false, height = 1.72) => {
      await page.evaluate(
        ({ x, z, yaw, flight, height }) =>
          (location.hash = '#0,' + [x, z, height, yaw, 0, Number(flight), -1, 'explore'].join(',')),
        { x, z, yaw, flight, height },
      )
      await page.waitForTimeout(140)
    }
    assert.equal(await page.locator('.photo-orb').count(), comparisonViews.length)
    for (const m of comparisonViews) {
      const height = m.flight ? Math.max(m.eye, flightFloor(m.x, m.z)) : 1.72
      const yaw = [0, 180, 90, -90].find((y) => {
        const x = m.x - Math.sin((y * Math.PI) / 180) * 2.5,
          z = m.z + Math.cos((y * Math.PI) / 180) * 2.5
        return m.flight ? height >= flightFloor(x, z) : walkable(x, z)
      })
      assert.notEqual(yaw, undefined)
      await station(
        m.x - Math.sin((yaw * Math.PI) / 180) * 2.5,
        m.z + Math.cos((yaw * Math.PI) / 180) * 2.5,
        yaw,
        !!m.flight,
        height,
      )
      const target = page.locator('.photo-orb[data-photo="' + m.id + '"]')
      await target.waitFor({ state: 'visible' })
      if (mobile) await target.tap()
      else {
        await target.hover()
        await target.locator('.orb-preview.ready').waitFor({ state: 'visible' })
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
      // The same postcard as in the archive.
      await page.waitForSelector('#lightbox[open]')
      await page.waitForFunction(
        () => getComputedStyle(document.querySelector('.photo-orbs')).visibility === 'hidden',
      )
      await page.waitForFunction(
        (p) => document.querySelector('#card img').src.endsWith(p),
        photoPath(m).slice(1),
      )
      const plate = await page.locator('#card img').evaluate(async (img) => {
        await img.decode()
        return img.naturalWidth / img.naturalHeight
      })
      assert.ok(Math.abs(plate / m.aspect - 1) < 0.01, m.id + ' shape')
      // Every photograph carries a link to its holder.
      await page.waitForFunction(() => document.querySelector('#lightbox .credit a')?.href)
      await click('#closePhoto')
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
      const front = comparisonViews.find((m) => m.id === 'A45534')
      await station(x, z, (Math.atan2(front.x - x, z - front.z) * 180) / Math.PI, flight)
      assert.equal(await page.locator('.photo-orb[data-photo="A45534"]').isVisible(), expected)
    }
    // The gangway is hidden through Redfern, visible outside its pier.
    for (const [x, clear] of [
      [-11.9, false],
      [-17.7, true],
    ]) {
      const z = 73.45
      assert.ok(walkable(x, z))
      const gangway = comparisonViews.find((m) => m.id === 'A45420S')
      await station(x, z, (Math.atan2(gangway.x - x, z - gangway.z) * 180) / Math.PI)
      assert.equal(
        await page.locator('.photo-orb[data-photo="A45420S"]').isVisible(),
        clear,
        'Plot 40 occlusion x=' + x,
      )
    }
    const gate = comparisonViews.find((m) => m.id === 'A46137S')
    for (const [x, clear] of [
      [-5, true],
      [9, false],
      [12, true],
    ]) {
      const z = -154
      assert.ok(walkable(x, z))
      await station(x, z, (Math.atan2(gate.x - x, z - gate.z) * 180) / Math.PI)
      assert.equal(
        await page.locator('.photo-orb[data-photo="A46137S"]').isVisible(),
        clear,
        'Porte sightline x=' + x,
      )
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
  await server?.close()
}
