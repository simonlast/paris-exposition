// Photograph the plant sprigs and pack the two atlases.
//   sh tools/plants/fetch.sh && node tools/plants/bake.mjs
// Needs Python with Pillow and NumPy for filtering and WebP encoding.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const raw = '.test/plants/tiles'
mkdirSync(raw, { recursive: true })
execFileSync('python3', ['tools/plants/pack.py', 'petals'], { stdio: 'inherit' })
const jobs = [
  ['chestnutBough', 3, 4096], ['elmBough', 5, 4096],
  ...['chestnutLeaf', 'chestnutTwig0', 'chestnutTwig1', 'elmLeaf', 'elmTwig0', 'elmTwig1', 'box', 'shrub', 'ivy', 'yew', 'grass', 'geranium', 'umbels', 'daisies', 'laurelFull', 'laurelOpen', 'laurelSprig'].map((n, i) => [n, 17 + i * 7, 2048]),
]
const only = process.argv[2]?.split(',')
const server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0 } })
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  channel: process.env.CHROMIUM ? undefined : 'chrome',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error(e.message))
  await page.goto(server.resolvedUrls.local[0] + 'tools/plants/bake.html')
  await page.waitForFunction(() => window.ready)
  const state = await page.evaluate(() => window.ready)
  if (state !== 1) throw Error(state)
  for (const [name, seed, size] of jobs) {
    if (only && !only.includes(name)) continue
    const images = await page.evaluate(([n, s, p]) => window.photograph(n, s, p), [name, seed, size])
    images.forEach((d, i) => writeFileSync(`${raw}/${name}-${i}.png`, Buffer.from(d.split(',')[1], 'base64')))
  }
} finally {
  await browser.close()
  await server.close()
}
execFileSync('python3', ['tools/plants/pack.py', 'atlas'], { stdio: 'inherit' })
