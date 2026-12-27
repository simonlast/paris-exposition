import * as T from 'three'
import type { Planting } from '../../plants/foliage.ts'
import { bush, sward, turfed } from '../../plants/gardens.ts'
import { box, cream, drum, group, groundBox, quayBox, relief, stone, trim } from '../../kit/kit.ts'
import { eastApron, quaySteps, westApron } from '../../world/model.ts'

// The two flights from the bridge pylons to the lower quays, and the garden
// under the western one. Plan V of the official report (sheet 22) draws both.
// The straight-down photograph of 24 May 1925 has the walls on the same lines.
// Everything here is in the frame of the south bank: a runs along the wall,
// d inland from the river's edge.
const { head, landing, tail, near, far } = quaySteps
const floor = -6.05
const treads = 18

export function steps(side: number) {
  const middle = (near + far) / 2 + 0.2,
    width = far - near - 0.3
  const fall = (0 - floor) / (2 * treads)
  // Tread counts are inferred from the height and the drawn length.
  for (let i = 0; i < 2 * treads; i++) {
    const [from, to] = i < treads ? [head, landing[0]] : [landing[1], tail]
    const going = (to - from) / treads
    const a = from + ((i % treads) + 0.5) * going
    const top = -(i + 1) * fall
    // Each step runs under the one above, with a slight nosing.
    box(side * a, floor, middle, going + 0.03, top - floor, width, i % 3 === 1 ? 0xcdbf9f : 0xd4c5a4)
  }
  box(
    (side * (landing[0] + landing[1])) / 2,
    floor,
    middle,
    landing[1] - landing[0],
    -treads * fall - floor,
    width,
    0xcdbf9f,
  )
  // The river side is a solid wall that falls with the stairs.
  const rail = (a: number) => {
    const half = -treads * fall
    if (a < landing[0]) return 0.98 + (half * (a - head)) / (landing[0] - head)
    if (a < landing[1]) return 0.98 + half
    return 0.98 + half + (half * (a - landing[1])) / (tail - landing[1])
  }
  const line = [head, landing[0], landing[1], tail].map((a) => [a, rail(Math.min(a, tail))] as const)
  const outline = (low: (y: number) => number, rise: number) => () =>
    new T.ExtrudeGeometry(
      new T.Shape([
        ...line.map(([a, y]) => new T.Vector2(side * a, y + rise)),
        ...[...line].reverse().map(([a, y]) => new T.Vector2(side * a, low(y))),
      ]),
      { depth: 1, bevelEnabled: false },
    )
  relief(
    'quay-steps-wall' + side,
    outline(() => floor, 0),
    0,
    0,
    near,
    1,
    1,
    0.44,
    stone,
  )
  relief(
    'quay-steps-cap' + side,
    outline((y) => y, 0.15),
    0,
    0,
    near - 0.07,
    1,
    1,
    0.58,
    trim,
  )
  // A round-topped pier ends the wall at the foot.
  const foot = side * (tail + 0.46)
  box(foot, floor, near + 0.22, 0.92, 1.35, 0.92, stone)
  box(foot, floor + 1.35, near + 0.22, 1.08, 0.16, 1.08, trim)
  drum(foot, floor + 1.51, near + 0.22, 0.44, 0.3, cream, 16, 0.45)
}

// The upper landing behind the western pylon mirrors the eastern one.
export function westTerrace(depth: number, tone: number) {
  const { start, turn, lip, ledge } = eastApron
  groundBox(-(head + 19) / 2, -9, (depth + ledge) / 2, head - 19, 9, depth - ledge, tone)
  groundBox(-(start + 19) / 2, -9, (ledge + lip) / 2, start - 19, 9, ledge - lip, tone)
  group(-start, 0, lip, -45, () => {
    const length = (turn - start) * Math.SQRT2
    quayBox(-length / 2, -9, 2, length, 8.99, 4, 0xc9bda7)
  })
  quayBox(-23.1, -6.08, (9.1 + lip + 0.05) / 2, 5.6, 6.06, lip + 0.05 - 9.1, 0xc9bda7)
  // The gate of northQuay.ts stands before the diagonal and carries the balustrade.
}

type Outline = readonly (readonly [number, number])[]
// Plan V: turf along the foot of the stairs and a lawn before plot 55, with
// shrubs massed against the wall. The June photograph A45420S still has bare
// sand here. The finished garden is shown. Species are inferred.
const lawns: Outline[] = [
  [
    [-42.6, 16.4],
    [-34.2, 6.9],
    [-27.6, 6.7],
    [-27.4, 8.7],
    [-31.6, 9.2],
    [-35.4, 14.8],
  ],
  [
    [-41.4, 12.9],
    [-48.4, 12.9],
    [-51.8, 7.6],
    [-37.4, 7.2],
  ],
]
const masses: Outline[] = [
  [
    // None before the gate: A73764X shows it open.
    [-35.9, 14.5],
    [-41.4, 16.1],
    [-36.2, 16.6],
  ],
  [
    // Well clear of the way that turns down from the stairs.
    [-50.6, 20.7],
    [-52.4, 20.7],
    [-52.2, 14.2],
  ],
]
const ground = -5.91
export function quayGarden() {
  // Trodden sand over the paving, as in A45420S.
  groundBox(-46.25, floor - 0.1, 12.35, 37.5, ground - floor + 0.1, 17.9, 0xd2c19f)
  groundBox(-54.35, floor - 0.1, 1.65, 21.3, ground - floor + 0.1, 3.6, 0xd2c19f)
  lawns.forEach((line, i) => {
    sward('quay-lawn' + i, () =>
      new T.ShapeGeometry(new T.Shape(line.map(([a, d]) => new T.Vector2(a, -d))))
        .rotateX(-Math.PI / 2)
        .translate(0, ground + 0.03, 0),
    )
    turfed(line, () => ground + 0.03)
  })
  // Loose planting, tall at the wall and low at the lawn.
  masses.forEach((line, i) => {
    const inside = (a: number, d: number) => {
      let odd = false
      line.forEach(([x, z], j) => {
        const [X, Z] = line[(j + 1) % line.length]
        if (z > d !== Z > d && a < x + ((X - x) * (d - z)) / (Z - z)) odd = !odd
      })
      return odd
    }
    for (let j = 0; j < 620; j++) {
      const a = -54 + ((j * 0.7549) % 1) * 28,
        d = 8 + ((j * 0.5698) % 1) * 13
      if (!inside(a, d)) continue
      const tall = i ? 1.7 : 1 + 0.11 * (d - 8)
      bush(a, d, 0.7 + 0.35 * ((j * 0.31) % 1), tall * (0.75 + 0.5 * ((j * 0.47) % 1)), ground)
    }
  })
  for (const [a, d] of [
    [-41.8, 12.2],
    [-47.8, 12.2],
    [-50.4, 8.2],
    [-38.4, 7.8],
  ])
    bush(a, d, 0.8, 1.15, ground)
}

// The lower quay west of the bridge: the level of its rising strip at each run
// along the bank, and the profile inland from the river's edge.
const strip = [
  [westApron.start - 0.01, -4.16],
  [-140.01, -4.16],
  [-130, -4.16],
  [-115, -4.73],
  [-105, -5.18],
  [-100, -5.4],
  [-85, -5.91],
  [westApron.end + 0.01, -5.88],
] as const
export const gradeRuns = strip.map(([a]) => a)
export function gradeRow(a: number): [d: number, y: number][] {
  const { start, end, back } = westApron
  const dip = T.MathUtils.lerp(-6.21, -6.32, Math.max(0, (a + 140) / (end + 140)))
  const level = strip.find(([run]) => run === a)![1]
  return [
    [0, -5.88],
    [0.5, -6.04],
    [5, dip + 0.02],
    [6, dip],
    [7, dip + 0.02],
    [12, -6.04],
    [13, -6.02],
    [16, level],
    [back + 0.01, level],
  ]
}
// The height of that surface, on the same triangles as its mesh.
function graded(a: number, d: number) {
  const i = Math.max(
    1,
    gradeRuns.findIndex((run) => run >= a),
  )
  const [near, far] = [gradeRow(gradeRuns[i - 1]), gradeRow(gradeRuns[i])]
  const k = Math.max(
    1,
    near.findIndex(([run]) => run >= d),
  )
  const u = (a - gradeRuns[i - 1]) / (gradeRuns[i] - gradeRuns[i - 1]),
    v = (d - near[k - 1][0]) / (near[k][0] - near[k - 1][0])
  const corner = v > u ? near[k][1] : far[k - 1][1]
  return v > u
    ? near[k - 1][1] + v * (corner - near[k - 1][1]) + u * (far[k][1] - corner)
    : near[k - 1][1] + u * (corner - near[k - 1][1]) + v * (far[k][1] - corner)
}

// A45420S has tall loose trees on the lower quay itself, before the dark wall,
// and more along the street above. The straight-down photograph gives the
// canopy: x -137 to -98 over the quay, then one row by the wall to -76. The
// row by the river stops short of the carousel, which A45420S sees whole, and
// at x -102: beyond that the ground lies bare from the air, and A73764X has
// nothing before the white house of plot 54.
export const quayGrove: Planting[] = [
  { d: 8.4, from: -119, to: -104, step: 7 },
  { d: 14.2, from: -134, to: -96, step: 6.6 },
  { d: 17.6, from: -93, to: -76, step: 6.2 },
  { d: 24.3, from: -136, to: -76, step: 8 },
].flatMap(({ d, from, to, step }, row) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => {
    const r = (i * 0.618 + row * 0.37) % 1,
      q = (i * 0.414 + row * 0.23) % 1
    const a = from + i * step + 1.6 * (r - 0.5),
      inland = d + 1.4 * (q - 0.5)
    const lift = d < westApron.back ? graded(a, inland) : 0
    const x = a / Math.sqrt(1.01) + (0.1 * inland) / Math.sqrt(1.01)
    return {
      x,
      z: 56 + inland * Math.sqrt(1.01) - 0.1 * x,
      // Every crown on the quay has its own height, the tallest 25 m. The one
      // nearest the bridge is young: A73764X sees no branch of it past the house.
      height: a > -84 && lift ? 11.5 : lift ? 16.5 + 9 * q * q : 11 + 3 * q,
      angle: i * 2.4 + row * 1.1,
      width: a > -84 && lift ? 0.6 : 0.78 + 0.2 * r,
      lift,
      elm: lift < 0,
      // The two at the ends of their rows keep clear of that house.
      ...(row === 0 && i === 2 && { height: 17, width: 0.6, angle: 0.79 }),
      ...(row === 2 && i === 2 && { height: 15, width: 0.65, angle: 3.93 }),
    }
  }),
)

// The high clump by the Pont des Invalides, 20 m across in the straight-down
// photograph. A45420S has its round crown behind the carousel, 22 m above the street.
export const pontGrove: Planting[] = [
  { x: -214, z: 91.5, height: 22, width: 0.95, angle: 0.6, elm: true },
  { x: -220, z: 98, height: 19.5, width: 0.9, angle: 2.7, elm: true },
  { x: -208.5, z: 97.5, height: 20.5, width: 0.9, angle: 4.4, elm: true },
  { x: -214.5, z: 105, height: 19, width: 0.85, angle: 5.5, elm: true },
]
