// Whether WebGPU draws every finish of a real scene as WebGL does: each by itself on a made-up
// sheet, with the numbers it had in the scene. finishes.json.gz holds the shaders and the
// numbers. It was written down from the fair (see README.md) and need not be the newest.
// node tests/marquetry/finishes.mjs [part of a name] [--keep] [--gpu]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createServer } from 'vite'
import { openBrowser, sheet } from './browser.mjs'

// Two languages round differently, so a few dots of a fine pattern may fall otherwise.
const most = 1.5
const [part = ''] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const keep = process.argv.includes('--keep')
const { lines, finishes: all } = JSON.parse(
  gunzipSync(readFileSync(new URL('./finishes.json.gz', import.meta.url))),
)
const finishes = all
  .filter(({ name }) => name.includes(part))
  .map(({ name, text, values }) => ({
    name,
    values,
    fragment: text.map((n) => lines[n]).join('\n'),
  }))
const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-webgpu',
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
let failed = 0
const run = async (gpu) => {
  const page = await browser.newPage()
  page.setDefaultTimeout(600000)
  page.on('pageerror', (e) => console.log('  error:', e.message))
  page.on('console', (m) => {
    if (gpu && (m.type() === 'error' || m.type() === 'warning')) {
      failed++
      console.log('  ' + m.text().slice(0, 600))
    }
  })
  const pictures = new Map()
  await page.exposeFunction('tell', (name, picture, broke) =>
    pictures.set(name, { picture: picture && Buffer.from(picture, 'base64'), broke }),
  )
  await page.route('**/finishes.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Finishes</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'finishes.html')
  await page.evaluate(
    async ([gpu, finishes]) => {
      const { drawFinishes } = await import('/tests/marquetry/finishes.js')
      const { openWebGPU } = await import('/src/marquetry/webgpu.ts')
      const canvas = document.createElement('canvas')
      const over = gpu && (await openWebGPU(canvas, { show: false }))
      const gl = over ? over.gl : canvas.getContext('webgl2', { antialias: false, alpha: false })
      const read = async (w, h) => {
        if (over) return (await over.read()).rows
        const rows = new Uint8Array(4 * w * h)
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rows)
        return rows
      }
      await drawFinishes(canvas, gl, read, finishes, (name, picture, broke) =>
        window.tell(name, picture && btoa(String.fromCharCode(...picture)), broke),
      )
    },
    [gpu, finishes],
  )
  await page.close()
  return pictures
}
try {
  const [then, now] = await Promise.all([run(false), run(true)])
  let same = 0
  for (const { name } of finishes) {
    const a = then.get(name),
      b = now.get(name)
    if (!a?.picture || !b?.picture) {
      // What the old way cannot do at all has nothing to be compared with.
      if (a?.picture) failed++
      console.log(`${a?.picture ? 'BROKE' : 'not in WebGL'}  ${name}: ${(a?.broke ?? b?.broke)?.trim()}`)
      continue
    }
    let off = 0,
      lit = 0
    for (let i = 0; i < a.picture.length; i += 4) {
      if ([0, 1, 2].some((k) => Math.abs(a.picture[i + k] - b.picture[i + k]) > 24)) off++
      if ([0, 1, 2].some((k) => a.picture[i + k] > 8)) lit++
    }
    const share = (400 * off) / a.picture.length
    if (share > most) failed++
    else same++
    if (share > most || keep) {
      console.log(
        `${share > most ? 'DIFFERS' : 'same'}  ${name}: ${share.toFixed(2)} % of the dots, ${((400 * lit) / a.picture.length).toFixed(0)} % are lit`,
      )
      mkdirSync('.test/marquetry', { recursive: true })
      const file = `.test/marquetry/finish-${name.replace(/\W+/g, '-')}.png`
      writeFileSync(file, sheet(a.picture, b.picture, 192, a.picture.length / 768))
    }
  }
  console.log(`${same} of ${finishes.length} finishes are the same`)
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
