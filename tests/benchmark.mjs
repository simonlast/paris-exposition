import { execFileSync } from 'node:child_process'
const revision = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], { encoding: 'utf8' }).trim()
import { chromium } from 'playwright'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto(process.env.SITE_URL || 'https://simonlast.org/paris-exposition/?v=' + revision)
await page.waitForSelector('#load[hidden]', { state: 'attached' })
console.log(
  await page.evaluate(() => {
    const c = document.getElementById('view'),
      gl = c.getContext('webgl2')
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  }),
)
for (let i = 0; i < 3; i++) {
  if (i === 1) await page.click('#walk')
  if (i === 2) await page.click('#next')
  await page.keyboard.down('w')
  console.log(
    ['Overview', 'On foot', 'Shopfronts'][i],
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
}
await browser.close()
