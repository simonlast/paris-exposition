import { shopPhotos } from '../src/shopPhotos.ts'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { comparisonViews } from '../src/matches.ts'
import { walkable, flightFloor } from '../src/model.ts'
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
    const station = async (x, z, yaw, flight = false, height = 1.72) => {
      await page.evaluate(
        ({ x, z, yaw, flight, height }) =>
          (location.hash = '#0,' + [x, z, height, yaw, 0, Number(flight), -1, 'explore'].join(',')),
        { x, z, yaw, flight, height },
      )
      await page.waitForTimeout(140)
    }
    for (const { target: t, normal: n, x, z } of shopPhotos) {
      const yaw = (Math.atan2(-n.nx, n.nz) * 180) / Math.PI
      await station(x + n.nx * 2.2, z + n.nz * 2.2, yaw)
      const selector = '.photo-orb[data-photo="' + t.id + '"]'
      const orb = page.locator(selector)
      assert.ok(await orb.isVisible(), 'hidden ' + t.id)
      if (!mobile) {
        await orb.hover()
        await orb.locator('.orb-preview').waitFor({ state: 'visible' })
      }
      if (t.full) {
        await click(selector)
        await page.waitForSelector('#lightbox[open]')
        const size = await page.locator('#lightbox img').evaluate(async (img) => {
          await img.decode()
          return img.naturalWidth + ' × ' + img.naturalHeight
        })
        assert.equal(size, t.size)
        const credits = await page
          .locator('#lightbox .credit a')
          .evaluateAll((links) => links.map((link) => link.getAttribute('href')))
        assert.deepEqual(credits, [t.full, t.source, t.licenseUrl], t.id)
        if (t.detail) {
          const bounds = await page.locator('.shop-detail img').evaluate((img) => {
            const a = img.getBoundingClientRect(),
              b = img.parentElement.getBoundingClientRect()
            const s = img.naturalWidth / a.width
            return [b.left - a.left, b.top - a.top, b.width, b.height].map((x) => Math.round(x * s))
          })
          assert.deepEqual(bounds, t.detail.slice(0, 4))
          assert.equal(t.detail[4], parseInt(size, 10))
        }
        assert.ok((await page.locator('#lightbox .credit').textContent()).includes(t.credit))
        await click('#closePhoto')
      } else {
        // Exercise the external link, without requesting the museum file.
        const opened = page.waitForEvent('popup')
        await page
          .context()
          .route(
            t.source.split('#')[0],
            (route) => route.fulfill({ contentType: 'text/html', body: '<title>Source</title>' }),
            { times: 1 },
          )
        await click(selector)
        const tab = await opened
        await tab.waitForLoadState()
        assert.equal(tab.url(), t.source)
        assert.equal(await tab.evaluate(() => window.opener), null)
        await tab.close()
      }
      console.log(mobile ? 'touch' : 'mouse', t.id)
    }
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
