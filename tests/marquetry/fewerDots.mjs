// Whether shapes stay the same while the picture has fewer dots, and all is there in the first picture
// that has all of them again.
//   npm run test:renderer -- fewerDots
import { createServer } from 'vite'
import { openBrowser } from './browser.mjs'

const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-fewer-dots',
  optimizeDeps: { entries: ['tests/marquetry/fewerDots.js'] },
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
let failed = false
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(900000)
  page.on('pageerror', (e) => ((failed = true), console.log(e.message)))
  await page.route('**/fewer.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>Fewer dots</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'fewer.html')
  const got = await page.evaluate(
    async (sizes) => (await import('/tests/marquetry/fewerDots.js')).run(sizes),
    { wide: 1000, high: 650, few: [450, 292] },
  )
  const { wrong, missed, triangles } = got
  failed ||= wrong > 0 || missed.some(Boolean) || Math.abs(triangles[0] / triangles[1] - 1) > 0.02
  console.log(failed ? 'WRONG' : 'right', JSON.stringify(got))
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
