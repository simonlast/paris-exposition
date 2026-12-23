import { grow, pottedPelargoniums, thicket, type Seedling } from '../bedding.ts'
import { ball, conifer, climber, grassPlot } from '../gardens.ts'
import { group } from '../kit.ts'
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
      size: 0.7,
      height: 0.75,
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

  // Geraniums and ivy leaves along both sills of the arcade.
  const sill: Seedling[] = [],
    hang: Seedling[] = []
  const r = roll(7)
  const pinks = [0xe0a2a4, 0xd98d92, 0xebc4bd, 0xcf6f73, 0xe8dcd2]
  for (const [x0, x1] of court.windows) {
    for (let x = x0 + 0.12; x < x1 - 0.08; x += 0.2)
      for (const z of [-0.33, -0.15]) {
        const size = 1.05 + 0.5 * r()
        sill.push({
          x: x + 0.07 * (r() - 0.5),
          y: court.sill + 0.16,
          z,
          size,
          height: size * (0.9 + 0.35 * r()),
          turn: 6.28 * r(),
          colour: pinks[Math.floor(5 * r())],
          shade: 0.1,
        })
      }
    for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.42)
      if (r() > 0.3)
        hang.push({ x, y: court.sill + 0.08, z: 0.0, size: 0.8 + 0.6 * r(), turn: (r() - 0.5) * 0.8 })
  }
  grow('pelargonium', sill)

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
  grow('ivy', hang)

  // Leaves on the crooked trees, thin enough for the stems to show.
  const leaves: Seedling[] = []
  for (const [i, { tips }] of crookedTrees().entries())
    for (const [x, y, z] of tips) {
      // The one by the steps is almost bare in A46128S.
      if (r() < (i === 3 ? 0.6 : 0.15)) continue
      leaves.push({
        x,
        y: y - 0.05,
        z,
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
  // Clipped bays in the third arch of the porch.
  for (const z of [-11.15, -12.95]) ball(43.55, z, 0.62, 1.7)
}
