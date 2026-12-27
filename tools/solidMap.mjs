// What stands in a visitor's way off the lawns, read off the finished fair. The
// outlines in src/world/model.ts are drawn by hand and forget a terrace wall or a stall.
// This only ever closes ground, and only where something stands between the knee
// and the head.
import * as T from 'three'
import { at, cell, packLawns, rise } from './lawnMap.mjs'

// Something is in a body's way that rises from below the brow to over the hip. A sill, a plinth or a kerb does not, and an awning is passed under.
// Only the square it stands in is closed: a clearance would shut narrow doorways.
const knee = 0.55,
  hip = 0.8,
  brow = 1.4,
  head = 1.65
const fine = 10
// A drawn floor may lie this far below or above the one that the rules know.
const deepest = 0.6,
  highest = 0.42
// Lies flat, but nobody stands on it.
const noFloor = /water|Netherlands inside/i
// The doors of the Italian hall open for whoever comes up to them, and what fills
// the hall until then goes away. The low gates round the middle of the Cour des
// Métiers are drawn shut, as in 1925, but a visitor passes them to reach the lawns.
// That is a choice for walking, like lawnGates in src/places/lambert/lambertSites.ts.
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
  // The drawn floor by squares of 20 cm: the highest lying face within a step of the
  // rule, against the rule's own height.
  const west = -800,
    north = -340,
    wide = 6400,
    deep = 4900
  const rule = new Float32Array(wide * deep),
    top = new Float32Array(wide * deep).fill(-Infinity),
    wet = new Uint8Array(wide * deep)
  const lie = (a, b, c, water) => {
    const area = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)
    if (Math.abs(area) < 1e-4) return
    // Only what lies flatter than 45 degrees.
    const p = (b.y - a.y) * (c.z - a.z) - (c.y - a.y) * (b.z - a.z),
      q = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)
    if (p * p + q * q > area * area) return
    const square = (v, from, n) => Math.max(0, Math.min(n, Math.floor((v - from) / cell)))
    const i1 = square(Math.max(a.x, b.x, c.x), west, wide - 1),
      j1 = square(Math.max(a.z, b.z, c.z), north, deep - 1)
    for (let j = square(Math.min(a.z, b.z, c.z), north, deep); j <= j1; j++)
      for (let i = square(Math.min(a.x, b.x, c.x), west, wide); i <= i1; i++) {
        const x = west + (i + 0.5) * cell,
          z = north + (j + 0.5) * cell
        const v = ((x - a.x) * (c.z - a.z) - (c.x - a.x) * (z - a.z)) / area,
          w = ((b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z)) / area
        if (v < 0 || w < 0 || v + w > 1) continue
        const k = j * wide + i,
          y = a.y + v * (b.y - a.y) + w * (c.y - a.y)
        if (y <= top[k]) continue
        // Zero has not been asked yet, NaN is nowhere to stand.
        if (rule[k] === 0) rule[k] = about(x, z) ? floor(x, z) || 1e-6 : NaN
        if (!(y > rule[k] - deepest && y < rule[k] + highest)) continue
        top[k] = y
        wet[k] = water
      }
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
    const water = noFloor.test(o.name + ' ' + g.name) ? 1 : 0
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
        if (Math.min(a.y, b.y, c.y) < 5) lie(a, b, c, water)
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
  // Whether a visitor can stand there is slow to ask, so only where it matters.
  for (let k = 0; k < top.length; k++) {
    if (top[k] === -Infinity || Math.abs(top[k] - rule[k]) < 0.2) continue
    const x = west + ((k % wide) + 0.5) * cell,
      z = north + (Math.floor(k / wide) + 0.5) * cell
    if (!inFair(x, z) || !clear(x, z)) top[k] = -Infinity
  }
  return { stands: [...stands.values()], floors: { west, north, wide, deep, rule, top, wet } }
}
// The squares of the map that they fill.
export function closed(stands) {
  const square = (x, z) => at(Math.floor(x / cell), Math.floor(z / cell))
  const map = new Map()
  for (const [low, high, i, j] of stands) {
    if (low > brow || high < hip) continue
    map.set(square((i + 0.5) / fine, (j + 0.5) / fine), 0)
  }
  return map
}

// Floors that the rules do not know: at least 60 cm wide and a square metre large,
// and more than 20 cm off. Water and the like go to `closed`.
export function drawnFloors({ west, north, wide, deep, rule, top, wet }, map, heights = new Map()) {
  // The quays have heights of their own.
  const off = (k) =>
    rule[k] < -2 ? 0 : top[k] > rule[k] + 0.2 ? 1 : top[k] > -Infinity && top[k] < rule[k] - 0.2 ? -1 : 0
  const sides = [-1, 0, 1].flatMap((j) => [-1, 0, 1].map((i) => j * wide + i))
  const kept = new Int8Array(wide * deep)
  for (let j = 1; j < deep - 1; j++)
    for (let i = 1; i < wide - 1; i++) {
      const k = j * wide + i,
        way = off(k)
      if (way && sides.every((s) => off(k + s) === way)) for (const s of sides) kept[k + s] = way
    }
  for (let k = 0; k < kept.length; k++) {
    if (!kept[k]) continue
    const way = kept[k],
      patch = [k]
    kept[k] = 0
    for (let n = 0; n < patch.length; n++)
      for (const s of sides)
        if (kept[patch[n] + s] === way) {
          kept[patch[n] + s] = 0
          patch.push(patch[n] + s)
        }
    if (patch.length * cell * cell < 1) continue
    for (const q of patch) {
      const square = at(
        (q % wide) + Math.round(west / cell),
        Math.floor(q / wide) + Math.round(north / cell),
      )
      if (wet[q]) map.set(square, 0)
      else heights.set(square, top[q])
    }
  }
  return heights
}

// How high and wide each plant grows, read off its drawn pattern.
function habits(scene) {
  const found = {}
  scene.traverse(({ name, geometry: g }) => {
    const [, species] = /^Bedding · (\w+)/.exec(name) ?? []
    if (!species || !g?.attributes.position?.count) return
    g.computeBoundingBox()
    // Each is drawn in several forms. The tallest and widest count.
    const { top, reach } = found[species] ?? { top: 0, reach: 0 }
    const { max } = g.boundingBox
    found[species] = { top: Math.max(top, max.y), reach: Math.max(reach, max.x) }
  })
  return found
}
// Hedges and shrubs that stand beside the paving, taller than a hip. The outer
// half of their leaves gives way.
export function shrubs(scene, beds) {
  const kinds = habits(scene)
  return beds.flatMap(({ species, plants }) => {
    const kind = kinds[species]
    if (!kind) return []
    return plants
      .filter((p) => kind.top * p.height > hip)
      .map((p) => [p.x, p.y, p.z, (kind.reach * p.size) / 2, p.y + kind.top * p.height])
  })
}
function closeShrubs(map, plants, floor) {
  for (const [x, y, z, r, top] of plants) {
    const ground = floor(x, z)
    if (y > ground + knee || top < ground + hip) continue
    for (let i = Math.floor((x - r) / cell); i <= (x + r) / cell; i++)
      for (let j = Math.floor((z - r) / cell); j <= (z + r) / cell; j++)
        if (Math.hypot((i + 0.5) * cell - x, (j + 0.5) * cell - z) < Math.max(r, 0.15))
          map.set(at(i, j), 0)
  }
}

// The file src/baked/solids.json for a finished scene.
export async function bakeSolids(scene, beds, mod) {
  const { pavedGround, pavedHeight } = await mod('world/model')
  const { inFair } = await mod('world/fair')
  const { survey } = await mod('archive/surveys/survey')
  const read = solids(scene, { clear: pavedGround, floor: pavedHeight, inFair })
  return packSolids(read, survey, shrubs(scene, beds), pavedHeight)
}
export function packSolids({ stands, floors }, survey, plants, floor) {
  const map = closed(stands)
  closeShrubs(map, plants, floor)
  // One stays open where a photographer stood in 1925, close up to a wall or a bed.
  for (const { x, z, flight } of survey)
    if (!flight) map.delete(at(Math.floor(x / cell), Math.floor(z / cell)))
  const heights = drawnFloors(floors, map),
    shut = new Set(map.keys())
  for (const [k, y] of heights) if (!shut.has(k)) map.set(k, y)
  const tiles = Object.entries(packLawns({ map, shut }))
  const text = `{\n  "cell": ${cell},\n  "rise": ${rise},\n  "tiles": {\n${tiles
    .map(([k, v]) => `    "${k}": ${JSON.stringify(v)}`)
    .join(',\n')}\n  }\n}\n`
  return { map: shut, heights, text }
}
