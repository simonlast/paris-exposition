// Finds what flickers when a visitor moves. See docs/critique/README.md, "Walking the site".
//
//   node tools/restless.mjs <folder> [--shard=0/3] [--only=-48,inside] [--gpu]
//
// On a hosted Mac a stop takes a few seconds and the depth is that of a real graphics
// card: run the workflow "Performance on a Mac GPU" with "restless" and download its
// pictures. A container needs minutes for each stop, and is only good for a try.
//
// Walks past every pavilion, along the fixed route and inside each room, circles every
// roof from just above it, and circles the site from the air. The picture has the size
// a visitor sees and the speed is that of the site at 40 frames a second. Each point of
// the scene is followed from frame to frame. It is restless when it turns brighter and
// darker by turns, more than anything beside it explains.
//
// Then it stands still at the last step until the picture settles, and compares: `sharp` is
// the fine detail left while moving, 1 for all of it, and `trail` the share of the picture,
// in per cent, that shows something in motion that is not there at rest.
//
// Ranks by the worst small patch, never by the whole picture: a few flickering squares
// on a roof are lost in an average. `close` is the share of the picture within a metre
// and a half: above 15 per cent the eye is inside a tree, and the stop says nothing.
// Writes the picture, one with the restless points in red, a strip of the worst patch in
// seven frames, and a report per shard.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { comparisonViews } from '../src/archive/matches.ts'
import { pace } from '../src/app/flight.ts'
import { approach, flightFloor, places, walkable } from '../src/world/model.ts'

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

// Eight frames settle the blend with earlier frames, then seven are compared.
const frames = Array.from({ length: 15 }, (_, k) => k - 11)
const speed = (y) => (1.45 * pace(y)) / 40
const stops = []
// Sideways and forwards, as when walking past and looking.
const stroll = (id, v) =>
  stops.push({
    id,
    view: v,
    steps: frames.map((k) => {
      const side = k * speed(v.y) * 0.8,
        on = k * speed(v.y) * 0.6
      return {
        ...v,
        x: v.x + side * Math.cos(v.yaw * rad) + on * Math.sin(v.yaw * rad),
        z: v.z + side * Math.sin(v.yaw * rad) - on * Math.cos(v.yaw * rad),
      }
    }),
  })
// Around a point, looking at it. The bearing is where the eye is, from the point.
const circle = (id, x, z, r, y, target, bearing) => {
  const at = (deg) => ({
    x: x + r * Math.sin(deg * rad),
    z: z - r * Math.cos(deg * rad),
    y,
    yaw: (deg + 180) % 360,
    pitch: Math.atan2(target - y, r) / rad,
  })
  const view = at(bearing)
  if (y < flightFloor(view.x, view.z)) return
  stops.push({ id, view, steps: frames.map((k) => at(bearing + (k * speed(y)) / r / rad)) })
}
places.forEach((p, i) => stroll(`place-${i}-${p.ref}`, { ...approach(p) }))
const route = JSON.parse(readFileSync(new URL('../docs/critique/walk.json', import.meta.url), 'utf8'))
route.stations.forEach((p, i) =>
  stroll(`route-${i + 1}`, { x: p.x, z: p.z, y: eye, yaw: p.looks[0], pitch: 0 }),
)
// Turning the head on the spot, 90 degrees a second, where trails would show first.
route.stations.forEach((p, i) => {
  if (i % 5) return
  const v = { x: p.x, z: p.z, y: eye, yaw: p.looks[0], pitch: 0 }
  stops.push({
    id: `turn-${i + 1}`,
    view: v,
    steps: frames.map((k) => ({ ...v, yaw: v.yaw + (k * 90) / 40 })),
  })
})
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
// Over every roof: from beside it and a little above, looking at the near edge.
// A long building is seen at both ends and in the middle of its sides.
places.forEach((p, i) => {
  const c = Math.cos(p.rot * rad),
    s = Math.sin(p.rot * rad)
  const long = Math.max(p.w, p.d) > 60 ? [-0.4, 0, 0.4] : [0]
  for (const [n, u, v] of [
    [0, 0, -1],
    [90, 1, 0],
    [180, 0, 1],
    [270, -1, 0],
  ])
    for (const [j, t] of long.entries()) {
      const a = ((u || t) * p.w) / (u ? 2 : 1),
        b = ((v || t) * p.d) / (v ? 2 : 1)
      const edge = [p.x + a * c - b * s, p.z + a * s + b * c]
      // Half the sides, turn about, keep the sweep short. Large roofs get them all.
      if (long.length < 2 && (n / 90 + i) % 2) continue
      circle(`roof-${i}-${p.ref}-${n}${j ? '-' + j : ''}`, ...edge, 16, p.h + 5, p.h - 1, n + p.rot + 25)
    }
})
for (const [name, x, z] of [
  ['palaces', 0, -190],
  ['bridge', 0, 40],
  ['esplanade', 0, 380],
])
  for (const [y, r] of [
    [35, 90],
    [120, 220],
  ])
    for (let a = 0; a < 360; a += 45) circle(`air-${name}-${y}-${a}`, x, z, r, y, 0, a)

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
const url = server.resolvedUrls.local[0] + 'restless.html'
async function open() {
  const page = await browser.newPage({ viewport: { width: 1512, height: 900 }, deviceScaleFactor: 2 })
  page.setDefaultTimeout(600000)
  page.on('pageerror', (e) => console.error(e.message))
  await page.route(url, (r) =>
    r.fulfill({ contentType: 'text/html', body: '<canvas id="view" style="display:block"></canvas>' }),
  )
  await page.goto(url)
  await page.evaluate(async () => {
    const { start } = await import('/tools/restlessPage.js')
    window.look = await start(document.querySelector('#view'))
  })
  return page
}
let page = await open()
// A hosted Mac took the graphics context away after 69 stops of release 31, and every stop
// after it was one flat colour with a perfect score. Such a picture compresses to 15 KB.
async function look(id, steps) {
  for (let again = 0; ; again++) {
    const row = await page.evaluate((s) => window.look(s), steps)
    if (row.pictures[''].length > 22000) return row
    if (again) throw new Error(id + ' came out blank twice')
    console.log(id, 'came out blank, starting again')
    await page.close()
    page = await open()
  }
}
console.log(`${mine.length} of ${stops.length} stops`)
const name = ([x, , z]) => {
  const near = places
    .map((p) => ({ p, d: Math.max(0, Math.hypot(x - p.x, z - p.z) - Math.max(p.w, p.d) / 2) }))
    .sort((a, b) => a.d - b.d)[0]
  return near.d < 12 ? `${near.p.ref} ${near.p.name}` : 'open ground or city'
}
const rows = []
for (const { id, view, steps } of mine) {
  const { pictures, ...row } = await look(id, steps)
  for (const [end, data] of Object.entries(pictures)) {
    // Moving and at rest, to compare by eye, only where a visitor walks or turns.
    if (/last|rest/.test(end) && !/^(turn|route)/.test(id)) continue
    writeFileSync(join(folder, id + end + '.jpg'), Buffer.from(data.split(',')[1], 'base64'))
  }
  row.worst = row.worst.map((w) => ({ ...w, at: name(w.point) }))
  rows.push({ id, view, ...row })
  const top = row.worst[0]
  console.log(
    id,
    row.restless.toFixed(3),
    row.close > 15 ? `${row.close}% in the way` : '',
    `sharp ${row.sharp.toFixed(2)} trail ${row.trail.toFixed(3)}`,
    top ? `${top.score} ${top.plant ? 'plant' : ''} ${top.at}` : '',
  )
  writeFileSync(join(folder, `report-${shard}.json`), JSON.stringify(rows, null, 1))
}
await browser.close()
await server.close()
