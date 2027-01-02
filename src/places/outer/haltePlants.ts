import { Vector3 } from 'three'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { heap, leafyMound } from '../../plants/flowerBeds.ts'
import { bush, dice, shorn } from '../../plants/gardens.ts'

// The planting of the Halte-relais in its own frame, from the colour plates A45625S to
// A45627S of July 1925 and Cnum plate II-51.
// The colour is that of the few flowers of an ivy geranium, which stay green here.
const greens = [0x66753c, 0x73803f, 0x5a6a36]

// Ivy over a ledge along x, facing +z: a low mound on top, and tresses that hang apart
// at the given places, each with its own length.
function ivy(
  r: () => number,
  y: number,
  z: number,
  from: number,
  to: number,
  tresses: [number, number][],
  thick = 1,
) {
  const plants: Seedling[] = []
  const n = Math.round((to - from) * 7 * thick)
  for (let i = 0; i < n; i++)
    plants.push({
      x: from + ((i + r()) / n) * (to - from),
      y: y - 0.02,
      z: z - 0.1 + 0.14 * r(),
      size: 0.6 + 0.3 * r(),
      height: 0.4 + 0.36 * r(),
      turn: 6.3 * r(),
      tilt: new Vector3(1.1 * (r() - 0.5), 0.8, 0.5 + 0.5 * r()).normalize(),
      colour: greens[Math.floor(3 * r())],
    })
  for (const [x, long] of tresses)
    // Sprays that follow one another down the face, thinner towards the end.
    for (let d = 0; d < long; d += 0.14)
      for (let k = 0; k < (d < 0.4 * long ? 2 : 1); k++)
        plants.push({
          x: x + (0.1 - 0.06 * (d / long)) * (r() - 0.5) * 2 + 0.05 * Math.sin(5 * d + x),
          y: y + 0.03 - d,
          z: z + 0.035 + 0.02 * r(),
          size: (0.62 - 0.25 * (d / long)) * (0.8 + 0.3 * r()),
          height: 0.75 + 0.25 * r(),
          turn: 6.3 * r(),
          tilt: new Vector3(0.5 * (r() - 0.5), -1, 0.16 + 0.14 * r()).normalize(),
          colour: greens[Math.floor(3 * r())],
        })
  return plants
}
// The same along another line: `to` maps its own place to the frame.
const turned = (plants: Seedling[], x: number, z: number, side: 1 | -1) =>
  plants.map((p) => ({
    ...p,
    x: x + side * p.z,
    z: z - p.x,
    tilt: new Vector3(side * p.tilt!.z, p.tilt!.y, -p.tilt!.x),
  }))

export function haltePlants(bed: readonly (readonly [number, number])[]) {
  const r = dice(110, 1925)
  // Balcony: thickest beside the stair, then one tress to each pair of lights.
  grow('ivyGreen', [
    ...ivy(r, 4.03, 3.44, 4.35, 10.55, [
      [4.5, 1.16],
      [4.8, 1.28],
      [5.12, 1.1],
      [5.45, 0.85],
      [6.3, 0.76],
      [7.05, 0.95],
      [7.5, 0.55],
      [8.15, 0.98],
      [8.8, 0.67],
      [9.35, 0.88],
      [9.95, 0.61],
      [10.4, 1.04],
    ]),
    ...turned(
      ivy(r, 4.03, 0.02, -3.2, -1.3, [
        [-3.0, 0.7],
        [-2.3, 0.5],
        [-1.7, 0.6],
      ]),
      10.6,
      0,
      1,
    ),
    // Terrace side, a deep curtain in plate II-51. It is 10 m long and ends at the corner.
    ...turned(
      ivy(
        r,
        3.62,
        0.1,
        0.4,
        9.9,
        Array.from({ length: 34 }, (_, i): [number, number] => [0.5 + i * 0.28, 0.6 + 0.5 * r()]),
        2,
      ),
      -3.5,
      0,
      -1,
    ),
    // Planter over the sign.
    ...ivy(r, 5.35, 0.36, -3.25, -0.85, [
      [-3.1, 0.62],
      [-2.85, 0.75],
      [-2.6, 0.4],
      [-2.3, 0.55],
    ]),
    // From the caps of the stair, at the foot of the next block. The faces stay bare.
    ...[
      [0.86, 1.59, 0.72],
      [1.86, 2.15, 1.05],
      [2.92, 2.82, 0.95],
      [3.98, 3.45, 1.2],
    ].flatMap(([x, y, long]) =>
      ivy(r, y + 0.04, 3.52, x - 0.12, x + 0.16, [
        [x, long],
        [x + 0.13, 0.55 * long],
      ]),
    ),
  ])
  // Leaves of the hydrangeas, broad and hanging, below and between the heads.
  for (const [x, y] of [
    [0.5, 1.59],
    [1.6, 2.15],
    [2.57, 2.82],
    [3.64, 3.45],
  ])
    leafyMound('bankleaf', [x - 0.12, y - 0.06, 3.35], [0.72, 0.16, 0.42], 3 + x, {
      step: 0.19,
      long: 0.16,
      reach: 0.27,
    })
  // Upright green behind the planter, before the sunshades.
  heap('privetSprig', -2.05, 0.2, 2.3, 0.3, {
    y: 5.34,
    tall: 1.5,
    size: 1.3,
    step: 0.13,
    dome: 0.4,
    lean: 0.8,
  })

  // Loose shrubs to the left of the walk, a dark thicket 2 m high under the great tree.
  const local = (x: number, z: number) => ({
    u: 0.6997 * (x + 158.83) - 0.7145 * (z + 171),
    v: 0.7145 * (x + 158.83) + 0.6997 * (z + 171),
  })
  for (const [x, z, w, h, broad] of [
    [-154.45, -149.1, 0.75, 1.4],
    // Slender, so that its twigs keep off the armchair before it.
    [-155.3, -147.9, 0.6, 1.65, 0.6],
    [-155.5, -149.8, 0.95, 1.85],
    [-156.7, -148.5, 1.0, 2.0],
    [-156.5, -150.6, 0.95, 2.05],
    [-156.4, -146.4, 0.9, 1.6],
    [-157.6, -146.7, 1.0, 2.1],
    [-157.9, -149.4, 1.0, 2.3],
    [-158.3, -144.9, 0.9, 1.8],
    [-159.2, -147.4, 1.0, 2.2],
    [-159.4, -150.4, 0.9, 1.9],
    [-153.75, -148.6, 0.45, 0.75],
  ]) {
    const { u, v } = local(x, z)
    bush(u, v, w, h, 0, false, broad)
  }
  // The clipped yew, a little fuller to one side of its line.
  shorn(
    5.6,
    0,
    11.4,
    [
      [1.02, 0.06],
      [1.26, 0.45],
      [1.16, 1.05],
      [0.9, 1.75],
      [0.55, 2.45],
      [0.2, 2.98],
      [0, 3.14],
    ],
    0.42,
  )
  // Bands of low plants on the lawn, in plate II-51: along its sides, and three patches.
  // Their flowers cannot be told, so they are green.
  const c = [0.4, 12.2] as const
  const low: Seedling[] = []
  const put = (u: number, v: number) =>
    low.push({
      x: u + 0.24 * (r() - 0.5),
      y: 0.07,
      z: v + 0.24 * (r() - 0.5),
      size: 0.8 + 0.3 * r(),
      height: 0.42 + 0.3 * r(),
      turn: 6.3 * r(),
      tilt: new Vector3(0.5 * (r() - 0.5), 1, 0.5 * (r() - 0.5)).normalize(),
    })
  bed.forEach((p, k) => {
    const q = bed[(k + 1) % 4]
    const [a, b] = [p, q].map(([u, v]) => [c[0] + 0.8 * (u - c[0]), c[1] + 0.8 * (v - c[1])])
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.13)
    for (let i = 0; i < n; i++) {
      const t = (i + r()) / n
      if (Math.abs(t - 0.5) > 0.12) put(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
    }
  })
  for (const [u, v] of [
    [0.1, 8.4],
    [6.0, 12.6],
    [-3.4, 15.2],
  ])
    for (let i = 0; i < 60; i++) {
      const [a, q] = [i * 2.4, 1.15 * Math.sqrt(i / 60)]
      put(u + q * Math.cos(a), v + 0.7 * q * Math.sin(a))
    }
  grow('darkSprig', low)
  // Two low ones by the clipped cone.
  for (const [u, v, w, h] of [
    [4.1, 13.3, 0.7, 0.95],
    [7.1, 13.2, 0.75, 1.1],
    [8.3, 14, 0.65, 0.9],
  ])
    bush(u, v, w, h, 0, true)
}
