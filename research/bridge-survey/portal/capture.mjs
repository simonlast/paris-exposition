import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = process.argv[2] || '.test/passage'
mkdirSync(dir, { recursive: true })
const server = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1' } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 975, height: 1020 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 1000))
      errors.push(m.text())
    }
  })
  await p.route('**/__passage', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><style>body{margin:0}</style><canvas></canvas><script type=module src="/research/bridge-survey/portal/view.ts"></script>',
    }),
  )
  await p.goto(server.resolvedUrls.local[0] + '__passage')
  await p.waitForFunction(() => window.drawStudy, null, { timeout: 12000 })
  for (const key of process.argv.length > 3
    ? process.argv.slice(3)
    : ['rol', 'leon', 'reverse', 'side']) {
    const stats = await p.evaluate((k) => window.drawStudy(k), key)
    console.log(key, stats)
    await p.locator('canvas').screenshot({ path: dir + '/' + key + '.png' })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
