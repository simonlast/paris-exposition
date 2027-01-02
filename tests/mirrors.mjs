// Whether everything flat and shiny mirrors what really stands there: a pool, a window and a door in a made-up street,
// held against the street itself on the far side of each. And whether what has no mirror is as bright as it should be,
// also beside a thin wall. Needs a browser, but neither the fair nor a card: some
// seconds. `--webgpu` draws as a Mac does, `--gpu` on its card.
//   node tests/mirrors.mjs [--webgpu] [--gpu]
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { openBrowser } from './marquetry/browser.mjs'

const gpu = process.argv.includes('--gpu') || process.argv.includes('--webgpu')
mkdirSync('.test/mirrors', { recursive: true })
const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-mirrors',
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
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
  page.on('console', (m) => m.type() === 'info' && console.log('    ', m.text()))
  await page.route('**/mirrors.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Mirrors</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'mirrors.html')
  const { told, pictures } = await page.evaluate(async (gpu) => {
    const { drawMirrors } = await import('/tests/marquetry/mirrors.js')
    const canvas = document.createElement('canvas')
    const over =
      gpu && (await (await import('/src/marquetry/webgpu.ts')).openWebGPU(canvas, { show: false }))
    const gl = over ? over.gl : canvas.getContext('webgl2', { antialias: false, alpha: false })
    const read = async (w, h) => {
      if (over) return (await over.read()).rows
      const rows = new Uint8Array(4 * w * h)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rows)
      return rows
    }
    const { told, pictures } = await drawMirrors(canvas, gl, read)
    const shown = {}
    for (const [name, dots] of Object.entries(pictures)) {
      const flat = Object.assign(document.createElement('canvas'), { width: 320, height: 200 }),
        over = flat.getContext('2d'),
        image = over.createImageData(320, 200)
      for (let y = 0; y < 200; y++)
        image.data.set(dots.slice(1280 * y, 1280 * (y + 1)), 1280 * (199 - y))
      for (let i = 3; i < image.data.length; i += 4) image.data[i] = 255
      over.putImageData(image, 0, 0)
      shown[name] = flat.toDataURL('image/png').split(',')[1]
    }
    return { told, pictures: shown }
  }, gpu)
  for (const [name, picture] of Object.entries(pictures))
    writeFileSync(`.test/mirrors/${name.replaceAll(' ', '-')}.png`, Buffer.from(picture, 'base64'))
  for (const { name, share, all } of told)
    ok(share < 0.02, `${name}: ${(100 * share).toFixed(1)} % of ${all} dots show something else`)
  ok(told.length > 3, `${told.length} planes looked at`)

  // What has no mirror shows the light of its place, and that never comes through a wall.
  const room = await browser.newPage()
  room.on('pageerror', (e) => ok(false, e.message))
  await room.route('**/room.html*', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Thin wall</title>' }),
  )
  await room.goto(server.resolvedUrls.local[0] + 'room.html?air=thin-wall')
  const files = await room.evaluate(async () => {
    const { storeOfLight } = await import('/tests/marquetry/thinWall.js')
    const { start, store } = await storeOfLight()
    return [Array.from(start), Array.from(store)]
  })
  for (const [i, name] of ['air.gz', 'store'].entries())
    await room.route(`**/light/air/thin-wall/${name}`, (r) =>
      r.fulfill({ contentType: 'application/octet-stream', body: Buffer.from(files[i]) }),
    )
  const { light, seen } = await room.evaluate(async () => {
    const { besideThinWall, light } = await import('/tests/marquetry/thinWall.js')
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false })
    const read = async (w, h) => {
      const rows = new Uint8Array(4 * w * h)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rows)
      return rows
    }
    return { light, seen: await besideThinWall(canvas, gl, read) }
  })
  const near = (a, b) => Math.abs(Math.log2(a / b)) < 0.35
  const brief = (v) => v.toFixed(3)
  ok(
    near(seen.inner, light.room),
    `in a dark room a thin wall has ${brief(seen.inner)} of ${light.room}`,
  )
  ok(near(seen.outer, light.street), `in the street behind it ${brief(seen.outer)} of ${light.street}`)
  ok(
    near(seen.mirror, seen.white),
    `under an even sky a mirror shows ${brief(seen.mirror)}, white paint ${brief(seen.white)}`,
  )

  // Fine things have their shade. The finest shapes in the sun's map, so that it can be looked up close to a face.
  const sunny = await browser.newPage()
  sunny.on('pageerror', (e) => ok(false, e.message))
  sunny.on('console', (m) => m.type() === 'error' && ok(false, m.text().slice(0, 600)))
  await sunny.route('**/sunny.html*', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Fine shade</title>' }),
  )
  await sunny.goto(server.resolvedUrls.local[0] + 'sunny.html?quality=1,shade:1')
  const sun = await sunny.evaluate(async () => {
    const { fineShade } = await import('/tests/marquetry/fineShade.js')
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false })
    return fineShade(canvas, gl, async (w, h) => {
      const rows = new Uint8Array(4 * w * h)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rows)
      return rows
    })
  })
  ok(sun.ledge < 0.4, `beside a ledge on a wall in grazing sun ${brief(sun.ledge)} of the sun is left`)
  ok(sun.bar < 0.35, `3 m below a bar of 5 cm ${brief(sun.bar)}`)
  const { kept } = sun
  ok(Math.min(kept.wall, kept.ground, kept.beyond) > 0.98, 'what stands free keeps all its soft light')
  ok(kept.shaded < 0.8, `in the shade beside a ledge ${brief(kept.shaded)} of the light is left`)
  ok(
    kept.sunny > kept.shaded + 0.08 && kept.foot < 0.97,
    `in the sun ${brief(kept.sunny)}, at the foot of the wall ${brief(kept.foot)}`,
  )
  ok(
    kept.paned > 0.995,
    `behind a pane ${brief(kept.paned)} is left, as what it mirrors lies in no corner`,
  )
  ok(
    Math.abs(kept.before - kept.foot) < 0.005,
    `and a pane behind the wall leaves ${brief(kept.before)} at its foot`,
  )
  ok(sun.beside > 0.95 && Math.min(...sun.lit) > 20, `and beside it ${brief(sun.beside)}`)
} finally {
  await browser.close()
  await server.close()
}
if (wrong.length) {
  console.error(`${wrong.length} wrong, see .test/mirrors`)
  process.exit(1)
}
