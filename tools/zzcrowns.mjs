// Export the assembled district for the offline light bake in bounce.py.
// CHROME_PATH selects a specific browser binary.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync, openSync, writeSync, closeSync, writeFileSync } from 'node:fs'
const dir = '.test/bounce'
mkdirSync(dir, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 4877, watch: null, hmr: false },
  logLevel: 'error',
})
await server.listen()
const path = process.env.CHROME_PATH
const browser = await chromium.launch(
  path
    ? {
        executablePath: path,
        args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
      }
    : { channel: 'chrome' },
)
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error(e))
  await page.route('**/light.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<html></html>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'light.html')
  const info = await page.evaluate(async () => (await import('/tools/exportBounce.js')).exportCrowns())
  writeFileSync('/tmp/w/fine/crowns.json', JSON.stringify(info))
  console.log(info.length, info.map((f) => f.trees.length).join(' '))
} finally {
  await browser.close()
  await server.close()
}
