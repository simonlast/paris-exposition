// Whether a scene that is so many times larger is drawn from the same pieces, once it is told how long a
// metre is there. By a power of two, so that not even the rounding differs.
//   node tests/marquetry/scale.mjs [--gpu]
import { createServer } from 'vite'
import { openBrowser } from './browser.mjs'

const larger = 1024
const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-scale',
  optimizeDeps: { entries: ['tests/marquetry/scale.js'] },
  logLevel: 'error',
  server: { host: 'localhost', port: 5397, hmr: false, watch: null, fs: { strict: false } },
})
await server.listen()
let failed = 0
const draw = async (size, metre) => {
  const page = await browser.newPage()
  page.setDefaultTimeout(600000)
  page.on('pageerror', (e) => (failed++, console.log('error:', e.message)))
  await page.route('**/scale.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>Scale</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'scale.html')
  const all = await page.evaluate(
    async ([size, metre]) => {
      window.renderProbe = { untimed: true, listsFrom: 400000, pieces: 1024, packs: true }
      const { draw } = await import('/tests/marquetry/scale.js')
      return draw(size, metre)
    },
    [size, metre],
  )
  await page.close()
  return all
}
/**
 * In how many pictures of the first rest another choice was made, and the most dots that differ in any, as a
 * share. In motion shapes come a picture sooner or later, so there no two walks choose quite alike.
 */
const beside = (a, b) => ({
  choices: a.told.slice(0, a.rests).filter((told, i) => told.join() !== b.told[i].join()).length,
  dots:
    Math.max(
      ...a.pictures.map((all, i) => all.filter((v, k) => Math.abs(v - b.pictures[i][k]) > 4).length),
    ) / a.pictures[0].length,
  // What was taken in by the end of the way, for what stood there and for what lay ahead.
  taken: b.told.at(-1)[1] / a.told.at(-1)[1] - 1,
})
try {
  const one = await draw(1, 1)
  const large = await draw(larger, larger)
  const untold = await draw(larger, 1)
  const [same, other] = [beside(one, large), beside(one, untold)]
  const say = ({ choices, dots, taken }) =>
    `${choices} of ${one.rests} choices at rest differ, and ${(100 * dots).toFixed(2)} % of the dots. Taken in: ${(100 * taken).toFixed(1)} %`
  console.log(`${larger} times larger: ${say(same)}`)
  console.log(`The same without a word about it: ${say(other)}`)
  // Two walks of the same size differ by 0.05 % of the dots.
  if (same.choices || same.dots > 0.002 || Math.abs(same.taken) > 0.02) failed++
  if (one.wrong.length || large.wrong.length) failed++
  // Or this would say nothing. Untold, each step is a leap there, and nothing is asked for ahead. The dots
  // hardly tell, as what is missing comes within some pictures.
  if (Math.abs(other.taken) < 0.05) failed++
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
