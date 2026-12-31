// Whether somebody who stopped sets off again as lightly as on the way, and sees as much as then.
//   npm run test:renderer -- setsOff
import { createServer } from 'vite'
import { openBrowser } from './browser.mjs'

const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-sets-off',
  optimizeDeps: { entries: ['tests/marquetry/setsOff.js'] },
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
let failed = false
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(900000)
  page.on('console', (m) => console.log(m.text().slice(0, 2500)))
  page.on('pageerror', (e) => ((failed = true), console.log(e.message)))
  await page.addInitScript(() => (window.renderProbe = {}))
  await page.route('**/off.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>Setting off</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'off.html')
  const sizes = { wide: 480, high: 320, few: [290, 192], walks: 10 }
  const run = (turns) =>
    page.evaluate(async (how) => (await import('/tests/marquetry/setsOff.js')).run(how), {
      ...sizes,
      turns,
    })
  const usual = await run(),
    whole = await run(1)
  const off = await page.evaluate(async () =>
    (await import('/tests/marquetry/setsOff.js')).off('usual', '1'),
  )
  const { walk, again } = usual
  console.log('all of it', whole.again.join(' '))
  console.log('setting off for the first time', walk.join(' '))
  console.log('and again', again.join(' '))
  console.log('dots off, per mille', off.join(' '))
  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length
  // What is told is one or two pictures late.
  failed ||= !(mean(again.slice(2, 6)) < 1.15 * mean(again.slice(6)))
  failed ||= !(mean(again.slice(2)) < 0.6 * mean(whole.again))
  failed ||= off.some((share) => share > 2.5)
  console.log(failed ? 'WRONG' : 'right')
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
