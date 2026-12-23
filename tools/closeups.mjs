// Cuts matched close-ups of a photograph and the scene, and looks at the main objects
// from walking distance, for the critics and judges. See critique/README.md.
//
//   node tools/closeups.mjs <folder> <id> … [--shard=0/3] [--scans=<folder>]
//   node tools/closeups.mjs <folder> <id> … --around [--gpu]
//
// With --around it looks at the same things from other places: beyond the frame of the
// photograph, from the left, the right and behind, and close up. The six pictures come
// as one sheet, <folder>/<id>-around.jpg. It needs no details, and prints each place.
// A place that is drawn already is skipped, and "all" stands for every comparison.
// --gpu draws with a Mac's graphics card instead of in software, far faster.
//
// critique/details.json holds the details of each photograph: a name, what to check, and
// a box as left, top, right and bottom in fractions of the picture. "walk" adds a view
// from that many metres away, straight on and from the side.
//
// The photograph is cut from the full scan in public, or else from the scans folder. The scene is drawn at that crop, never enlarged. Each <folder>/<id> gets
// whole.jpg, <nn-name>.jpg with the photograph first and the scene second, the single
// pictures behind them in parts/, and walk-<nn-name>-front.jpg and -side.jpg.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { comparisonViews, photoPath } from '../src/matches.ts'
import { walkable, walkingEye } from '../src/model.ts'

const root = new URL('../', import.meta.url).pathname
const args = process.argv.slice(2)
const option = (name, fallback) =>
  args.find((a) => a.startsWith('--' + name + '='))?.slice(name.length + 3) ?? fallback
const [folder, ...ids] = args.filter((a) => !a.startsWith('--'))
if (!folder || !ids.length) {
  console.error('node tools/closeups.mjs <folder> <id> … [--shard=0/3] [--scans=<folder>]')
  process.exit(1)
}
const [shard, shards] = option('shard', '0/1').split('/').map(Number)
const scans = option('scans', '/mnt/project-files/kahn-full')
const details = JSON.parse(readFileSync(join(root, 'critique/details.json'), 'utf8'))
const around = args.includes('--around')
const long = 1000
const rad = Math.PI / 180
const slug = (text) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '')

const jobs = (ids[0] === 'all' ? comparisonViews.map((m) => m.id) : ids)
  .filter((_, i) => i % shards === shard)
  .map((id) => {
    const view = comparisonViews.find((m) => m.id === id)
    if (!view) throw new Error(`${id} is not a comparison`)
    if (!around && !details[id]) throw new Error(`${id} has no details in critique/details.json`)
    return { id, view, details: details[id] ?? [] }
  })

const server = await createServer({
  logLevel: 'silent',
  server: { port: 5300 + shard, host: '127.0.0.1', hmr: false, ws: false, watch: null },
  cacheDir: join(tmpdir(), 'closeups-' + shard),
})
await server.listen()
const browser = await chromium.launch({
  // The small headless browser has no graphics card, the full one does.
  ...(process.env.CHROME
    ? { executablePath: process.env.CHROME }
    : args.includes('--gpu')
      ? { channel: 'chromium' }
      : {}),
  args: args.includes('--gpu')
    ? ['--use-angle=metal', '--ignore-gpu-blocklist']
    : [
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
        '--js-flags=--expose-gc',
      ],
})
const page = await browser.newPage({ viewport: { width: 1300, height: 1300 } })
page.setDefaultTimeout(600000)
page.on('pageerror', (e) => console.error(e.message))
const url = server.resolvedUrls.local[0] + 'closeups.html'
await page.route(url, (r) =>
  r.fulfill({ contentType: 'text/html', body: '<canvas id="view" style="display:block"></canvas>' }),
)
// A painting is fetched and decoded when it is first drawn, so count all of it.
await page.addInitScript(() => {
  window.asked = window.busy = 0
  for (const name of ['fetch', 'createImageBitmap']) {
    const plain = window[name].bind(window)
    window[name] = (...args) => {
      window.asked++
      window.busy++
      return plain(...args).finally(() => window.busy--)
    }
  }
  // Some textures arrive as plain images, for example the branches in Italy's hall.
  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')
  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    ...src,
    set(value) {
      window.asked++
      window.busy++
      const done = () => {
        window.busy--
        this.removeEventListener('load', done)
        this.removeEventListener('error', done)
      }
      this.addEventListener('load', done)
      this.addEventListener('error', done)
      src.set.call(this, value)
    },
  })
})
const asked = () => page.evaluate(() => window.asked)
const settled = async () => {
  for (let calm = 0, wait = 0; calm < 3 && wait < 200; wait++) {
    await page.waitForTimeout(100)
    calm = (await page.evaluate(() => window.busy)) > 0 ? 0 : calm + 1
  }
}
await page.goto(url)
await page.evaluate(async () => {
  const { start } = await import('/tools/locatePage.js')
  window.locate = await start(document.querySelector('#view'))
})
await settled()
// Loading leaves 2.6 GB behind that is only cleared when it is asked for. Without this
// a machine with 16 GB runs out of memory within a few pictures.
const tidy = () =>
  page.evaluate(async () => {
    for (let i = 0; i < 3 && globalThis.gc; i++) {
      globalThis.gc()
      await new Promise((done) => setTimeout(done, 700))
    }
  })
await tidy()
const draw = async (view, size, file) => {
  const take = () => page.evaluate(([v, l]) => window.locate(v, l), [view, size])
  let before = await asked(),
    r = await take()
  for (let i = 0; i < 3 && before !== (await asked()); i++) {
    before = await asked()
    await settled()
    r = await take()
  }
  const bytes = Buffer.from(r.picture.split(',')[1], 'base64')
  // Out of memory the browser goes on, but every later picture is black.
  if (bytes.length < 9000) {
    console.error(`${file} is black: out of memory. Run again for the photos that are left.`)
    process.exit(3)
  }
  writeFileSync(file, bytes)
  return r
}

// A spot a visitor can stand on, near the wanted distance and side of the target.
const stand = (p, from, distance, turn) => {
  const side = Math.atan2(from.x - p.x, from.z - p.z) + turn * rad
  const far = Math.max(distance, 1.2 * (p.y - p.ground - walkingEye))
  for (const d of [1, 1.3, 1.7, 0.8, 2.2, 3])
    for (const a of [0, 10, -10, 20, -20]) {
      const x = p.x + d * far * Math.sin(side + a * rad),
        z = p.z + d * far * Math.cos(side + a * rad)
      if (!walkable(x, z)) continue
      const level = Math.hypot(p.x - x, p.z - z)
      return {
        x,
        z,
        y: walkingEye,
        yaw: Math.atan2(p.x - x, z - p.z) / rad,
        pitch: Math.atan2(p.y - p.ground - walkingEye, level) / rad,
        walk: true,
        aspect: 4 / 3,
      }
    }
}

// The same things from elsewhere, so that nothing is right in the photograph alone.
const lookAround = async (id, view) => {
  const out = join(folder, id + '-around')
  if (existsSync(join(out, 'places.json'))) return
  mkdirSync(out, { recursive: true })
  const whole = await draw(view, 900, join(out, '1-photograph.jpg'))
  const points = new Float32Array(new Uint8Array(Buffer.from(whole.points, 'base64')).buffer)
  // What the photograph is about: things above the ground near its middle, at their
  // middle distance.
  const near = []
  for (let v = 0.25; v < 0.75; v += 0.02)
    for (let u = 0.25; u < 0.75; u += 0.02) {
      const [x, y, z] = points.subarray(
        3 * (Math.floor(v * whole.h) * whole.w + Math.floor(u * whole.w)),
      )
      if (Number.isFinite(x) && y > whole.ground + 0.4)
        near.push({ x, y, z, away: Math.hypot(x - view.x, z - view.z), ground: whole.ground })
    }
  const half = Math.tan((view.fov * rad) / 2)
  const wide = { ...view, fov: (2 * Math.atan(1.7 * half)) / rad, shift: (view.shift ?? 0) / 1.7 }
  await draw({ ...wide, flat: true }, 900, join(out, '2-beyond-the-frame.jpg'))
  const list = ['1-photograph', '2-beyond-the-frame'],
    places = {}
  if (!near.length) console.log(`${id}: nothing above the ground in the middle to walk round`)
  else {
    const hit = near.sort((a, b) => a.away - b.away)[near.length >> 1]
    // Low enough to be looked at from standing height.
    hit.y = Math.min(hit.y, hit.ground + 5)
    const far = Math.min(hit.away, 30)
    for (const [name, distance, turn] of [
      ['3-from-the-left', far, -60],
      ['4-from-the-right', far, 60],
      ['5-from-behind', far, 180],
      ['6-close-up', Math.max(1.5, far / 4), 20],
    ]) {
      const spot = stand(hit, view, distance, turn)
      if (!spot) {
        console.log(`${id} ${name}: nowhere to stand`)
        continue
      }
      await draw(spot, 900, join(out, name + '.jpg'))
      list.push(name)
      places[name] = spot
      console.log(id, name, [spot.x, spot.z, spot.yaw].map((v) => v.toFixed(1)).join(' '))
    }
  }
  writeFileSync(join(out, 'places.json'), JSON.stringify(places))
  try {
    execFileSync('python3', [join(root, 'tools/closeups.py'), 'sheet', out, ...list], { stdio: 'pipe' })
  } catch {
    console.log(`${id}: no sheet, because Python or its Pillow is missing. The pictures are in ${out}`)
  }
}

for (const { id, view, details } of jobs) {
  await tidy()
  if (around) {
    try {
      await lookAround(id, view)
    } catch (e) {
      console.log(`${id}: ${e.message}`)
    }
    continue
  }
  const out = join(folder, id),
    parts = join(out, 'parts')
  // An older set may hold details that have since been renamed.
  if (existsSync(join(out, 'whole.jpg'))) rmSync(out, { recursive: true })
  mkdirSync(parts, { recursive: true })
  const scan = [
    join(root, 'public', photoPath(view, true)),
    join(root, 'research/photographs/full', id + '.jpg'),
    join(scans, id + '.jpg'),
    join(root, 'public', photoPath(view)),
  ].find((path) => existsSync(path))
  // Only a walk up to something needs to know where in the scene each pixel lies.
  const walks = details.some((d) => d.walk)
  const whole = await draw({ ...view, flat: !walks }, 1200, join(parts, 'whole.scene.jpg'))
  const points = walks && new Float32Array(new Uint8Array(Buffer.from(whole.points, 'base64')).buffer)
  const list = [{ name: 'whole', box: [0, 0, 1, 1], scene: join(parts, 'whole.scene.jpg') }]
  for (const [i, d] of details.entries()) {
    const name = `${String(i + 1).padStart(2, '0')}-${slug(d.name)}`
    const [l, t, r, b] = d.box
    const [cw, ch] = [(r - l) * view.aspect, b - t]
    const height = Math.round(long / Math.max(cw, ch)),
      width = Math.round(height * view.aspect)
    const crop = {
      width,
      height,
      x: Math.round(l * width),
      y: Math.round(t * height),
      w: Math.round((r - l) * width),
      h: Math.round((b - t) * height),
    }
    const scene = join(parts, name + '.scene.jpg')
    await tidy()
    await draw({ ...view, crop, flat: true }, long, scene)
    list.push({ name, box: d.box, scene })
    if (!d.walk) continue
    // The middle of the box may be a gap, so take the nearest thing around it.
    let hit
    for (let v = 0.3; v <= 0.7; v += 0.05)
      for (let u = 0.3; u <= 0.7; u += 0.05) {
        const px = Math.floor((l + u * (r - l)) * whole.w),
          py = Math.floor((t + v * (b - t)) * whole.h)
        const [x, y, z] = points.subarray(3 * (py * whole.w + px))
        const away = Math.hypot(x - view.x, z - view.z)
        if (Number.isFinite(x) && (!hit || away < hit.away))
          hit = { x, y, z, away, ground: whole.ground }
      }
    if (!hit) continue
    for (const [side, turn] of [
      ['front', 0],
      ['side', 50],
    ]) {
      const spot = stand(hit, view, d.walk, turn) ?? stand(hit, view, d.walk, -turn)
      if (spot) await draw(spot, 1200, join(out, `walk-${name}-${side}.jpg`))
      else console.log(`${id} ${name}: nowhere to stand (${side})`)
    }
  }
  console.log(
    execFileSync('python3', [join(root, 'tools/closeups.py'), 'pair', scan, out], {
      input: JSON.stringify(list),
    })
      .toString()
      .trim(),
  )
}
await browser.close()
await server.close()
