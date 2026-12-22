// Finds what flickers when a visitor moves. See critique/README.md, "Walking the site".
//
//   node tools/restless.mjs <folder> [--shard=0/3] [--only=-66,inside] [--gpu]
//
// A container needs up to a minute for each stop. On a hosted Mac the whole sweep takes
// minutes and the depth is that of a real graphics card: run the workflow
// "Performance on a Mac GPU" with "restless" and download its pictures.
//
// Walks a few steps past every pavilion, along the fixed route and inside each room,
// and circles from the air. Each stop gets two numbers, in per cent of the picture:
//   flash   pixels brighter or darker than anything near that spot one step before
//           and after: surfaces that fight, parts that switch, lines that break up
//   crawl   pixels that jump and jump back within a fifth of a pixel of movement:
//           edges and fine patterns without smoothing
// Writes the picture, one with every restless pixel in red, and a report per shard.
// Compare numbers between stops and releases. A still picture never reaches zero.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { comparisonViews } from '../src/matches.ts'
import { approach, flightFloor, places, walkable } from '../src/model.ts'

const args = process.argv.slice(2)
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const folder = args.find((a) => !a.startsWith('--'))
if (!folder) {
  console.error('node tools/restless.mjs <folder> [--shard=0/3] [--only=name,name]')
  process.exit(1)
}
const [shard, shards] = (option('shard') ?? '0/1').split('/').map(Number)
const only = option('only')?.split(',')
const rad = Math.PI / 180
const eye = 1.62

// A step sideways and forwards, as when walking past and looking.
const stops = []
const stroll = (id, v, stride = 0.02) => {
  const steps = []
  for (let k = -2; k <= 2; k++) {
    const side = k * stride * 0.8,
      on = k * stride * 0.6
    steps.push({
      ...v,
      x: v.x + side * Math.cos(v.yaw * rad) + on * Math.sin(v.yaw * rad),
      z: v.z + side * Math.sin(v.yaw * rad) - on * Math.cos(v.yaw * rad),
    })
  }
  stops.push({ id, view: v, steps })
}
places.forEach((p, i) => stroll(`place-${i}-${p.ref}`, { ...approach(p) }))
const route = JSON.parse(readFileSync(new URL('../critique/walk.json', import.meta.url), 'utf8'))
route.stations.forEach((p, i) =>
  stroll(`route-${i + 1}`, { x: p.x, z: p.z, y: eye, yaw: p.looks[0], pitch: 0 }),
)
// Inside: the open spot farthest from any wall, looking along the longest way.
const clear = (x, z, yaw) => {
  let d = 0
  while (d < 40 && walkable(x + d * Math.sin(yaw * rad), z - d * Math.cos(yaw * rad))) d += 0.5
  return d
}
places.forEach((p, i) => {
  const c = Math.cos(p.rot * rad),
    s = Math.sin(p.rot * rad)
  let best
  for (let u = -p.w / 2 + 1.5; u <= p.w / 2 - 1.5; u += 1)
    for (let v = -p.d / 2 + 1.5; v <= p.d / 2 - 1.5; v += 1) {
      const x = p.x + u * c - v * s,
        z = p.z + u * s + v * c
      if (!walkable(x, z)) continue
      const room = Math.min(...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => clear(x, z, a)))
      if (!best || room > best.room) best = { x, z, room }
    }
  if (!best || best.room < 1) return
  const all = Array.from({ length: 16 }, (_, k) => ({
    yaw: k * 22.5,
    d: clear(best.x, best.z, k * 22.5),
  }))
  const far = all.reduce((a, b) => (b.d > a.d ? b : a)).yaw
  const v = { x: best.x, z: best.z, y: eye, yaw: far, pitch: 0 }
  stroll(`inside-${i}-${p.ref}`, v)
  stroll(`inside-${i}-${p.ref}-floor`, { ...v, yaw: (far + 180) % 360, pitch: -25 })
})
// Rooms that only a photograph opens.
for (const m of comparisonViews)
  if (!m.flight && !walkable(m.x, m.z)) {
    const v = { x: m.x, z: m.z, y: eye, yaw: m.yaw, pitch: 0 }
    stroll(`photo-${m.id}`, v)
    stroll(`photo-${m.id}-floor`, { ...v, pitch: -25 })
  }
// Circles from the air, turning about a point on the ground.
for (const [name, cx, cz] of [
  ['palaces', 0, -190],
  ['bridge', 0, 40],
  ['esplanade', 0, 380],
])
  for (const [y, r] of [
    [35, 90],
    [120, 220],
  ])
    for (let a = 0; a < 360; a += 45) {
      const at = (deg) => ({
        x: cx + r * Math.sin(deg * rad),
        z: cz + r * Math.cos(deg * rad),
        y,
        yaw: (720 - deg) % 360,
        pitch: -Math.atan2(y, r) / rad,
      })
      const view = at(a)
      if (y < flightFloor(view.x, view.z)) continue
      stops.push({
        id: `air-${name}-${y}-${a}`,
        view,
        steps: [-2, -1, 0, 1, 2].map((k) => at(a + k * 0.1)),
      })
    }

const mine = stops
  .filter((s) => !only || only.some((o) => s.id.includes(o)))
  .filter((_, i) => i % shards === shard)
mkdirSync(folder, { recursive: true })
const server = await createServer({
  logLevel: 'silent',
  server: { host: '127.0.0.1', port: 5390 + shard, hmr: false, ws: false, watch: null },
  cacheDir: join(tmpdir(), 'restless-' + shard),
})
await server.listen()
const browser = await chromium.launch(
  args.includes('--gpu')
    ? { channel: 'chrome' }
    : {
        executablePath: process.env.CHROME,
        args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
      },
)
const page = await browser.newPage({ viewport: { width: 1000, height: 700 } })
page.setDefaultTimeout(600000)
page.on('pageerror', (e) => console.error(e.message))
const url = server.resolvedUrls.local[0] + 'restless.html'
await page.route(url, (r) =>
  r.fulfill({ contentType: 'text/html', body: '<canvas id="view" style="display:block"></canvas>' }),
)
await page.goto(url)
await page.evaluate(async () => {
  const { start } = await import('/tools/restlessPage.js')
  window.look = await start(document.querySelector('#view'))
})
console.log(`${mine.length} of ${stops.length} stops`)
const name = ([x, , z]) => {
  const near = places
    .map((p) => ({ p, d: Math.max(0, Math.hypot(x - p.x, z - p.z) - Math.max(p.w, p.d) / 2) }))
    .sort((a, b) => a.d - b.d)[0]
  return near.d < 12 ? `${near.p.ref} ${near.p.name}` : 'open ground or city'
}
const rows = []
for (const { id, view, steps } of mine) {
  const hairs = [-1, 1].map((k) => ({ ...view, yaw: view.yaw + k * 0.006 }))
  const { plain, marked, ...row } = await page.evaluate((s) => window.look(s), { view, steps, hairs })
  writeFileSync(join(folder, id + '.jpg'), Buffer.from(plain.split(',')[1], 'base64'))
  writeFileSync(join(folder, id + '-red.jpg'), Buffer.from(marked.split(',')[1], 'base64'))
  row.worst = row.worst.map((w) => ({ ...w, at: w.point ? name(w.point) : 'sky' }))
  rows.push({ id, view, ...row })
  console.log(id, 'flash', row.flash.toFixed(3), 'crawl', row.crawl.toFixed(3), row.worst[0]?.at ?? '')
  writeFileSync(join(folder, `report-${shard}.json`), JSON.stringify(rows, null, 1))
}
await browser.close()
await server.close()
