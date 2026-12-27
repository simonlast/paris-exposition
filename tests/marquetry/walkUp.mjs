// Whether fine ornament keeps its tone and does not sparkle as one walks up to it.
//   node tests/marquetry/walkUp.mjs [part of a name] [--show] [--pavilions]
// Wrong is a front that gets lighter or darker by more than a few levels from one distance to
// the next, as when a simpler version of another tone takes its place, or whose dots change more
// at a step than they should. --show saves pictures: as drawn, as it should be, the difference.
// --pavilions takes the pavilions of the Cours in plain paint instead, some 20 s each.
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { onCard, openBrowser, sheet } from './browser.mjs'

const [part = ''] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const show = process.argv.includes('--show')
const all = process.argv.includes('--pavilions')
const distances = all ? [82, 58, 36, 18] : [90, 82, 78, 73, 68, 62, 58, 52, 44, 36, 31, 28, 24, 18, 12]
const mostTone = 6,
  mostSparks = 1.1,
  // So much needless change nobody sees, whatever the true one is.
  fewSparks = 6,
  // How far off all dots are may not leap either, or another shape has taken its place.
  mostOff = 8
const folder = '.test/walk-up'
const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-walk-up',
  logLevel: 'error',
  server: { host: 'localhost', port: 5392, hmr: false, watch: null },
})
await server.listen()
let failed = 0
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(900000)
  page.on('pageerror', (e) => console.log('  error:', e.message))
  await page.route('**/walk-up.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>Walk up</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'walk-up.html')
  const [own, pavilions] = await page.evaluate(async (all) => {
    const { names, pavilions } = await import('/tests/marquetry/walkUp.js')
    return [names, all ? await pavilions() : []]
  }, all)
  for (const name of (pavilions.length ? pavilions : own).filter((n) => n.includes(part))) {
    // The pictures of one leave nothing for the next.
    await page.reload()
    const views = await page.evaluate(
      async (given) => (await import('/tests/marquetry/walkUp.js')).run(...given),
      [name, distances, show],
    )
    console.log(name + (onCard ? ', on the card' : ''))
    views.forEach((v, i) => {
      const jump = i ? Math.abs(v.tone - views[i - 1].tone) : 0
      const wrong = [
        jump > mostTone && `jumps by ${jump.toFixed(1)}`,
        i && Math.abs(v.off - views[i - 1].off) > mostOff && 'changes its shape',
        // A lamp far away moves next to nothing.
        !all && v.moves < 0.3 && 'shows nothing',
        v.sparks > Math.max(fewSparks, mostSparks * v.moves) && 'sparkles',
      ].filter(Boolean)
      if (wrong.length) failed++
      console.log(
        `  ${wrong.length ? 'WRONG' : 'right'}  ${v.away} m: tone ${v.tone.toFixed(1)}, off ${v.off.toFixed(1)}, sparks ${v.sparks.toFixed(1)} of ${v.moves.toFixed(1)} ${wrong.join(', ')}`,
      )
      if (!show) return
      const { own, fine, wide, high } = v.pictures
      const [a, b] = [own, fine].map((p) => Buffer.from(p, 'base64'))
      mkdirSync(folder, { recursive: true })
      writeFileSync(`${folder}/${name.replaceAll(' ', '-')}-${v.away}.png`, sheet(a, b, wide, high))
    })
  }
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
