// Opens the built site as a Mac draws it, at a pool and at the river, and fails if the page or the card
// complains. The build leaves out the numbers of shapes that are only drawn in pieces (src/marquetry/apart.ts).
// Whatever draws such a shape once more, outside the scene, gets nothing, and the card then refuses the whole
// picture. Tests that start from the sources can't see that, as there every shape has its numbers.
// It needs a card: in software the fair shows no picture within ten minutes.
//   npm run build && node tests/opens.mjs --gpu [--live]      or with SITE_URL=<address>
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { preview } from 'vite'
import { publishedSite } from '../tools/site.mjs'
import { openBrowser } from './marquetry/browser.mjs'

const remote = process.argv.includes('--live') ? publishedSite : process.env.SITE_URL
const server = remote
  ? undefined
  : await preview({ base: '/paris-exposition/', preview: { host: '127.0.0.1', port: 0 } })
const url = remote || server.resolvedUrls.local[0]
const places = {
  'Moser’s pool': '#0,183.6,-182.9,1.62,268,-12,0,-1,explore',
  'the southern pool': '#0,60.0513,511.5421,1.62,293.6904,-8,0,-1,explore',
  'the river from the bridge': '#0,18.6,7.4,1.62,90,-8,0,-1,explore',
}
mkdirSync('.test', { recursive: true })
const browser = await openBrowser()
const wrong = []
let complain
// A page whose pictures are refused may never say that it is ready, so nobody waits for that.
const complaint = new Promise((_, no) => (complain = no))
complaint.catch(() => {})
const tell = (what) => {
  wrong.push(what.slice(0, 300))
  complain(Error('The page complains'))
}
try {
  const page = await browser.newPage({ viewport: { width: 720, height: 450 } })
  page.setDefaultTimeout(180000)
  page.on('pageerror', (e) => tell(e.message))
  page.on('console', (m) => m.type() === 'error' && tell(m.text()))
  for (const [name, at] of Object.entries(places)) {
    const before = Date.now()
    const visit = async () => {
      await page.goto('about:blank')
      await page.goto(url + at)
      await page.waitForSelector('#load[hidden]', { state: 'attached' })
      // Some pictures more, as mirrors and what lies behind walls come after the first.
      await page.evaluate(async () => {
        const until = performance.now() + 3000
        while (performance.now() < until) {
          dispatchEvent(new Event('picture'))
          await new Promise((done) => requestAnimationFrame(done))
        }
      })
    }
    await Promise.race([visit(), complaint])
    await page.screenshot({ path: `.test/opens-${Object.keys(places).indexOf(name)}.jpg` })
    console.log('ok  ', name, `${Math.round((Date.now() - before) / 1000)} s`)
  }
  assert.deepEqual(wrong, [])
} catch (error) {
  for (const what of new Set(wrong)) console.log('NOT ', what)
  throw error
} finally {
  await browser.close()
  await server?.close()
}
