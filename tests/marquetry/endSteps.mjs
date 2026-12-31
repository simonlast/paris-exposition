// Whether a scene that is drawn with fewer dots than the picture has makes a sharp and steady one: how far it is
// off one drawn sixteen times finer, how much that flickers, and how sharp it is beside it.
//   node tests/marquetry/endSteps.mjs [--gpu]
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { openBrowser } from './browser.mjs'

const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-end-steps',
  optimizeDeps: { entries: ['tests/marquetry/endSteps.js'] },
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null, fs: { strict: false } },
})
await server.listen()
let failed = 0
/**
 * At most so far off, so much flicker, and at least so sharp. As two steps, one that laid the picture out and one
 * that steadied it, it was off by 4.93, with a flicker of 6.67 and a sharpness of 0.39.
 */
const bars = { off: 4.7, flicker: 6.3, sharp: 0.4 }
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(600000)
  page.on('pageerror', (e) => (failed++, console.log(e.message)))
  page.on(
    'console',
    (m) => ['warning', 'error'].includes(m.type()) && console.log(m.text().slice(0, 900)),
  )
  await page.route('**/end.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>End</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'end.html')
  const { out, wrong } = await page.evaluate(
    async (how) => (await import('/tests/marquetry/endSteps.js')).run(how),
    { wide: 504, high: 328, across: 0.46, speeds: [0.6, 6], turns: 12 },
  )
  mkdirSync('.test/end-steps', { recursive: true })
  for (const { speed, off, flicker, sharp, picture } of out) {
    const right = off < bars.off && flicker < bars.flicker && sharp > bars.sharp
    if (!right) failed++
    console.log(
      `${right ? 'right' : 'WRONG'}, ${speed} dots a picture: off by ${off.toFixed(2)}, flicker ${flicker.toFixed(2)}, sharp ${sharp.toFixed(3)}`,
    )
    writeFileSync(`.test/end-steps/${speed}.png`, Buffer.from(picture.split(',')[1], 'base64'))
  }
  if (wrong.length) (failed++, console.log(wrong))
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
