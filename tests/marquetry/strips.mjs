// Whether a picture that is drawn in strips is the one that is drawn at once, with its smaller copies
// and its depth, and each strip draws little more than its share.
//   npm run test:renderer -- strips
import { createServer } from 'vite'
import { openBrowser } from './browser.mjs'

const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-strips',
  optimizeDeps: { entries: ['tests/marquetry/strips.js'] },
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
let failed = false
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(900000)
  page.on('pageerror', (e) => ((failed = true), console.log(e.message)))
  await page.route('**/strips.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>Strips</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'strips.html')
  const got = await page.evaluate(
    async (sizes) => (await import('/tests/marquetry/strips.js')).run(sizes),
    { wide: 700, high: 300, of: 6 },
  )
  const { differ, kept, triangles, most } = got
  failed ||=
    !kept || differ.some(({ share, plain }) => plain || share > 0.002) || !(most < triangles / 2)
  console.log(failed ? 'WRONG' : 'right', JSON.stringify(got))
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
