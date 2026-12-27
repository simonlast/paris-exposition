import { grow, pottedPelargoniums, thicket, type Seedling } from '../../plants/bedding.ts'
import { ball, conifer, climber, grassPlot } from '../../plants/gardens.ts'
import { group } from '../../kit/kit.ts'
import { Form, type XYZ } from './form.ts'
import { bankHeight, provence, provenceHeight } from './provencePlan.ts'

// Planting of the Provence pavilion, in its own frame. The court follows
// A46145S, A46192S and A46193S: two turfed banks, little trees with crooked
// stems, evergreens behind the bronze-dark gap in the west wall and pink
// geraniums on the sills. The gallery follows A45648S and A45649S.
const { court, gallery, mas } = provence
const roll = (seed: number) => {
  let s = Math.imul(seed + 11, 2654435761) >>> 0
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
}

// Small trees grown on crooked stems against the walls. The limbs are drawn
// with the building, the leaves with the planting, from the same numbers.
type Limb = { points: XYZ[]; from: number; to: number }
const crooked: [x: number, z: number, y: number, tall: number, lean: number][] = [
  [-18.05, -0.75, 0, 1.75, 40],
  [-18.0, -1.75, 0, 1.6, -30],
  [-17.9, -6.0, 0, 1.55, 150],
  [-6.62, -5.6, 0, 1.75, 300],
  [-6.4, -0.75, 0, 1.9, 10],
]
export function crookedTrees() {
  return crooked.map(([x, z, , tall, lean], i) => {
    const r = roll(i)
    const y = bankHeight(x, z)
    const limbs: Limb[] = [],
      tips: XYZ[] = []
    const stem = (from: XYZ, way: number, long: number, thick: number, level: number) => {
      const points: XYZ[] = [from]
      let [px, py, pz] = from,
        turn = way
      const n = level ? 4 : 5
      for (let k = 1; k <= n; k++) {
        turn += (r() - 0.5) * (level ? 1.5 : 2)
        const out = (level ? 0.62 : 0.3) * (0.5 + r()),
          step = long / n
        px += Math.sin(turn) * out * step
        pz += Math.cos(turn) * out * step
        py += step * (level ? 0.35 + 0.75 * r() : 0.95)
        points.push([px, py, pz])
      }
      limbs.push({ points, from: thick, to: thick * 0.55 })
      const end = points[n]
      if (level > 2) tips.push(end)
      else
        for (let b = 0; b < (level ? 3 : 4); b++)
          stem(
            b ? points[n - (b % 2)] : end,
            turn + (b - 1.4) * 1.5 + 0.6 * r(),
            long * (0.55 + 0.25 * r()),
            thick * 0.55,
            level + 1,
          )
    }
    stem([x, y - 0.05, z], (lean * Math.PI) / 180, tall * 0.5, 0.055, 0)
    return { limbs, tips }
  })
}
export function crookedStems(f: Form) {
  for (const { limbs } of crookedTrees())
    for (const { points, from, to } of limbs) {
      f.use('wood', 0x5d5348, f.vary(0.12))
      f.tube(points, (t) => from + (to - from) * t, from > 0.03 ? 8 : 5)
    }
}

// Pots of three sorts on the ledge before each salon, as A45649S has seven of them.
export const ledgePots = (() => {
  const r = roll(69)
  return gallery.bays.slice(1).flatMap((end, i) => {
    if (i === 2) return []
    const start = gallery.bays[i] + 0.42
    const n = 7
    return Array.from({ length: n }, (_, k) => ({
      x: start + ((end - 0.3 - start) * (k + 0.5)) / n + 0.08 * (r() - 0.5),
      z: -0.68 + 0.06 * (r() - 0.5),
      kind: Math.floor(r() * 3),
      size: 0.94 + 0.14 * r(),
    }))
  })
})()
export const jarAt = [
  [5, 0.68],
  [10, 0.68],
  [15.6, 0.68],
  [20.15, 0.68],
]

export function provenceGarden() {
  // Turf on the banks in the north-west and north-east of the court.
  grassPlot('provence-west', court.banks.west, bankHeight)
  grassPlot('provence-east', court.banks.east, bankHeight)
  // Beside the house the grass lies flat: a strip along the porch, and a round
  // lawn east of the drive with clipped balls on it. A45671S and A45647S.
  grassPlot('provence-porch', mas.lawns.strip, () => 0.05)
  grassPlot('provence-round', mas.lawns.round, () => 0.06)
  ball(50.35, -14.6, 0.05, 2.7)
  ball(50.7, -18.6, 0.05, 2.3)

  // Loose green in the iron stand by the gate.
  grow(
    'pelargonium',
    [-0.13, 0, 0.12].map((d, i) => ({
      x: -10.79 + d,
      y: court.ground + 0.12,
      z: -1.05 + 0.04 * (i - 1),
      size: 0.42,
      height: 0.4,
      turn: 2 * i,
      colour: 0xe0a2a4,
      shade: 0.1,
    })),
  )
  // Dark evergreens fill the gap in the west wall, behind the statue.
  for (const [x, z, r, h] of [
    [-19.6, -2.75, 0.62, 4.1],
    [-19.75, -3.55, 0.7, 5],
    [-19.6, -4.4, 0.66, 4.6],
    [-19.75, -5.1, 0.55, 4],
  ])
    conifer(x, z, r, h, 0)
  thicket('laurel', [-19.0, -2.7], [-19.0, -5.1], 5, { y: 0.4, size: 0.5, depth: 0.2 })
  // The tall narrow tree seen through the east arch in A45649S.
  grow('cypress', [{ x: 28.9, y: 1.02, z: -12.35, size: 1.15, height: 1.75, turn: 2, shade: 0.1 }])

  // Boxes on both sills, as A46192S has them: a low dark layer of leaves, bare
  // woody geraniums with small heads over it, so loose that the white pier shows
  // between them, and a few thin sprays down the front of the wall.
  const low: Seedling[] = [],
    tall: Seedling[] = [],
    spray: Seedling[] = [],
    hang: Seedling[] = []
  const r = roll(7)
  const pinks = [0xe0a2a4, 0xd98d92, 0xebc4bd, 0xb8545c, 0xe8dcd2]
  court.windows.forEach(([x0, x1], window) => {
    const wide = x1 - x0,
      high = window ? 0.62 : 0.86
    for (let x = x0 + 0.1; x < x1 - 0.06; x += 0.11) {
      const size = 0.55 + 0.2 * r()
      low.push({
        x: x + 0.06 * (r() - 0.5),
        y: court.sill + 0.12,
        z: -0.2 + 0.18 * (r() - 0.5),
        size,
        height: size * (0.55 + 0.35 * r()),
        turn: 6.28 * r(),
        colour: pinks[Math.floor(5 * r())],
        shade: 0.3,
      })
    }
    for (let x = x0 + 0.15; x < x1 - 0.1; x += 0.13 + 0.12 * r()) {
      // Thinner towards the east end of the wide box, where the light comes through.
      const t = (x - x0) / wide
      if (!window && t > 0.55 && r() < 0.3) continue
      const size = high * (0.72 + 0.4 * r()) * (window ? 1 : 1.08 - 0.25 * t)
      tall.push({
        x,
        y: court.sill + 0.12,
        z: -0.25 + 0.14 * (r() - 0.5),
        size,
        height: size * (0.85 + 0.25 * r()),
        turn: 6.28 * r(),
        colour: pinks[Math.floor(5 * r())],
        shade: 0.15,
      })
    }
    for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.3) {
      const t = (x - x0) / wide
      if (r() < (window ? 0.45 : 0.6 - 0.45 * t)) continue
      spray.push({
        x,
        y: court.sill + 0.13,
        z: -0.06,
        size: 0.6 + 0.55 * r(),
        turn: 0.7 * (r() - 0.5),
        shade: 0.1,
      })
    }
  })
  grow('leggy', tall)
  grow('trailer', spray)
  grow('pelargonium', low)

  pottedPelargoniums(
    ledgePots.map(({ x, z, size }) => ({
      x,
      y: provenceHeight(x, z) + 0.2 * size,
      z,
      radius: 0.12 * size,
    })),
    [0xc8402c, 0xd0503a, 0xd98d92, 0xb8344a],
  )
  // Nasturtiums spill from the jars.
  const spill: Seedling[] = []
  for (const [x, z] of jarAt)
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + r(),
        d = i ? 0.2 : 0
      spill.push({
        x: x + d * Math.sin(a),
        y: 1.52,
        z: z + d * Math.cos(a),
        size: 1.25 + 0.6 * r(),
        height: 0.8 + 0.7 * r(),
        turn: a,
        colour: 0xc8662e,
        shade: 0.08,
      })
    }
  grow('nasturtium', spill)
  // Long shoots hang over the rims of the jars and of the pots.
  for (const [x, z] of jarAt)
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + 0.5 * r()
      hang.push({
        x: x + 0.24 * Math.sin(a),
        y: 1.5,
        z: z + 0.24 * Math.cos(a),
        size: 0.5 + 0.5 * r(),
        turn: a,
      })
    }
  for (const { x, z, size } of ledgePots)
    for (let i = 0; i < 3; i++) {
      const a = 6.28 * r(),
        y = provenceHeight(x, z) + 0.21 * size
      hang.push({
        x: x + 0.12 * Math.sin(a),
        y,
        z: z + 0.12 * Math.cos(a),
        size: 0.22 + 0.16 * r(),
        turn: a,
      })
    }
  grow('trailer', hang)

  // Leaves on the crooked trees, thin enough for the stems to show.
  const leaves: Seedling[] = []
  for (const [i, { tips }] of crookedTrees().entries())
    for (const [x, y, z] of tips) {
      // The one by the steps is almost bare in A46128S.
      if (r() < (i === 3 ? 0.6 : 0.15)) continue
      leaves.push({
        x,
        y: y - 0.05,
        // Clear of the court's front wall, or the leaves come out on its other side (A46192S).
        z: Math.min(z, -0.88),
        size: 0.5 + 0.35 * r(),
        height: 0.45 + 0.35 * r(),
        turn: 6.28 * r(),
        shade: 0.05,
      })
    }
  grow('sprig', leaves)

  // Creepers at the piers of the west wall and by the steps to the gallery.
  group(court.west + 0.03, 0.5, -2.3, 90, () => climber(0, 0, 0, 0.4, 3.1, 0.5))
  group(court.west + 0.03, 0.5, -5.5, 90, () => climber(0, 0, 0, 0.4, 3, 0.45))
  group(-5.27, 0.6, -5.9, -90, () => climber(0, 0, 0, 0.5, 3, 0.5))
  // A creeper has run along the eave of the low roof in the north-east, heaped at both ends, and
  // hangs from there in thin strands (A46192S, read off through the camera of that view).
  const eave = 2.62
  for (const [x, wide, long, cover] of [
    [-7.35, 0.55, 0.95, 0.9],
    [-6.75, 0.8, 0.4, 0.55],
    [-6.1, 0.7, 0.45, 0.6],
    [-5.5, 0.6, 0.95, 0.9],
  ])
    climber(x, eave - long + 0.3, -5.84, wide, long, cover)
  for (const [x, long] of [
    [-7.5, 1.75],
    [-7.28, 0.9],
    [-6.88, 0.55],
    [-5.62, 1.0],
    [-5.42, 1.7],
    [-5.3, 1.35],
  ])
    climber(x, eave - long, -5.87, 0.3, long + 0.3, 0.55)
  // A loose climbing rose on the gallery's pale wall, seen through the eastern window of the arcade.
  group(-5.27, 0, -2.75, -90, () => {
    const canes: Seedling[] = []
    for (let i = 0; i < 17; i++) {
      const t = i / 17
      canes.push({
        x: (0.12 + 0.42 * t) * (r() - 0.5) * 2,
        y: 0.7 + 1.95 * t,
        z: 0.07 + 0.08 * r(),
        size: 0.6 + 0.3 * r(),
        height: 0.55 + 0.3 * r(),
        turn: 6.28 * r(),
        colour: 0xe0a2a4,
        shade: 0.15 * r(),
      })
    }
    grow('wallRose', canes)
  })
  // Small blue flowers along the front of the eastern bank.
  const edge: Seedling[] = []
  const [from, to] = [court.banks.east[1], court.banks.east[2]]
  for (let i = 0; i < 16; i++) {
    const t = (i + r()) / 16
    const x = from[0] + (to[0] - from[0]) * t + 0.12,
      z = from[1] + (to[1] - from[1]) * t
    edge.push({
      x,
      y: bankHeight(x, z),
      z,
      size: 0.75 + 0.4 * r(),
      turn: 6.28 * r(),
      colour: 0x7f86b8,
      shade: 0.2,
    })
  }
  grow('lobelia', edge)
  // Clipped bays in the third arch of the porch.
  for (const z of [-11.15, -12.95]) ball(43.55, z, 0.62, 1.7)
}
