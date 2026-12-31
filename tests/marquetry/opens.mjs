// Whether the first pictures of a scene draw only what shows, as all later ones do. A Mac's card keeps the
// room for the fullest one for good. Once each group learned that only at its turn, one in sixty pictures.
//   node tests/marquetry/opens.mjs [--all]
import { createServer } from 'vite'
import { openBrowser } from './browser.mjs'

const pictures = 14
const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-opens',
  logLevel: 'error',
  server: { host: 'localhost', port: 5397, hmr: false, watch: null },
})
await server.listen()
const wrong = []
let told = []
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(600000)
  page.on('pageerror', (e) => wrong.push('error: ' + e.message))
  await page.addInitScript(() => (window.renderProbe = { untimed: true }))
  await page.route('**/opens.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>Opens</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'opens.html')
  told = await page.evaluate(async (n) => (await import('/tests/marquetry/opens.js')).run(n), pictures)
} finally {
  await browser.close()
  await server.close()
}
for (let picture = 1; picture <= pictures; picture++) {
  const sum = (some, key) => some.reduce((n, one) => n + one[key], 0)
  const here = told.filter((one) => one.picture === picture)
  // The first looks for what shows, and the picture itself has no name.
  const bare = here.filter(({ label }) => label === 'shows: bare'),
    main = here.filter(({ label }) => !label)
  if (process.argv.includes('--all'))
    console.log(
      `${picture}: ${sum(bare, 'draws')} groups and ${sum(bare, 'triangles')} triangles looked at, ` +
        `${sum(main, 'draws')} and ${sum(main, 'triangles')} drawn`,
    )
  // Two are needed to know what was in the last one.
  if (picture > 2 && !(sum(main, 'triangles') < sum(bare, 'triangles') / 2))
    wrong.push(
      `picture ${picture} draws ${sum(main, 'triangles')} triangles, and looked at ${sum(bare, 'triangles')}`,
    )
}
for (const line of wrong) console.log('WRONG  ' + line)
if (!wrong.length) console.log(`right  from the third picture on only what shows is drawn`)
process.exit(wrong.length ? 1 : 0)
