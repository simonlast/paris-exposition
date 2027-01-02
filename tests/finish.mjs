// The finish of the picture on a small scene, in WebGL and in WebGPU: with nothing turned it is the plain picture,
// each part does what it says, and both ways agree.
//   node tests/finish.mjs            writes .test/finish.png, one way under the other. Larger with --large
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { createServer } from 'vite'
import sharp from 'sharp'
import { openBrowser } from './marquetry/browser.mjs'

const large = process.argv.includes('--large')
const [wide, high] = large ? [1200, 750] : [480, 300]
const looks = {
  plain: undefined,
  neutral: {},
  bloom: { bloom: 0.8 },
  soft: { softness: 0.8 },
  beams: { beams: 1 },
  motes: { motes: 1 },
  plate: { autochrome: 1 },
  graded: { contrast: 1.2, warmth: 0.5, saturation: 0.6, shadows: 0.4, highlights: -0.4 },
  again: undefined,
}
const names = Object.keys(looks)
const server = await createServer({
  cacheDir: '.test/perf/vite-finish',
  optimizeDeps: { entries: ['tests/finishPage.js'] },
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
const browser = await openBrowser()
const drawn = {}
try {
  for (const way of ['webgl', 'webgpu']) {
    const page = await browser.newPage()
    page.on('pageerror', (e) => assert.fail(e.message))
    page.on('console', (m) => m.type() === 'error' && console.log(way, m.text().slice(0, 1500)))
    await page.route('**/finish.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<title>-</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'finish.html')
    const { pictures, wrong } = await page.evaluate(
      async ([way, looks, wide, high]) =>
        (await import('/tests/finishPage.js')).draw(
          way === 'webgpu',
          looks.map((one) => one ?? undefined),
          wide,
          high,
        ),
      [way, Object.values(looks).map((one) => one ?? null), wide, high],
    )
    assert.deepEqual(wrong, [])
    drawn[way] = Object.fromEntries(
      names.map((name, i) => [name, new Uint8Array(Buffer.from(pictures[i], 'base64'))]),
    )
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
mkdirSync('.test', { recursive: true })
const tiles = Object.values(drawn).flatMap((all, row) =>
  names.map((name, i) => ({
    input: Buffer.from(all[name]),
    raw: { width: wide, height: high, channels: 4 },
    left: (i % 4) * wide,
    top: (3 * row + Math.floor(i / 4)) * high,
  })),
)
const upright = await Promise.all(
  tiles.map(async (t) => ({
    ...t,
    raw: undefined,
    input: await sharp(t.input, { raw: t.raw }).flip().removeAlpha().png().toBuffer(),
  })),
)
await sharp({ create: { width: 4 * wide, height: 6 * high, channels: 3, background: '#000' } })
  .composite(upright)
  .png()
  .toFile('.test/finish.png')

/** Mean and largest difference of two pictures, in display levels. */
function apart(a, b) {
  let sum = 0,
    most = 0
  for (let i = 0; i < a.length; i++) {
    if (i % 4 === 3) continue
    const d = Math.abs(a[i] - b[i])
    sum += d
    most = Math.max(most, d)
  }
  return { mean: sum / (a.length * 0.75), most }
}
const bright = (a) => a.reduce((sum, v, i) => sum + (i % 4 === 3 ? 0 : v), 0) / (a.length * 0.75)
for (const [way, all] of Object.entries(drawn)) {
  const from = Object.fromEntries(names.map((n) => [n, apart(all.plain, all[n])]))
  console.log(way, from)
  assert.ok(bright(all.plain) > 40, 'there is a picture')
  assert.ok(from.neutral.most <= 1 && from.again.most <= 1, `${way}: nothing turned changes nothing`)
  for (const name of ['bloom', 'soft', 'beams', 'motes', 'plate', 'graded'])
    assert.ok(from[name].most > 8, `${way}: ${name} shows`)
  for (const name of ['bloom', 'beams', 'motes'])
    assert.ok(bright(all[name]) > bright(all.plain), `${way}: ${name} adds light`)
}
for (const name of names)
  assert.ok(apart(drawn.webgl[name], drawn.webgpu[name]).mean < 1, `${name} is the same in both ways`)
console.log('The finish does what it should')
