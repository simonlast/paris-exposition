import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { backedPane, box, finish, relief } from '../../kit/kit.ts'
import { milk } from './boatParts.ts'

// The stern of Poiret's blue barge. A white balustrade follows its curve, from
// the painted wall on one side to the other, under the edge of the deck.
// A47104S shows its quay end, with the slab standing clear of the dark hull,
// A73764X the river end, and the press photograph of October 1925 the whole
// curve. Its windows give the scale: the rail is 1.77 m above the water and the
// stern runs 1.4 m past the wall. The door behind is inferred.
const wall = -15
const deep = 1.4,
  beam = 2.52
const floor = 0.57,
  slab = 0.1,
  rail = 1.77
const steps = 24

type Point = [number, number]
// The curve, inset by d metres, from the river side to the quay side.
const at = (t: number, d: number): Point => {
  const a = Math.PI * (t - 0.5)
  return [wall - (deep - d) * Math.cos(a), (beam - d) * Math.sin(a)]
}

// A band along the curve, closed on top, below and on both faces.
function band(outer: number, inner: number, low: number, high: number) {
  const run = (d: number) => Array.from({ length: steps + 1 }, (_, i) => at(i / steps, d))
  const shape = new T.Shape(
    [...run(outer), ...run(inner).reverse()].map(([x, z]) => new T.Vector2(x, -z)),
  )
  return new T.ExtrudeGeometry(shape, { depth: high - low, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, low, 0)
}
function plate(d: number, low: number, high: number) {
  const run = Array.from({ length: steps + 1 }, (_, i) => at(i / steps, d))
  const shape = new T.Shape(run.map(([x, z]) => new T.Vector2(x, -z)))
  return new T.ExtrudeGeometry(shape, { depth: high - low, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, low, 0)
}

function joinery(deck: number) {
  const parts: T.BufferGeometry[] = [
    // Slab with a round nosing, foot rail and hand rail.
    plate(0.03, floor, floor + slab),
    band(-0.03, 0.06, floor + 0.025, floor + slab - 0.02),
    band(0.05, 0.1, floor + slab + 0.07, floor + slab + 0.11),
    band(0.03, 0.12, rail - 0.055, rail),
    // The edge of the deck above.
    plate(0, deck - 0.6, deck - 0.03),
    band(-0.05, 0.06, deck - 0.12, deck - 0.03),
    band(-0.04, 0.06, deck - 0.6, deck - 0.54),
  ]
  // Bars stand evenly along the curve, about a hand apart.
  const fine = Array.from({ length: 401 }, (_, i) => at(i / 400, 0.075))
  let length = 0
  const far = fine.map(([x, z], i) =>
    i ? (length += Math.hypot(x - fine[i - 1][0], z - fine[i - 1][1])) : 0,
  )
  const count = Math.round(length / 0.125)
  for (let j = 0; j <= count; j++) {
    const i = Math.min(
      400,
      far.findIndex((d) => d >= (length * j) / count - 1e-6),
    )
    const post = j % 11 === 0 || j === count
    const [x, z] = fine[i],
      w = post ? 0.055 : 0.026
    const low = floor + slab - 0.01
    const [u, v] = fine[Math.min(400, i + 1)],
      [p, q] = fine[Math.max(0, i - 1)]
    parts.push(
      new T.BoxGeometry(w, rail - 0.03 - low, w)
        .rotateY(-Math.atan2(v - q, u - p))
        .translate(x, (rail - 0.03 + low) / 2, z),
    )
  }
  const g = mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)))!
  g.clearGroups()
  g.name = 'Poiret stern gallery'
  return g
}

export function sternGallery(deck: number) {
  finish('paint', () => {
    relief('poiret-stern', () => joinery(deck), 0, 0, 0, 1, 1, 1, milk)
    const foot = floor + slab,
      head = 1.86,
      face = wall - 0.075
    for (const z of [-0.62, 0, 0.62]) box(face, foot, z, 0.07, head - foot, z ? 0.07 : 0.09, milk)
    for (const y of [foot, foot + 0.38, head - 0.06]) box(face, y, 0, 0.066, 0.06, 1.24, milk)
    box(face + 0.005, foot, 0, 0.05, 0.4, 1.2, milk)
  })
  for (const z of [-0.31, 0.31]) backedPane(wall - 0.07, 1.06, z, 0.02, 0.78, 0.56, 0x59636c)
}
