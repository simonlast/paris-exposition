// Views for the walk that checks the site away from the photographs.
// See docs/critique/README.md, "Walking the site".
//
//   node tools/walk.mjs route                    chooses the fixed stations, once
//   node tools/walk.mjs mend                     moves stations that a new building shut
//   node tools/walk.mjs jobs <folder> release-10 writes a camera for each view, or with 0/12
//                                                 behind it only for every twelfth
//   node tools/locate.mjs <folder>               draws them
//
// The fixed stations stay the same at every release, so that a fault can be seen to
// go away. Each release adds a few random ones, so that nobody tidies only the route.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { flightFloor, walkable, walkingEye } from '../src/world/model.ts'
import { tilt } from '../src/app/flight.ts'

const file = new URL('../docs/critique/walk.json', import.meta.url)
const live = 'https://simonlast.org/paris-exposition/'
const [mode, folder, release, part = '0/1'] = process.argv.slice(2)
const rad = Math.PI / 180

// Where visitors go: the esplanade, the bridge, the Cours-la-Reine and the Cours Albert Ier.
const open = []
for (let z = -80; z <= 0; z += 4)
  for (let x = -636; x < -212; x += 4) if (walkable(x, z)) open.push({ x, z })
for (let z = -184; z <= 584; z += 4)
  for (let x = -212; x <= 312; x += 4)
    if ((z > 58 ? Math.abs(x) < 112 : z > -58 ? Math.abs(x) < 20 : true) && walkable(x, z))
      open.push({ x, z })

// How far a visitor can walk straight on, up to 90 m.
const reach = (p, yaw) => {
  for (let d = 1; d < 90; d++)
    if (!walkable(p.x + d * Math.sin(yaw * rad), p.z - d * Math.cos(yaw * rad))) return d
  return 90
}
// One look along the path, and one at whatever stands closest beside it.
const looks = (p) => {
  const all = Array.from({ length: 24 }, (_, i) => ({ yaw: i * 15, d: reach(p, i * 15) }))
  const far = all.reduce((a, b) => (b.d > a.d ? b : a))
  const beside = all.filter((a) => a.d > 4 && Math.abs(((a.yaw - far.yaw + 540) % 360) - 180) > 45)
  const near = beside.length
    ? beside.reduce((a, b) => (b.d < a.d ? b : a))
    : all[(far.yaw / 15 + 12) % 24]
  return [far.yaw, near.yaw]
}
// Always the open spot farthest from the stations so far.
const spread = (count, taken) => {
  const from = open.map((p) => Math.min(Infinity, ...taken.map((q) => Math.hypot(p.x - q.x, p.z - q.z))))
  const chosen = []
  while (chosen.length < count) {
    const i = from.reduce((best, d, k) => (d > from[best] ? k : best), 0)
    chosen.push(open[i])
    open.forEach((p, k) => (from[k] = Math.min(from[k], Math.hypot(p.x - open[i].x, p.z - open[i].z))))
  }
  return chosen
}

// The station itself, or the nearest open ground when a new building stands on it.
const opened = (p) => {
  if (walkable(p.x, p.z)) return p
  const far = (q) => Math.hypot(q.x - p.x, q.z - p.z)
  const near = open.reduce((a, b) => (far(b) < far(a) ? b : a))
  console.log(p.x, p.z, 'to', near.x, near.z)
  return { ...near, looks: looks(near) }
}

if (mode === 'route') {
  const start = { x: 0, z: -160 }
  const stations = [start, ...spread(59, [start])].sort((a, b) => a.z - b.z || a.x - b.x)
  const climbs = [
    { x: 0, z: -120 },
    { x: 0, z: 90 },
    { x: 0, z: 340 },
  ]
  writeFileSync(
    file,
    JSON.stringify({ stations: stations.map((p) => ({ ...p, looks: looks(p) })), climbs }, null, 1) +
      '\n',
  )
  console.log(`${stations.length} stations`)
} else if (mode === 'mend') {
  const route = JSON.parse(readFileSync(file, 'utf8'))
  route.stations = route.stations.map(opened)
  // Ground opened since the route was chosen. New stations go last, so the others keep their number.
  while (true) {
    const lone = (p) => Math.min(...route.stations.map((q) => Math.hypot(p.x - q.x, p.z - q.z)))
    const p = open.reduce((a, b) => (lone(b) > lone(a) ? b : a))
    if (lone(p) < 42) break
    route.stations.push({ ...p, looks: looks(p) })
    console.log('new', p.x, p.z)
  }
  writeFileSync(file, JSON.stringify(route, null, 1) + '\n')
} else if (mode === 'jobs' && folder && /^release-\d+$/.test(release ?? '')) {
  const route = JSON.parse(readFileSync(file, 'utf8'))
  // A walk never waits for `mend`. It says which stations it moved.
  route.stations = route.stations.map(opened)
  // Mulberry32, seeded by the release number, so that a run can be repeated.
  let seed = Number(release.slice(8)) * 7919
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
  const views = []
  const walk = (name, p, yaws) =>
    yaws.forEach((yaw, i) =>
      views.push({ id: `${name}-${'ab'[i]}`, x: p.x, z: p.z, y: walkingEye, yaw, pitch: 0, air: 0 }),
    )
  route.stations.forEach((p, i) => walk(`walk-${String(i + 1).padStart(2, '0')}`, p, p.looks))
  for (let i = 1; i <= 10; i++) {
    const p = open[Math.floor(random() * open.length)]
    walk(`${release}-${String(i).padStart(2, '0')}`, p, looks(p))
  }
  route.climbs.forEach((p, i) => {
    for (const y of [6, 20, 60, 180, 420])
      if (y > flightFloor(p.x, p.z))
        views.push({ id: `climb-${i + 1}-${y}`, ...p, y, yaw: 180, pitch: tilt(y), air: 1 })
  })
  mkdirSync(folder, { recursive: true })
  const links = {}
  const [shard, shards] = part.split('/').map(Number)
  for (const [i, { air, ...v }] of views.entries()) {
    if (i % shards !== shard) continue
    // Drawn as a visitor sees it, not through a photograph's lens.
    const lens = { walk: true, eye: v.y, aspect: 1.6 }
    writeFileSync(join(folder, `${v.id}.json`), JSON.stringify({ ...v, ...lens }))
    links[v.id] = `${live}#0,${v.x},${v.z},${v.y},${v.yaw},${+v.pitch.toFixed(2)},${air},-1,explore`
  }
  writeFileSync(
    join(folder, 'links.txt'),
    Object.entries(links)
      .map((l) => l.join(' '))
      .join('\n') + '\n',
  )
  console.log(`${Object.keys(links).length} views`)
} else {
  console.error('node tools/walk.mjs route | mend | jobs <folder> release-10')
  process.exit(1)
}
