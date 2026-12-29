import { CatmullRomCurve3, Vector3 } from 'three'
import { grow, pottedPelargoniums, thicket, type Seedling } from '../../plants/bedding.ts'
import { globe, conifer, climber, grassPlot } from '../../plants/gardens.ts'
import { group, groundSheet } from '../../kit/kit.ts'
import { Form, type XYZ } from './form.ts'
import { bankHeight, provence, provenceHeight } from './provencePlan.ts'

// Planting of the Provence pavilion, in its own frame. The court follows
// A46145S, A46192S and A46193S: two turfed banks, little trees with crooked
// stems, evergreens behind the bronze-dark gap in the west wall and pink
// geraniums on the sills. The gallery follows A45648S and A45649S.
const { court, gallery, mas, passage, range } = provence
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
  // The last seven one by one, from left to right in the photograph.
  const seen = [
    [20.61, -0.36, 2],
    [21.18, -0.37, 1],
    [21.88, -0.42, 0],
    [22.69, -0.55, 1],
    [23.33, -0.64, 2],
    [24.1, -0.8, 2],
    [24.89, -0.95, 0],
  ].map(([x, z, kind]) => ({ x, z, kind, size: 1.1 + 0.08 * r() }))
  return gallery.bays.slice(1).flatMap((end, i) => {
    if (i === 2) return []
    if (i === 4) return seen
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
  [20.02, 0.68],
]

// Climbers behind the gate, read off A46192S through its solved camera: one up the corner of the back
// range and along under its eave, one along the low roof beside it, which hangs down before the wall,
// one on the pier by the gallery, and a young one tied to white laths in the court.
type Vine = readonly (readonly [x: number, y: number, z: number, leaf: number])[]
const vines: readonly Vine[] = [
  [
    [-7.02, 0.4, -6.9, 0.1],
    [-7.0, 1.1, -6.93, 0.15],
    [-6.98, 1.9, -6.95, 0.25],
    [-7.02, 2.6, -6.95, 0.5],
    [-6.85, 3.0, -6.93, 0.9],
    [-6.95, 3.3, -6.9, 0.8],
  ],
  [
    [-7.02, 2.6, -6.95, 0.5],
    [-7.3, 3.2, -6.92, 0.5],
    [-7.8, 3.6, -6.92, 0.5],
  ],
  // On the end wall beside the right door. Its place there fits A46192S and leaves the door free in A47900S.
  [
    [-7.93, 0.3, -8.6, 0],
    [-7.93, 1.5, -8.62, 0.1],
    [-7.92, 2.6, -8.65, 0.5],
    [-7.93, 3.2, -8.68, 0.6],
    [-7.95, 3.7, -8.72, 0.45],
    [-8.0, 4.0, -8.74, 0.5],
    [-8.15, 3.9, -8.75, 0.6],
  ],
  [
    [-7.93, 3.2, -8.68, 0.5],
    [-8.12, 3.3, -8.72, 0.55],
    [-8.26, 3.12, -8.75, 0.7],
    [-8.33, 3.0, -8.75, 0.4],
  ],
  [
    [-6.62, 1.9, -5.6, 0.2],
    [-6.9, 2.35, -5.62, 0.6],
    [-7.3, 2.6, -5.68, 0.9],
    [-7.7, 2.62, -5.72, 0.8],
    [-7.95, 2.35, -5.72, 0.6],
  ],
  [
    [-6.62, 1.9, -5.6, 0.2],
    [-6.4, 2.4, -5.62, 0.6],
    [-6.0, 2.62, -5.7, 0.9],
    [-5.6, 2.55, -5.74, 0.9],
    [-5.42, 2.2, -5.7, 0.6],
  ],
  [
    [-7.2, 2.6, -5.68, 0.6],
    [-6.6, 2.72, -5.72, 0.8],
    [-5.9, 2.7, -5.74, 0.8],
  ],
  [
    [-5.25, 0.5, -6.0, 0.3],
    [-5.24, 1.1, -6.05, 0.4],
    [-5.26, 1.8, -6.1, 0.35],
    [-5.24, 2.4, -6.05, 0.5],
    [-5.27, 3.0, -6.15, 0.8],
    [-5.25, 3.5, -6.2, 0.9],
    [-5.28, 3.8, -6.45, 0.5],
  ],
  [
    [-5.25, 0.5, -5.85, 0.2],
    [-5.24, 1.5, -5.85, 0.25],
    [-5.26, 2.6, -5.95, 0.6],
    [-5.25, 3.3, -5.85, 0.9],
    [-5.25, 3.65, -5.8, 0.5],
  ],
  [
    [-7.32, 0.3, -1.2, 0],
    [-7.34, 1.5, -1.2, 0.3],
    [-7.3, 2.1, -1.22, 0.9],
    [-7.34, 2.6, -1.2, 0.9],
    [-7.42, 3.05, -1.22, 0.8],
  ],
  [
    [-7.18, 0.3, -1.22, 0],
    [-7.18, 1.4, -1.22, 0.4],
    [-7.14, 2.0, -1.2, 1],
    [-7.12, 2.6, -1.24, 1],
    [-7.08, 3.0, -1.2, 0.8],
  ],
  [
    [-7.34, 2.0, -1.2, 0.3],
    [-7.48, 2.3, -1.2, 0.4],
    [-7.56, 2.75, -1.2, 0.7],
  ],
]
const bent = (line: Vine) =>
  new CatmullRomCurve3(
    line.map(([x, y, z]) => new Vector3(x, y, z)),
    false,
    'centripetal',
  )
const leafAt = (line: Vine, t: number) => {
  const k = Math.min(line.length - 1.0001, t * (line.length - 1)),
    i = Math.floor(k)
  return line[i][3] + (line[i + 1][3] - line[i][3]) * (k - i)
}
export function vineStems(f: Form) {
  for (const line of vines) {
    const curve = bent(line)
    f.use('wood', 0x51443a, f.vary(0.14))
    const n = Math.ceil(curve.getLength() / 0.12)
    f.tube(
      curve
        .getPoints(n)
        .map(({ x, y, z }, i): XYZ => [
          x + 0.012 * Math.sin(2.1 * i),
          y,
          z + 0.01 * Math.sin(1.7 * i + 2),
        ]),
      (t) => 0.0085 * (1 - 0.65 * t),
      6,
    )
  }
  // The laths that hold the young one.
  f.use('wood', 0xd8d2c4)
  for (const x of [-7.38, -7.26, -7.14])
    f.box(x, bankHeight(x, -1.26), -1.27, 0.028, 1.5 + 0.1 * Math.sin(40 * x), 0.018, 0.003)
  for (const y of [0.95, 1.55]) f.box(-7.26, y, -1.255, 0.3, 0.025, 0.014, 0.003)
}
function gateVines() {
  const r = roll(46192)
  const tufts: Seedling[] = []
  for (const line of vines) {
    const curve = bent(line),
      long = curve.getLength()
    for (let i = 0; i < 26 * long; i++) {
      const t = r()
      if (r() > leafAt(line, t)) continue
      const { x, y, z } = curve.getPoint(t)
      tufts.push({
        x: x + 0.12 * (r() - 0.5),
        y: y + 0.06 * (r() - 0.7),
        z: z + 0.03 + 0.08 * (r() - 0.5),
        size: 0.8 + 0.4 * r(),
        turn: 2.4 * (r() - 0.5) - 0.4,
        tilt: new Vector3(0.5 * (r() - 0.5), 1, 0.25 * r()).normalize(),
        shade: 0.2 * r(),
      })
    }
  }
  grow('vineTuft', tufts)
}

export function provenceGarden() {
  // Coarse pale gravel in the court, as it shows through the gate in A46192S.
  const [west, east] = [court.west, passage.west[0]]
  const [back, front] = [range.wall, -0.4]
  groundSheet((west + east) / 2, court.ground, (back + front) / 2, east - west, front - back, 0xcdc8c1)
  // Turf on the banks in the north-west and north-east of the court.
  grassPlot('provence-west', court.banks.west, bankHeight)
  grassPlot('provence-east', court.banks.east, bankHeight)
  // Beside the house the grass lies flat: a strip along the porch, and a round
  // lawn east of the drive with clipped balls on it. A45671S and A45647S.
  grassPlot('provence-porch', mas.lawns.strip, () => 0.05)
  grassPlot('provence-round', mas.lawns.round, () => 0.06)
  // Both photographs show the two behind each other, which places them.
  globe(50.72, -16.5, 0.72, 0.58, 0.05)
  globe(50.1, -12, 0.8, 0.62, 0.05)

  // Loose green in the iron stand by the gate.
  grow(
    'foliage',
    [-0.13, 0, 0.12].map((d, i) => ({
      x: -10.79 + d,
      y: court.ground + 0.12,
      z: -1.05 + 0.04 * (i - 1),
      size: 0.42,
      height: 0.4,
      turn: 2 * i,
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
  const slim = gallery.tree
  grow('cypress', [
    // Ragged, one side fuller than the other.
    { x: slim.x + 0.02, z: slim.z, y: 1.75, size: 0.8, height: 1.3, turn: 2, shade: 0.2 },
    { x: slim.x + 0.13, z: slim.z, y: 2.35, size: 0.95, height: 1.1, turn: 1, shade: 0.25 },
    { x: slim.x - 0.12, z: slim.z + 0.05, y: 2.8, size: 1.0, height: 1.0, turn: 4, shade: 0.2 },
    { x: slim.x + 0.1, z: slim.z, y: 3.4, size: 1.05, height: 0.95, turn: 5, shade: 0.25 },
    { x: slim.x - 0.04, z: slim.z - 0.05, y: 4.0, size: 0.9, height: 0.95, turn: 3, shade: 0.2 },
  ])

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
  // Nasturtiums out of flower heap up in the jars and hang over the rims on thin stems (A45649S).
  const spill: Seedling[] = []
  for (const [x, z] of jarAt)
    for (let i = 0; i < 34; i++) {
      const a = i * 2.39996 + 0.5 * r(),
        rim = i > 9,
        d = rim ? 0.17 + 0.09 * r() : 0.15 * r()
      spill.push({
        x: x + d * Math.sin(a),
        y: 1.53 + (rim ? 0.05 * r() : 0.12 + 0.12 * r()),
        z: z + d * Math.cos(a),
        size: 1.1 + 0.55 * r(),
        height: rim ? 1 + 0.5 * r() : 0.7,
        turn: a,
        shade: 0.05 + 0.15 * r(),
      })
    }
  grow('potTrail', spill)
  // Ivy-leaved shoots wander over the rims of the pots.
  const wander: Seedling[] = []
  for (const { x, z, size } of ledgePots)
    for (let i = 0; i < 4; i++) {
      const a = 1.57 * i + 1.2 * r(),
        y = provenceHeight(x, z) + 0.21 * size
      wander.push({
        x: x + 0.12 * Math.sin(a),
        y,
        z: z + 0.12 * Math.cos(a),
        size: 0.46 + 0.34 * r(),
        turn: a,
        tilt: new Vector3(0.75 * Math.sin(a), 1, 0.75 * Math.cos(a)).normalize(),
        colour: 0x7c8850,
      })
    }
  grow('ivyGreen', wander)
  grow('trailer', hang)

  // Leaves on the crooked trees, thin enough for the stems to show.
  const leaves: Seedling[] = []
  for (const [i, { tips }] of crookedTrees().entries())
    for (const [x, y, z] of tips) {
      // The one by the steps is almost bare in A46128S.
      if (r() < (i === 3 ? 0.85 : 0.15)) continue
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
  gateVines()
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
  for (const z of mas.bays) globe(mas.bay, z, 0.48, 0.43, mas.porch.sill + 0.58)
}
