import { execFileSync } from 'node:child_process'
const revision = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], { encoding: 'utf8' }).trim()
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  permissions: ['clipboard-read', 'clipboard-write'],
})
const base = process.env.SITE_URL || 'https://simonlast.org/paris-exposition/?v=' + revision
await page.goto(base)
await page.waitForSelector('#load[hidden]', { state: 'attached' })
console.log(
  await page.evaluate(() => {
    const c = document.getElementById('view'),
      gl = c.getContext('webgl2')
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  }),
)
async function coordinates() {
  await page.click('#share')
  await page.waitForFunction(() => document.querySelector('#toast').textContent === 'View link copied')
  const link = await page.evaluate(() => navigator.clipboard.readText())
  return new URL(link).hash.split(',').slice(1, 3).map(Number)
}
try {
  const routes = ['Overview', 'On foot', 'Shopfronts', 'DELZA approach']
  for (const route of routes) {
    if (route === 'On foot') await page.click('#walk')
    if (route === 'Shopfronts') await page.click('#next')
    if (route === 'DELZA approach') {
      await page.goto('about:blank')
      await page.goto(base + '#1,11.25,5.75,1.72,0,14,0,-1,explore')
      await page.waitForSelector('#load[hidden]', { state: 'attached' })
      assert.deepEqual(await coordinates(), [11.25, 5.75])
      await page.waitForSelector('#toast', { state: 'hidden' })
    }
    await page.keyboard.down('w')
    console.log(
      route,
      await page.evaluate(async () => {
        let prev = performance.now(),
          start = prev,
          frames = []
        while (prev - start < 3200) {
          await new Promise(requestAnimationFrame)
          let now = performance.now()
          if (prev - start > 400) frames.push(now - prev)
          prev = now
        }
        frames.sort((a, b) => a - b)
        return {
          fps: (1000 * frames.length) / frames.reduce((a, b) => a + b),
          median: frames[Math.floor(frames.length / 2)],
          p95: frames[Math.floor(frames.length * 0.95)],
        }
      }),
    )
    await page.keyboard.up('w')
    if (route === 'DELZA approach') {
      const [x, z] = await coordinates()
      assert.ok(x === 11.25 && z < 0, 'approach must cross the passage')
      console.log('Travelled', (5.75 - z).toFixed(2), 'm')
    }
  }
} finally {
  await browser.close()
}
