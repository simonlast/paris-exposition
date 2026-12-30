// Whether what comes late passes over into the picture, also for whoever walks. A made-up wall behind a post
// turns brighter in one picture. Needs a browser, but neither the fair nor a card: half a minute.
//   node tests/dissolve.mjs [--each]
import { createServer } from 'vite'
import { openBrowser } from './marquetry/browser.mjs'

const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-mirrors',
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null, fs: { strict: false } },
})
await server.listen()
const wrong = []
const ok = (fine, what) => {
  console.log(fine ? 'ok  ' : 'NOT ', what)
  if (!fine) wrong.push(what)
}
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => ok(false, e.message))
  page.on('console', (m) => m.type() === 'error' && ok(false, m.text().slice(0, 600)))
  await page.route('**/dissolve.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Dissolve</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'dissolve.html')
  for (const gpu of [false, true])
    for (const [how, step] of [
      ['standing', 0],
      ['walking', 0.03],
    ]) {
      const run = (more) =>
        page.evaluate(
          async ([gpu, more]) => (await import('/tests/dissolve.js')).come(gpu, more),
          [gpu, { step, ...more }],
        )
      const name = `${gpu ? 'WebGPU' : 'WebGL'}, ${how}`
      // The wall is 12 m off. What has come reaches it, or ends at 8 m.
      const wall = await run({ reach: { z: -12, wide: 9 } })
      const near = await run({ reach: { z: -4, wide: 4 } })
      const untold = await run({ reach: { z: -12, wide: 9 }, told: false })
      if (process.argv.includes('--each'))
        for (const { open, bare } of [wall, near, untold])
          console.log(
            open.map((v) => v.toFixed(2)).join(' '),
            '|',
            bare.map((v) => v.toFixed(2)).join(' '),
          )
      const leap = ({ open }) => Math.max(...open.slice(4).map((v, i) => v - open[i + 3]))
      ok(
        leap(wall) < 0.08,
        `${name}: the wall turns brighter by at most ${leap(wall).toFixed(2)} in a picture`,
      )
      ok(
        wall.open.at(-1) > 0.3,
        `${name}: it does go on, to ${wall.open.at(-1).toFixed(2)} in 8 pictures`,
      )
      const same = Math.max(...near.open.map((v, i) => Math.abs(v - untold.open[i])))
      ok(same < 0.01, `${name}: what came nearer by leaves the wall as it is, off by ${same.toFixed(3)}`)
      // The post is twice as bright as anything behind it. Nothing of it may stay where it stood.
      if (step) {
        const ghost = Math.max(
          ...near.bare.map((v, i) => v - untold.bare[i]),
          ...wall.bare.map((v) => v - 0.66),
        )
        ok(ghost < 0.03, `${name}: the post leaves nothing behind it, ${ghost.toFixed(3)}`)
        // Something comes where stems stand that every fourth dot misses. They left a row of themselves.
        const [stems, plain] = [
          await run({ reach: { z: -12, wide: 9 }, turns: false }),
          await run({ reach: { z: -12, wide: 9 }, turns: false, told: false }),
        ]
        // A dot to each side is the stem itself, as it stood between two dots.
        const echo = Math.max(
          ...stems.beside.flatMap((row, n) =>
            row.map((v, i) => v - Math.max(...plain.beside[n].slice(Math.max(0, i - 2), i + 3))),
          ),
        )
        if (process.argv.includes('--each'))
          for (const { beside } of [stems, plain])
            console.log(beside[8].map((v) => Math.round(10 * v)).join(''))
        ok(echo < 0.12, `${name}: nor does a stem, ${echo.toFixed(3)}`)
      }
    }
} finally {
  await browser.close()
  await server.close()
}
if (wrong.length) process.exitCode = 1
