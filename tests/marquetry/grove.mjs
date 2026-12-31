// Thirty trees whose crowns are drawn as today and as one chain of steps, side by side.
// `Wood` behind a way lets wood be repeated and hidden too, which its place in the order forbids today.
// `chain@1.5` lets shapes be 1.5 dots off, and `chainDots` lights every dot by itself.
//   node tests/marquetry/grove.mjs [--gpu] [--ways=today,chain,chainDots] [--wide=1798] [--high=1167] [--back=0,20,60]
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { onCard, openBrowser, sheet } from './browser.mjs'

const option = (name, or) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const wide = Number(option('wide', onCard ? 1798 : 900)),
  high = Number(option('high', onCard ? 1167 : 584))
const backs = option('back', '0').split(',').map(Number)
const ways = option('ways', 'today,chain').split(',')
const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-grove',
  optimizeDeps: { entries: ['tests/marquetry/grove.js'] },
  logLevel: 'error',
  server: { host: 'localhost', port: 5398, hmr: false, watch: null, fs: { strict: false } },
})
const brief = ({ counts, ...told }) =>
  Object.entries(told)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k} ${typeof v === 'object' ? JSON.stringify(v).slice(0, 80) : Math.round(v)}`)
    .join(', ')
await server.listen()
mkdirSync('.test/grove', { recursive: true })
try {
  const pictures = {}
  for (const back of backs)
    for (const way of onCard ? [...ways, ...ways.toReversed()] : ways) {
      const page = await browser.newPage()
      page.setDefaultTimeout(900000)
      page.on('pageerror', (e) => console.log('error:', e.message.slice(0, 300)))
      page.on('console', (m) => /ReadPixels/.test(m.text()) || console.log(m.text().slice(0, 300)))
      await page.route(/grove\.html/, (r) =>
        r.fulfill({ contentType: 'text/html', body: '<title>Grove</title>' }),
      )
      await page.goto(server.resolvedUrls.local[0] + 'grove.html?air=')
      const told = await page.evaluate(
        async ([way, given, onCard]) => {
          window.renderProbe = {
            untimed: true,
            chains: !way.startsWith('today'),
            atDots: way.includes('Dots'),
            ...(way.includes('@') && { error: Number(way.split('@')[1]) }),
          }
          const drawn = await (await import('/tests/marquetry/grove.js')).open(given)
          const picture = await drawn.picture(0)
          return {
            picture,
            counts: drawn.counts(),
            wrong: drawn.wrong(),
            pace: onCard ? [await drawn.pace(240), await drawn.pace(240)] : [],
          }
        },
        [
          way,
          {
            wide,
            high,
            back,
            wood: way.includes('Wood'),
            slow: process.argv.includes('--slow'),
            ...(option('only') && { only: option('only').split(',').map(Number) }),
          },
          onCard,
        ],
      )
      await page.close()
      pictures[way] = Buffer.from(told.picture, 'base64')
      console.log(
        back + ' m back, ' + way,
        brief(told.counts),
        told.pace.map((v) => v.toFixed(2) + ' ms').join(' '),
      )
      for (const text of told.wrong) console.log('refused: ' + text.slice(0, 600))
      if (way !== ways[0] && pictures[ways[0]]) {
        writeFileSync(
          `.test/grove/${back} ${way}.png`,
          sheet(pictures[ways[0]], pictures[way], wide, high),
        )
        const mean = (p) => {
          let sum = 0
          for (let i = 0; i < p.length; i += 4) sum += p[i] + p[i + 1] + p[i + 2]
          return sum / (0.75 * p.length)
        }
        console.log('brightness', mean(pictures[ways[0]]).toFixed(1), mean(pictures[way]).toFixed(1))
      }
    }
} finally {
  await browser.close()
  await server.close()
}
