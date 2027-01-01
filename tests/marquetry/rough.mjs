// Whether a scene that is joined at a lower level (`error`, `least`) is whole, is drawn from far fewer triangles,
// and whether nothing more goes to the card for whoever rises once all that is to stay (`stays`) is there.
// With `shade` the picture is the same when one comes back to a place. Without, shadows take the finest shapes that are
// there by then, and some .6 % of its numbers differ.
//   npm run test:renderer -- rough
import { createServer } from 'vite'
import { openBrowser } from './browser.mjs'

const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-rough',
  optimizeDeps: { entries: ['tests/marquetry/rough.js'] },
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
let failed = false
try {
  const inPage = async (name) => {
    const page = await browser.newPage()
    page.setDefaultTimeout(900000)
    page.on('pageerror', (e) => ((failed = true), console.log(e.message)))
    await page.route('**/rough.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<title>Rough</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'rough.html')
    return page.evaluate(async (name) => (await import('/tests/marquetry/rough.js'))[name](), name)
  }
  const all = await Promise.all(['run', 'risingWithout', 'risingWith'].map(inPage))
  const got = Object.assign({}, ...all)
  const [usual, rough, thin] = got.triangles
  failed ||=
    rough.some((n, i) => n > 0.8 * usual[i]) ||
    thin.some((n, i) => n > 1.01 * rough[i]) ||
    got.rough.some((share) => share > 0.02) ||
    got.thin.some((share) => share > 0.002) ||
    got.again[2] > 1e-4 ||
    !(got.comes > 1e6) ||
    got.stays > 1e5
  console.log(failed ? 'WRONG' : 'right', JSON.stringify(got))
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
