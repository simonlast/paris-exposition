import { evaluate } from './budgets.mjs'
import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { installProbe } from './renderProbe.mjs'
const server = process.env.SITE_URL
  ? null
  : await preview({
      base: '/paris-exposition/',
      preview: { host: '127.0.0.1', port: 4207, strictPort: true },
    })
const site = process.env.SITE_URL || server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  permissions: ['clipboard-read', 'clipboard-write'],
})
await page.addInitScript(installProbe)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 300))
})
try {
  await page.goto(site + '#1,11.25,5.75,1.72,0,14,0,-1,explore')
  await page.waitForSelector('#load[hidden]', { state: 'attached', timeout: 15000 })
  await page.waitForTimeout(800)
  // Time from the actual input events. Awaiting Playwright between a
  // timestamp and keydown can include an idle frame with cached mirrors.
  await page.evaluate(() => {
    for (const type of ['keydown', 'keyup'])
      window.addEventListener(
        type,
        () => {
          window[type] = performance.now()
        },
        { once: true },
      )
  })
  await page.keyboard.down('w')
  await page.waitForTimeout(2780)
  await page.keyboard.up('w')
  const [start, end] = await page.evaluate(() => [window.keydown, window.keyup])
  await page.waitForFunction(
    (end) => {
      const { frames } = window.renderProbe.read()
      return frames.filter((f) => f.time < end).every((f) => f.gpu.contact !== undefined)
    },
    end,
    { timeout: 4000 },
  )
  const report = await page.evaluate(() => window.renderProbe.read())
  await page.click('#share')
  await page.waitForFunction(() => document.querySelector('#toast').textContent === 'View link copied')
  const link = await page.evaluate(() => navigator.clipboard.readText())
  report.camera = link
  report.start = start
  report.end = end
  report.build = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], { encoding: 'utf8' }).trim()
  report.site = site
  report.deployedRevision = new URL(link).hash.split('&build=')[1]?.split('&')[0]
  if (new URL(site).searchParams.has('v'))
    assert.equal(report.deployedRevision, new URL(site).searchParams.get('v'))
  report.renderer = await page.evaluate(() => {
    const gl = document.getElementById('view').getContext('webgl2')
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  })
  const [x, z] = new URL(link).hash.slice(1).split(',').slice(1, 3).map(Number)
  assert.ok(x === 11.25 && z < -4, 'Camera must traverse the passage')
  assert.deepEqual(errors, [])
  const { startup, timing, fps, failures } = evaluate(report)
  mkdirSync('.test', { recursive: true })
  writeFileSync('.test/performance.json', JSON.stringify({ ...report, timing, fps, failures }, null, 2))
  const rounded = (row) =>
    Object.fromEntries(Object.entries(row).map(([key, n]) => [key, +n.toFixed(2)]))
  console.log(report.renderer)
  console.log('Startup (ms)', rounded(startup))
  console.log('Drawn frames', fps.toFixed(2), 'fps,', (5.75 - z).toFixed(2), 'm')
  console.table(Object.fromEntries(Object.entries(timing).map(([key, row]) => [key, rounded(row)])))
  console.log('Trace saved in .test/performance.json')
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
  await server?.close()
}
