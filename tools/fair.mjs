// Exports the fair for tools/light/tracer into .test/fair: every shape once, with its places.
//   CHROME_PATH=/opt/pw-browsers/chromium node tools/fair.mjs
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync, openSync, writeSync, closeSync, writeFileSync } from 'node:fs'

const dir = '.test/fair'
mkdirSync(dir, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 4221, watch: null, hmr: false },
  logLevel: 'error',
})
await server.listen()
const executablePath = process.env.CHROME_PATH
const browser = await chromium.launch(
  executablePath
    ? {
        executablePath,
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
  const info = await page.evaluate(async () => (await import('/tools/exportFair.js')).exportFair())
  for (const name of await page.evaluate(() => Object.keys(window.fair))) {
    const file = openSync(`${dir}/${name}.bin`, 'w')
    for (let at = 0; ; at += 24000000) {
      const text = await page.evaluate(
        async ([name, at]) => {
          const a = window.fair[name]
          const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength).subarray(at, at + 24000000)
          if (!bytes.length) return ''
          const url = await new Promise((done) => {
            const reader = new FileReader()
            reader.onload = () => done(reader.result)
            reader.readAsDataURL(new Blob([bytes]))
          })
          return url.slice(url.indexOf(',') + 1)
        },
        [name, at],
      )
      if (!text) break
      writeSync(file, Buffer.from(text, 'base64'))
    }
    closeSync(file)
  }
  writeFileSync(dir + '/fair.json', JSON.stringify(info))
  const all = (list, count) => list.reduce((sum, one) => sum + count(one), 0)
  console.log(
    `${info.shapes.length} shapes of ${all(info.shapes, (s) => s.triangles)} triangles,`,
    `${info.parts.length} parts of ${all(info.parts, (p) => p.many * info.shapes[p.shape].triangles)},`,
    `${all(info.trees, (t) => t.places.length)} trees`,
  )
} finally {
  await browser.close()
  await server.close()
}
