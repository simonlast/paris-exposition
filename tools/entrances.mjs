// Which places a visitor on foot can enter, and which ground is walled off.
//
//   node tools/entrances.mjs
//
// Spreads out over the walkable ground from the start of the visit, in steps of
// 25 cm. Then it lists, for every building of the plan, how much of its footprint a
// visitor can reach, and every walkable pocket that no path leads to. The ground is
// tested in strips, one per processor.
import { availableParallelism } from 'node:os'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { comparisonViews } from '../src/archive/matches.ts'
import { extent, places, walkable } from '../src/world/model.ts'

const step = 0.25
const box = {
  west: Math.max(extent.west, -500),
  east: Math.min(extent.east, 340),
  north: -300,
  south: 624,
}
const w = Math.round((box.east - box.west) / step),
  h = Math.round((box.south - box.north) / step)
const at = (x, z) => Math.round((z - box.north) / step) * w + Math.round((x - box.west) / step)
const spot = (i) => [box.west + (i % w) * step, box.north + Math.floor(i / w) * step]
if (!isMainThread) {
  // Worker n tests every nth row, so that busy and empty ground is shared out evenly.
  const { shared, first, every } = workerData
  const strip = new Uint8Array(shared)
  for (let row = first; row < h; row += every)
    for (let i = row * w; i < (row + 1) * w; i++) strip[i] = walkable(...spot(i)) ? 1 : 0
  parentPort.close()
  process.exit()
}
const shared = new SharedArrayBuffer(w * h)
const every = availableParallelism()
await Promise.all(
  Array.from(
    { length: every },
    (_, first) =>
      new Promise((done, fail) =>
        new Worker(new URL(import.meta.url), { workerData: { shared, first, every } })
          .on('error', fail)
          .on('exit', (code) => (code ? fail(new Error(`Strip ${first} stopped`)) : done())),
      ),
  ),
)
const open = new Uint8Array(shared)

const region = new Int32Array(w * h)
const fill = (start, id) => {
  const stack = [start]
  region[start] = id
  let n = 0
  while (stack.length) {
    const i = stack.pop()
    n++
    for (const j of [i - 1, i + 1, i - w, i + w])
      if (j >= 0 && j < open.length && Math.abs((j % w) - (i % w)) < 2 && open[j] && !region[j]) {
        region[j] = id
        stack.push(j)
      }
  }
  return n
}
const main = fill(at(0, 0), 1)
console.log(`${Math.round(main * step * step)} square metres can be reached on foot from the bridge`)

const pockets = []
for (let i = 0, id = 2; i < open.length; i++)
  if (open[i] && !region[i]) {
    const n = fill(i, id++) * step * step
    if (n >= 2) pockets.push([Math.round(n), ...spot(i)])
  }
console.log('\nWalkable ground that no path leads to: square metres, x, z of a corner')
for (const p of pockets.sort((a, b) => b[0] - a[0])) console.log(' ', p.join('  '))

console.log('\nBuildings a visitor can enter: reference, name, share of the footprint')
const closed = []
for (const p of places) {
  const c = Math.cos((p.rot * Math.PI) / 180),
    s = Math.sin((p.rot * Math.PI) / 180)
  let all = 0,
    reached = 0
  for (let u = -p.w / 2 + 1; u <= p.w / 2 - 1; u += 0.5)
    for (let v = -p.d / 2 + 1; v <= p.d / 2 - 1; v += 0.5) {
      all++
      if (region[at(p.x + u * c - v * s, p.z + u * s + v * c)] === 1) reached++
    }
  if (all && reached / all > 0.02)
    console.log(' ', p.ref, p.name, Math.round((100 * reached) / all) + '%')
  else closed.push(`${p.ref} ${p.name}`)
}
console.log('\nClosed: ' + closed.join(' · '))

console.log('\nPhotographs whose camera stands where nobody can walk to')
for (const m of comparisonViews)
  if (!m.flight && region[at(m.x, m.z)] !== 1) console.log(' ', m.id, m.name)
