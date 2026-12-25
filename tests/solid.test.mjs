import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { createServer } from 'vite'

// A single-sided face seen from behind is a hole. Look at every monument
// from all round and from above. Whatever each ray meets first must face it.
const eyes = (box, roofs) => {
  const middle = [0, 1, 2].map((k) => (box.min.getComponent(k) + box.max.getComponent(k)) / 2)
  const reach = Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2 + 30
  const height = box.max.y
  const list = []
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 2 * Math.PI + 0.05
    // Plain roofs lie on pavilions of another mesh, which hide their undersides.
    for (const y of [
      roofs ? height + 0.3 * reach : 1.7,
      0.6 * height + (roofs ? 20 : 10),
      height + 0.7 * reach,
    ])
      list.push([middle[0] + reach * Math.cos(a), y, middle[2] + reach * Math.sin(a)])
  }
  return list
}

// First hit of a ray on a triangle soup, through a grid laid over the plan.
export function caster(position, index) {
  const cell = 6,
    grid = new Map()
  const p = (i, k) => position[3 * index[i] + k]
  for (let f = 0; f < index.length; f += 3) {
    const span = (k) => {
      const v = [p(f, k), p(f + 1, k), p(f + 2, k)]
      return [Math.floor(Math.min(...v) / cell), Math.floor(Math.max(...v) / cell)]
    }
    const [x0, x1] = span(0),
      [z0, z1] = span(2)
    for (let x = x0; x <= x1; x++)
      for (let z = z0; z <= z1; z++) {
        const key = x * 65536 + z
        if (!grid.has(key)) grid.set(key, [])
        grid.get(key).push(f)
      }
  }
  return (o, d, far) => {
    let best = far,
      hit
    const seen = new Set()
    const steps = Math.ceil((far * Math.hypot(d[0], d[2])) / (cell / 3)) || 1
    for (let s = 0; s <= steps; s++) {
      const t = (s / steps) * far
      if (hit && t > best + (2 * cell) / Math.max(Math.hypot(d[0], d[2]), 0.05)) break
      const X = Math.floor((o[0] + d[0] * t) / cell),
        Z = Math.floor((o[2] + d[2] * t) / cell)
      const key = X * 65536 + Z
      if (seen.has(key)) continue
      seen.add(key)
      for (const f of grid.get(key) ?? []) {
        const a = [p(f, 0), p(f, 1), p(f, 2)]
        const e = [p(f + 1, 0) - a[0], p(f + 1, 1) - a[1], p(f + 1, 2) - a[2]],
          g = [p(f + 2, 0) - a[0], p(f + 2, 1) - a[1], p(f + 2, 2) - a[2]]
        const n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]
        const along = n[0] * d[0] + n[1] * d[1] + n[2] * d[2]
        if (Math.abs(along) < 1e-9) continue
        const w = [a[0] - o[0], a[1] - o[1], a[2] - o[2]]
        const at = (n[0] * w[0] + n[1] * w[1] + n[2] * w[2]) / along
        if (at < 0.01 || at >= best + 0.03) continue
        const q = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]]
        const u = -(q[0] * g[0] + q[1] * g[1] + q[2] * g[2]) / along,
          v = (q[0] * e[0] + q[1] * e[1] + q[2] * e[2]) / along
        if (u < 0 || v < 0 || u + v > 1) continue
        // Of two faces back to back, the one that shows is the one that counts.
        const shows = along < 0
        if (hit && at > best - 0.03 && !shows) continue
        if (hit && at > best - 0.03 && hit.shows) continue
        best = Math.min(best, at)
        hit = { face: f / 3, shows, at }
      }
    }
    return hit
  }
}

// Low-discrepancy samples, so a run always asks the same questions.
export function backs(shape, roofs = false, rays = 6000) {
  shape.computeBoundingBox()
  const box = shape.boundingBox
  const cast = caster(shape.attributes.position.array, shape.index.array)
  const from = eyes(box, roofs)
  let hits = 0
  const wrong = []
  for (let i = 0; i < rays; i++) {
    const o = from[i % from.length]
    const r = [0.754878, 0.56984, 0.430159].map((g) => (i * g) % 1)
    const aim = ['x', 'y', 'z'].map((k, j) => box.min[k] + (box.max[k] - box.min[k]) * r[j])
    const d = aim.map((v, k) => v - o[k])
    const long = Math.hypot(...d)
    const hit = cast(
      o,
      d.map((v) => v / long),
      2 * long,
    )
    if (!hit) continue
    const y = o[1] + (d[1] / long) * hit.at
    // Undersides below the ground are never seen.
    if (y < 0.3) continue
    hits++
    if (!hit.shows) wrong.push(o.map((v, k) => Math.round((v + (d[k] / long) * hit.at) * 10) / 10))
  }
  return { hits, wrong }
}

async function petitWalls(server) {
  const load = (file) => server.ssrLoadModule('/src/places/petit/' + file + '.ts')
  const { petitFront } = await load('front')
  const { petitSide, petitCorner, petitBack, petitRound } = await load('sides')
  const { site } = await load('plan')
  const forms = {
    'Petit Palais front': petitFront(),
    'Petit Palais side': petitSide(),
    'Petit Palais drum': petitCorner(),
    'Petit Palais back': petitBack(),
  }
  const position = []
  const at = new T.Vector3(),
    turned = new T.Matrix4()
  const stand = (form) => {
    for (const part of form.parts.values())
      for (let i = 0; i < part.count; i++)
        position.push(
          ...at
            .fromArray(part.p, 3 * i)
            .applyMatrix4(turned)
            .toArray(),
        )
  }
  const place = (name, x, z, angle) => {
    turned.makeRotationY((angle * Math.PI) / 180).setPosition(x, 0, z)
    stand(forms[name])
  }
  // The garden court, whose walls close the roof around it.
  const inner = await load('court')
  const courts = [inner.courtRing, inner.courtFront, inner.courtGarden]
  courts.forEach((court, i) => {
    turned.copy(inner.petitCourtFrame(inner.petitCourt[i]))
    stand(court())
  })
  place('Petit Palais front', site.x, site.z, -site.bearing)
  for (const { name, x, z, turn } of petitRound) place(name, x, z, turn)
  // The dome over the porch has a file of its own.
  const over = await server.ssrLoadModule('/src/places/petit/petitDome.ts')
  const { x, z, width, height } = over.petitRoof
  turned.makeScale(width, height, width).setPosition(x, 0, z)
  for (const part of [over.petitDrum(), over.petitSlate(), over.petitZinc()]) {
    const flat = part.index ? part.toNonIndexed() : part
    const p = flat.getAttribute('position')
    for (let i = 0; i < p.count; i++)
      position.push(...at.fromBufferAttribute(p, i).applyMatrix4(turned).toArray())
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(position), 3))
  g.setIndex(Array.from({ length: position.length / 3 }, (_, i) => i))
  return g
}

function joined(a, b) {
  const g = a.clone()
  const first = a.attributes.position.count
  g.setAttribute(
    'position',
    new T.BufferAttribute(
      new Float32Array([...a.attributes.position.array, ...b.attributes.position.array]),
      3,
    ),
  )
  g.setIndex([...a.index.array, ...Array.from(b.index.array, (i) => i + first)])
  return g
}

test('no monument shows the back of a wall or roof', async () => {
  const server = await createServer({
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  try {
    const { monuments, raiseMonument } = await server.ssrLoadModule('/src/places/city/index.ts')
    const faults = []
    for (const name of Object.keys(monuments)) {
      // Small carving has no back, so look at it on the wall that carries it.
      // The Palais d'Antin is the garden end of the Grand Palais.
      const bearer = name.replace(' carving', '')
      const wall =
        bearer === name ? undefined : raiseMonument(monuments[bearer] ? bearer : 'Grand Palais')
      let shape = wall ? joined(wall, raiseMonument(name)) : raiseMonument(name)
      // Its walls are built stone by stone in src/places/petit. The roofs stand on them.
      if (name === 'Petit Palais') shape = joined(shape, await petitWalls(server))
      const { hits, wrong } = backs(shape, name === 'Pavilion roofs')
      if (process.env.HOLES)
        console.log(name, hits, wrong.length, wrong.slice(0, +process.env.HOLES).join(' | '))
      if (wrong.length > 0.004 * hits)
        faults.push(`${name}: ${wrong.length} of ${hits}, first at ${wrong[0]}`)
    }
    assert.deepEqual(faults, [])
  } finally {
    await server.close()
  }
})
