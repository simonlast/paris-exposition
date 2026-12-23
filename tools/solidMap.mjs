// What stands in a visitor's way off the lawns, read off the finished fair. The
// outlines in src/model.ts are drawn by hand and forget a terrace wall or a stall.
// This only ever closes ground, and only where something stands between the knee
// and the head.
import * as T from 'three'
import { at, cell, packLawns } from './lawnMap.mjs'

// Something is in a body's way that rises from below the brow to over the hip. A sill, a plinth or a kerb does not, and an awning is passed under.
// Only the square it stands in is closed: a clearance would shut narrow doorways.
const knee = 0.55,
  hip = 0.8,
  brow = 1.4,
  head = 1.65
const fine = 10
// The doors of the Italian hall open for whoever comes up to them, and what fills
// the hall until then goes away. The low gates round the middle of the Cour des
// Métiers are drawn shut, as in 1925, but a visitor passes them to reach the lawns.
// That is a choice for walking, like lawnGates in src/lambertSites.ts.
const givesWay = /^(Italy · (left|right|core) |cast court gate$)/
const spread = [0.1, 1, 1.9].flatMap((a) => [0.1, 1, 1.9].map((b) => [a, b]))

export function solids(scene, { clear, floor, inFair }) {
  // The rules are slow to ask, and most of the scene is nowhere near a visitor. By
  // squares of 2 m: the lowest and highest floor, or null out of the fair.
  const levels = new Map(),
    feet = new Map(),
    stands = new Map()
  const about = (x, z) => {
    const i = Math.floor(x / 2),
      j = Math.floor(z / 2),
      k = at(i, j)
    let known = levels.get(k)
    if (known === undefined) {
      known = null
      for (const [a, b] of spread) {
        const [px, pz] = [2 * i + a, 2 * j + b]
        if (!inFair(px, pz)) continue
        const y = floor(px, pz)
        known = known ? [Math.min(known[0], y), Math.max(known[1], y)] : [y, y]
      }
      levels.set(k, known)
    }
    return known
  }
  const within = (x, y, z) => {
    const near = about(x, z)
    return near !== null && y > near[0] + 0.2 && y < near[1] + head + 0.4
  }
  const put = (x, y, z) => {
    if (!within(x, y, z)) return
    const i = Math.floor(fine * x),
      j = Math.floor(fine * z),
      k = (i + 16384) * 32768 + j + 16384
    let y0 = feet.get(k)
    if (y0 === undefined) {
      const [px, pz] = [(i + 0.5) / fine, (j + 0.5) / fine]
      feet.set(k, (y0 = inFair(px, pz) && clear(px, pz) ? floor(px, pz) : null))
    }
    if (y0 === null || y < y0 + knee || y > y0 + head) return
    const seen = stands.get(k)
    if (!seen) stands.set(k, [y - y0, y - y0, i, j])
    else ((seen[0] = Math.min(seen[0], y - y0)), (seen[1] = Math.max(seen[1], y - y0)))
  }
  const m = new T.Matrix4(),
    own = new T.Matrix4(),
    box = new T.Box3(),
    p = [0, 1, 2].map(() => new T.Vector3())
  scene.updateMatrixWorld(true)
  scene.traverse((o) => {
    const g = o.geometry
    if (!o.isMesh || !g.attributes.position) return
    // Beds and trunks have rules of their own. Crowns are walked under.
    if (/^(Bedding|Trees)/.test(o.name) || /^(Bedding|Trees)/.test(g.name)) return
    if (givesWay.test(o.name) || givesWay.test(g.name)) return
    const { position } = g.attributes,
      { index } = g
    g.computeBoundingBox()
    const count = Math.min(index?.count ?? position.count, g.drawRange.count)
    for (let q = 0; q < (o.isInstancedMesh ? o.count : 1); q++) {
      m.copy(o.matrixWorld)
      if (o.isInstancedMesh) m.multiply((o.getMatrixAt(q, own), own))
      box.copy(g.boundingBox).applyMatrix4(m)
      if (box.max.y < -7 || box.min.y > 8) continue
      for (let t = 0; t < count; t += 3) {
        p.forEach((v, i) =>
          v.fromBufferAttribute(position, index ? index.getX(t + i) : t + i).applyMatrix4(m),
        )
        const [a, b, c] = p
        if (Math.max(a.y, b.y, c.y) < -7 || Math.min(a.y, b.y, c.y) > 8) continue
        const long = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a))
        // Roads, water, skies and far hills.
        if (long > 80) continue
        // Most triangles are small, and one look at them is enough.
        if (
          long < 0.8 &&
          !p.some((v) => within(v.x, v.y, v.z)) &&
          !within((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3)
        )
          continue
        const n = Math.max(1, Math.ceil(long * fine))
        for (let i = 0; i <= n; i++)
          for (let j = 0; j <= n - i; j++) {
            const v = i / n,
              w = j / n,
              u = 1 - v - w
            const y = a.y * u + b.y * v + c.y * w
            if (y > -6.5 && y < 7) put(a.x * u + b.x * v + c.x * w, y, a.z * u + b.z * v + c.z * w)
          }
      }
    }
  })
  return [...stands.values()]
}
// The squares of the map that they fill. One stays open where a photographer stood
// in 1925, close up to a wall.
export function closed(stands, stations = []) {
  const square = (x, z) => at(Math.floor(x / cell), Math.floor(z / cell))
  const map = new Map()
  for (const [low, high, i, j] of stands) {
    if (low > brow || high < hip) continue
    map.set(square((i + 0.5) / fine, (j + 0.5) / fine), 0)
  }
  for (const { x, z, flight } of stations) if (!flight) map.delete(square(x, z))
  return map
}

// The file src/solids.json for a finished scene.
export async function bakeSolids(scene, mod) {
  const { pavedGround, pavedHeight } = await mod('model')
  const { inFair } = await mod('fair')
  const stands = solids(scene, { clear: pavedGround, floor: pavedHeight, inFair })
  const { survey } = await mod('survey')
  const map = closed(stands, survey)
  const tiles = Object.entries(packLawns({ map, shut: new Set() }))
  const text = `{\n  "cell": ${cell},\n  "tiles": {\n${tiles
    .map(([k, v]) => `    "${k}": ${JSON.stringify(v)}`)
    .join(',\n')}\n  }\n}\n`
  return { map, text, stands }
}
