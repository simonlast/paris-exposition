// Whether far shapes are drawn rougher while the picture has fewer dots, and all is there in the
// first picture that has all of them again.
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
  const tried = async (loose) => {
    const page = await browser.newPage()
    page.setDefaultTimeout(900000)
    page.on('pageerror', (e) => ((failed = true), console.log(e.message)))
    await page.route('**/fewer.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<title>Fewer dots</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'fewer.html')
    const got = await page.evaluate(
      async (sizes) => {
        window.renderProbe = { loose: sizes.loose }
        return (await import('/tests/marquetry/fewerDots.js')).run(sizes)
      },
      { wide: 1000, high: 650, few: [450, 292], loose },
    )
    await page.close()
    const { wrong, missed, triangles } = got
    failed ||= wrong > 0 || missed.some(Boolean) || !(triangles[0] < 0.7 * triangles[1])
    return got
  }
  // Loose leaves may be further off in motion, and nothing of that is left at rest.
  const [as, looser] = [await tried(1), await tried(2)]
  failed ||= !(looser.triangles[0] < 0.9 * as.triangles[0]) || looser.triangles[1] !== as.triangles[1]
  failed ||= looser.wrong > as.wrong
  console.log(failed ? 'WRONG' : 'right', JSON.stringify([as, looser]))
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
