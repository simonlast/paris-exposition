// Pavilion of Christofle and Baccarat by Georges Chevalier, with carvings by
// Chassaing, after postcard NGV 80193: a low white hall between corner piers
// with fluted bodies, clipped box along every parapet, metal globes and a white
// dome. Local x runs north along the front and z toward the avenue. The north
// end repeats the south one and the back repeats the plain walls: no plate
// shows either.
import * as T from 'three'
import type { Place } from '../../world/model.ts'
import { both, group, relief, sized } from '../../kit/kit.ts'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { paleBed } from '../../plants/flowerBeds.ts'
import { bush, cone, globe, grassPlot, hedge, sapling } from '../../plants/gardens.ts'
import { moulding, type Section } from '../../ground/masonry.ts'
import { beaconForm, trellisRun } from '../lambert/lambertStand.ts'
import { chair } from '../../kit/furniture/index.ts'
import { dice, fuse, painted, slab, turned, vase, type V3 } from '../../kit/southKit.ts'
import { christofleRelief } from './christofleRelief.ts'
import { form, front, moves } from './christofleSites.ts'
import { cloud, marble, mix, shade } from './plumet.ts'

const { wall, pier, wing, back, dome, panel, porch, walk } = form
const white = 0xf0ede7,
  metal = 0xb9ae97,
  pavement = 0xc9c3b6

// Lime stucco: faint clouds of the float, and grey runs under the copings.
const stucco = (x: number, y: number, z: number) => {
  const along = x + z
  const run = Math.max(0, cloud(along * 2.1, y * 0.18) - 0.52) * Math.max(0, (y - 2.5) / 3.6)
  const foot = Math.max(0, 0.7 - y) * 0.13 * (0.6 + cloud(along * 3, y * 4))
  return shade(white, 0.985 + 0.022 * (cloud(along * 0.7, y * 0.6) - 0.5) - 0.17 * run - foot)
}
// Walls are cut into squares of half a metre, so the paint can vary over them.
function plain(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
  const n = (d: number) => Math.max(1, Math.round(Math.abs(d) / 0.45))
  const g = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, n(x1 - x0), n(y1 - y0), n(z1 - z0))
  return painted(g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), stucco)
}
// Thin zinc over a wall head, seen as a dark line.
const coping = (x0: number, x1: number, y: number, z0: number, z1: number) =>
  slab((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0 + 0.05, 0.03, z1 - z0 + 0.05, 0x8b8272)

// One pier about its own centre. Three shallow flutes on each side run up
// under the head, and a small stone peg hangs in each.
function pierForm() {
  const w = pier.outer - pier.inner,
    d = pier.near - pier.far
  const parts = [
    plain(-w / 2, w / 2, pier.head, pier.top, -d / 2, d / 2),
    coping(-w / 2, w / 2, pier.top, -d / 2, d / 2),
  ]
  for (const [side, long, deep] of [
    [0, w, d],
    [1, d, w],
    [2, w, d],
    [3, d, w],
  ] as const) {
    const flutes = 3,
      steps = 9,
      set = 0.035
    const line: [number, number][] = []
    for (let i = 0; i < flutes; i++)
      for (let k = i ? 1 : 0; k <= steps; k++) {
        const t = k / steps
        line.push([(i + t) / flutes - 0.5, set + 0.085 * Math.pow(4 * t * (1 - t), 0.7)])
      }
    for (let i = 1; i < line.length; i++) {
      const [a, da] = line[i - 1],
        [b, db] = line[i]
      const at = (v: number, sunk: number, y: number): V3 => [v * (long - 2 * set), y, deep / 2 - sunk]
      const rows = 10
      for (let j = 0; j < rows; j++) {
        const y0 = (pier.head * j) / rows,
          y1 = (pier.head * (j + 1)) / rows
        const g = new T.BufferGeometry()
        g.setAttribute(
          'position',
          new T.Float32BufferAttribute(
            [...at(a, da, y0), ...at(b, db, y0), ...at(b, db, y1), ...at(a, da, y1)],
            3,
          ),
        )
        g.setIndex([0, 1, 2, 0, 2, 3])
        g.computeVertexNormals()
        parts.push(painted(g, stucco).rotateY((side * Math.PI) / 2))
      }
    }
    for (let i = 0; i < flutes; i++) {
      const x = ((i + 0.5) / flutes - 0.5) * long
      const peg = new T.CylinderGeometry(0.1, 0.075, 0.1, 4, 1).rotateY(Math.PI / 4)
      parts.push(
        painted(peg.toNonIndexed().translate(x, pier.head - 0.05, deep / 2 - 0.075), white).rotateY(
          (side * Math.PI) / 2,
        ),
      )
    }
  }
  return fuse(...parts)
}

function hall() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const { half, sunk, top } = panel
  // Front wall round the sunk panel, then the panel round the porch.
  for (const s of both) {
    const [a, b] = [s * half, s * 5].sort((p, q) => p - q)
    add(plain(a, b, 0, wall, -1.2, 0))
    const [c, d] = [s * porch.half, s * half].sort((p, q) => p - q)
    add(plain(c, d, walk, top, -1.2, -sunk))
    // Window in the return of the porch: a dark pane in a thin frame.
    const face = s * (porch.half - 0.004)
    add(slab(face, 0.97, -0.6, 0.02, 2.1, 0.58, 0x4d4334))
    // Doors in the back wall, up one step.
    const x = s * 2.41
    add(slab(x, 0.6, -porch.deep + 0.03, 1.24, 2.52, 0.08, 0x5b4a35))
    add(slab(x, porch.floor, -porch.deep + 0.2, 1.75, 0.09, 0.42, 0xd5d2cc))
    add(slab(x, porch.floor + 0.09, -porch.deep + 0.12, 1.5, 0.09, 0.26, 0xd5d2cc))
    // Broad push plates of pale wood on the leading edge.
    add(slab(s * 1.86, 1.36, -porch.deep + 0.13, 0.14, 0.7, 0.05, 0x7d6a4c))
  }
  add(plain(-porch.half, porch.half, porch.top, top, -1.2, -sunk))
  add(plain(-half, half, top, wall, -1.2, 0))
  // The back of the porch steps forward toward the middle.
  add(plain(-porch.half, porch.half, 0, porch.top + 0.1, -1.3, -porch.deep))
  ;[1.5, 1.1, 0.43].forEach((x, i) =>
    add(plain(-x, x, porch.floor, porch.top + 0.05, -porch.deep - 0.1, -porch.deep + 0.045 * (i + 1))),
  )
  // Body, ends and roof.
  add(plain(-5, 5, 0, wall, back, -1.2))
  for (const s of both) {
    const [a, b] = [s * 4.9, s * wing.end].sort((p, q) => p - q)
    add(plain(a, b, 0, wall, wing.far, wing.near), coping(a, b, wall, wing.far, wing.near))
    // Shelf over the carvings.
    const x = s * (wing.end + 0.17)
    add(
      slab(x, 4.47, -5.25, 0.36, 0.25, 5.62, white),
      slab(x - s * 0.05, 4.4, -5.25, 0.25, 0.08, 5.4, white),
    )
  }
  add(coping(-5, 5, wall, back, 0))
  // Shelf over the porch, with a smaller step beneath.
  add(slab(0, 4.2, 0.2, 7.86, 0.27, 0.42, white), slab(0, 4.12, 0.13, 7.6, 0.09, 0.28, white))
  // Platform and two steps between square blocks.
  add(slab(0, walk, -0.1, 7.24, porch.floor - walk, 1.76, pavement))
  add(slab(0, walk, 0.6, 7.24, 0.155, 1.26, pavement))
  for (const s of both) add(slab(s * 4, 0.05, 0.7, 0.62, 0.65, 1.42, 0xdcd9d3))
  // White trough across the middle of the porch.
  add(slab(-0.12, porch.floor, -0.46, 2.66, 0.34, 0.4, 0xe3e0db))
  add(slab(1.98, porch.floor, -0.42, 1.5, 0.025, 0.62, 0x4a3a2c))
  return fuse(...parts)
}

function doorGlass() {
  const parts: T.BufferGeometry[] = []
  const deepTone = (x: number, y: number) =>
    mix(0x14130f, 0x3a3226, 0.28 * y - 0.25 + 0.2 * cloud(x * 5, y))
  for (const s of both) {
    parts.push(slab(s * 2.41, 0.66, -porch.deep + 0.08, 1.06, 2.38, 0.02, deepTone))
    parts.push(slab(s * (porch.half - 0.022), 1.01, -0.6, 0.02, 2.02, 0.5, deepTone))
  }
  const g = fuse(...parts)
  g.name = 'glazed christofle'
  return g
}

// Block of veined grey marble with a flared bronze bowl.
function pedestal() {
  const g = new T.CylinderGeometry(0.335 * Math.SQRT2, 0.345 * Math.SQRT2, 0.95, 4, 12).toNonIndexed()
  g.rotateY(Math.PI / 4).translate(0, 0.475, 0)
  g.computeVertexNormals()
  const vein = (x: number, y: number, z: number) =>
    mix(marble('grey', (x + z) * 1.9, y * 1.9), 0x9a8c74, 0.42)
  return fuse(
    painted(g, vein),
    slab(0, 0, 0, 0.74, 0.05, 0.74, vein),
    turned(
      [
        [0.1, 0.95],
        [0.13, 0.98],
        [0.3, 1.2],
        [0.36, 1.24],
        [0.36, 1.26],
        [0.3, 1.22],
      ],
      24,
      0x5b5344,
    ),
  )
}
// Dark pot with a broad lip, on the blocks beside the steps.
const pot = () =>
  turned(
    [
      [0.16, 0],
      [0.18, 0.02],
      [0.18, 0.05],
      [0.28, 0.46],
      [0.33, 0.47],
      [0.34, 0.49],
      [0.34, 0.53],
      [0.3, 0.53],
      [0.27, 0.46],
      [0, 0.45],
    ],
    20,
    (x, y, z) =>
      y > 0.44 && Math.hypot(x, z) < 0.28
        ? 0x3a2f22
        : mix(0x4a4238, 0x6a5e4d, cloud(x * 6 + z * 6, y * 5)),
  )

// Spun metal, tarnished a little unevenly, on a white collar.
function orb() {
  const g = new T.SphereGeometry(1, 40, 24)
  return fuse(
    painted(g.translate(0, 1.28, 0), (x, y, z) =>
      mix(metal, 0x837763, 0.7 * cloud(Math.atan2(x, z) * 5, y * 0.8) + 0.15 * (1 - y / 2)),
    ),
    turned(
      [
        [0.62, 0],
        [0.6, 0.16],
        [0.48, 0.2],
        [0.46, 0.36],
      ],
      24,
      0xe2dfd9,
    ),
  )
}
function domeForm() {
  const { radius: r, top } = dome
  // The shell spreads toward its foot, where it meets the drum in a wide lip.
  const line: [number, number][] = []
  for (let i = 0; i <= 26; i++) {
    const a = ((i / 26) * Math.PI) / 2
    line.push([
      Math.max(0.001, (r - 0.12) * (Math.cos(a) ** 1.25 * 0.62 + Math.cos(a) * 0.38)),
      7.3 + (top - 7.3) * Math.sin(a) ** 1.2,
    ])
  }
  return fuse(
    turned(
      [
        [r, wall - 0.2],
        [r, 7.02],
        [r + 0.1, 7.05],
        [r + 0.1, 7.15],
        [r - 0.1, 7.3],
      ],
      72,
      stucco,
    ),
    vase(line, 72, (x, y, z) => stucco(x, y - 1.5, z)),
  )
}

// The lamp at the corner of the lawn, whole in the postcard.
function lamp() {
  const wood = (x: number, y: number, z: number) =>
    mix(0xa79f8d, 0x857b69, cloud((Math.atan2(x, z) + 4) * 7, y * 0.35))
  return fuse(
    slab(0, -0.15, 0, 0.5, 0.51, 0.5, 0x4c4236),
    turned(
      [
        [0.24, 0.36],
        [0.2, 0.42],
        [0.17, 0.44],
        [0.17, 0.6],
        [0.13, 0.62],
      ],
      20,
      0x453b30,
    ),
    turned(
      [
        [0.088, 0.6],
        [0.082, 1.5],
        [0.072, 3],
        [0.06, 4.24],
        [0.066, 4.25],
        [0.064, 4.4],
        [0.055, 4.4],
      ],
      20,
      wood,
    ),
    turned(
      [
        [0.055, 4.4],
        [0.075, 4.56],
        [0.115, 4.6],
        [0.115, 4.64],
        [0.09, 4.68],
      ],
      20,
      0x5a4f42,
    ),
    turned(
      [
        [0.215, 4.95],
        [0.222, 4.97],
        [0.2, 5],
        [0.17, 5.07],
        [0.1, 5.13],
        [0.03, 5.145],
        [0.035, 5.17],
        [0, 5.19],
      ],
      24,
      0x6f6555,
    ),
  )
}
const lantern = () => {
  return vase(
    [
      [0.09, 4.66],
      [0.14, 4.74],
      [0.185, 4.84],
      [0.205, 4.92],
      [0.205, 4.96],
    ],
    24,
    (_x, y) => mix(0xd3cfc6, 0xf3f0ea, (y - 4.66) * 3.5),
  )
}

// Kerb round the lawn: a rounded lip over a hollow and a plinth. The beds
// before the front have a plain square one.
const soft: Section = [
  [-0.24, 0.2],
  [-0.24, 0.35],
  [-0.2, 0.37],
  [-0.08, 0.37],
  [-0.045, 0.35],
  [-0.04, 0.31],
  [-0.02, 0.27],
  [0.03, 0.24],
  [0.07, 0.235],
  [0.075, 0.03],
]
const plainKerb: Section = [
  [-0.26, 0.15],
  [-0.26, 0.3],
  [-0.255, 0.31],
  [-0.01, 0.31],
  [0, 0.3],
  [0, -0.02],
]
type Point = [number, number]
// World metres, clockwise from above with the grass on the right.
const lawnLine: Point[] = [
  [-13.4, 129.05],
  [-14.6, 127.7],
  [-23.6, 127.7],
  [-24.3, 125.2],
  [-30.2, 125.9],
  [-38.7, 133.4],
  [-38.7, 141.7],
  [-32.7, 150.75],
  [-13.24, 150.6],
  [-11.5, 148.3],
  [-11.5, 147.5],
]
const beds: Point[][] = [
  [
    [-11.41, 147.45],
    [-11.41, 142.69],
    [-14.6, 142.69],
    [-14.6, 147.45],
    [-11.41, 147.45],
  ],
  [
    [-11.41, 133.49],
    [-11.41, 129.16],
    [-14.6, 129.16],
    [-14.6, 133.49],
    [-11.41, 133.49],
  ],
]
const area = (line: Point[]) =>
  line.reduce((s, [x, z], i) => {
    const [X, Z] = line[(i + 1) % line.length]
    return s + x * Z - X * z
  }, 0)

function planting() {
  const soil = 0.27
  // The lawn runs round both ends and the back.
  const outline: Point[] = [
    ...lawnLine,
    [-16.2, 147.5],
    [-16.2, 146.4],
    [-23.7, 146.4],
    [-23.7, 145.1],
    [-25.5, 145.1],
    [-25.5, 130.8],
    [-23.7, 130.8],
    [-23.7, 129.45],
    [-16.2, 129.45],
    [-16.2, 129.05],
  ]
  grassPlot('christofle-lawn', outline, () => soil)
  const r = dice(45)
  // The dark loose tree behind the shaft. Its place is a guess along the view.
  sapling(-36, 143.7, 9.2, 1.1, 0)
  const kerb = (key: string, line: Point[], section: Section) => {
    const run = area([...line, line[0]]) > 0 ? line : [...line].reverse()
    relief('flag-christofle-' + key, () => moulding(run, section, 1.6), 0, 0, 0, 1, 1, 1, 0xcfccc6)
  }
  kerb('lawn', lawnLine, soft)
  beds.forEach((line, i) => {
    kerb('bed' + i, line, plainKerb)
    const [z0, z1] = i ? [129.16, 133.49] : [142.69, 147.45]
    // Mown grass along the street, flowers up to the wall.
    grassPlot(
      'christofle-bed' + i,
      [
        [-11.66, z0 + 0.26],
        [-11.66, z1 - 0.26],
        [-14.5, z1 - 0.26],
        [-14.5, z0 + 0.26],
      ],
      () => soil,
    )
    group(0, soil - 0.03, 0, 0, () => {
      // Taller than in the avenue: the leaves reach the knee.
      const k = 1.5
      sized(k, () => paleBed([-14.25 / k, -12.75 / k], [(z0 + 0.35) / k, (z1 - 0.35) / k]))
      // The leaves close into one bank that rises to the wall, as in the postcard.
      const plants: Seedling[] = [],
        heads: Seedling[] = []
      for (let x = -14.35; x < -12.75; x += 0.23)
        for (let z = z0 + 0.4; z < z1 - 0.3; z += 0.27) {
          const size = 1.25 + 0.35 * r() + 0.3 * ((-12.75 - x) / 1.6)
          const plant = {
            x: x + 0.16 * (r() - 0.5),
            y: 0.04,
            z: z + 0.18 * (r() - 0.5),
            size,
            height: size * (0.95 + 0.4 * r()),
            turn: 6.3 * r(),
            tilt: new T.Vector3(0.5 * (r() - 0.35), 1, 0.4 * (r() - 0.5)).normalize(),
          }
          ;(r() < 0.2 ? heads : plants).push({ ...plant, colour: r() < 0.7 ? 0xf0ece7 : 0xeec9c4 })
        }
      grow('pallid', plants)
      grow('carpet', heads)
      for (const z of i ? [132.74, 129.85] : [143.5, 146.75]) cone(-12.15, z, 0.31, 1.24)
    })
  })
  // A round yew in the angle of the pier, low shrubs under the carvings.
  group(0, soil - 0.05, 0, 0, () => {
    globe(-15.55, 145.75, 0.8, 1.25, 0)
    globe(-15.55, 130.25, 0.8, 1.25, 0)
    for (let i = 0; i < 9; i++)
      bush(-17.1 - 0.86 * i + 0.3 * r(), 147 + 0.3 * r(), 0.42, 0.5 + 0.22 * r())
    for (let i = 0; i < 9; i++)
      bush(-17.1 - 0.86 * i + 0.3 * r(), 128.75 + 0.3 * r(), 0.42, 0.5 + 0.22 * r())
    for (let i = 0; i < 7; i++) bush(-24.6 + 0.8 * (r() - 0.5), 147.6 + 0.35 * i, 0.6, 0.8 + 0.5 * r())
  })
}

// Roof planting. The clipped rows stand just behind the copings.
function roofs() {
  const row = (x: number, z: number, w: number, d: number, y = wall) => hedge(x, z, w, d, 0.37, y - 0.02)
  row(0, -0.32, 9.8, 0.5)
  row(0, back + 0.32, 9.8, 0.5)
  for (const s of both) {
    row(s * (wing.end - 0.32), -5.25, 0.5, 7.1)
    row(s * 7.1, wing.near - 0.32, 1.9, 0.5)
    row(s * 7.1, wing.far + 0.32, 1.9, 0.5)
    const x = s * (pier.inner + pier.outer) * 0.5
    for (const z of [(pier.near + pier.far) / 2, back - (pier.near + pier.far) / 2]) {
      const w = pier.outer - pier.inner,
        d = pier.near - pier.far
      hedge(x, z, w - 0.45, d - 0.45, 0.34, pier.top - 0.02)
      for (const a of both)
        for (const b of both)
          relief(
            'christofle-orb',
            orb,
            x + a * (w / 2 - 0.18),
            pier.top + 0.02,
            z + b * (d / 2 - 0.18),
            0.235,
            0.235,
            0.235,
            0xffffff,
          )
    }
  }
  // Looser growth along the two shelves: young shoots, not yet clipped.
  const r = dice(1925)
  const fringe = (n: number, at: (t: number) => V3) => {
    const plants: Seedling[] = Array.from({ length: n }, (_, i) => {
      const [x, y, z] = at((i + 0.5 * r()) / n)
      const size = 0.62 + 0.2 * r()
      return {
        x,
        y,
        z: z + 0.05 * (r() - 0.5),
        size,
        height: size * (0.85 + 0.3 * r()),
        turn: 6.3 * r(),
        shade: 0.2 * r(),
      }
    })
    grow('edging', plants)
  }
  fringe(48, (t) => [(t - 0.5) * 7.7, 4.45, 0.2])
  for (const s of both) fringe(35, (t) => [s * (wing.end + 0.17), 4.7, -5.25 + (t - 0.5) * 5.5])
}

export function christofle(_p: Place) {
  const place = moves['45']
  const whole = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, bearing = 0) =>
    relief('christofle-' + key, make, x, y, z, 1, 1, 1, 0xffffff, bearing)
  group(-place.x!, 0, -place.z!, 0, () => {
    group(front.x, 0, front.z, 270, () => {
      whole('hall', hall)
      whole('glass', doorGlass)
      for (const s of both)
        for (const [z, turn] of [
          [(pier.near + pier.far) / 2, 0],
          [back - (pier.near + pier.far) / 2, 180],
        ])
          whole('pier', pierForm, (s * (pier.inner + pier.outer)) / 2, 0, z, turn)
      whole('dome', domeForm, 0, 0, dome.z)
      relief('christofle-orb', orb, 0, dome.top - 0.03, dome.z, 0.37, 0.37, 0.37, 0xffffff)
      // South end in the postcard. The north one is taken to match.
      for (const s of both) whole('relief', christofleRelief, s * (wing.end + 0.002), 0, -5.22, s * -90)
      roofs()
      // The porch.
      relief('christofle-pedestal', pedestal, -0.32, porch.floor, 0.05, 0.68, 1, 0.68, 0xffffff)
      const r = dice(7)
      grow(
        'laurel',
        Array.from({ length: 22 }, (_, i) => {
          const a = i * 2.4,
            lean = 0.25 + 1.1 * ((i + 0.5) / 22)
          return {
            x: -0.32 + 0.1 * Math.cos(a),
            y: porch.floor + 1.12,
            z: 0.05 + 0.1 * Math.sin(a),
            size: 0.3 + 0.08 * r(),
            height: 0.33 - 0.07 * lean + 0.06 * r(),
            turn: 6.3 * r(),
            tilt: new T.Vector3(lean * Math.cos(a), 1, lean * Math.sin(a)).normalize(),
          }
        }),
      )
      hedge(-0.12, -0.46, 2.56, 0.4, 0.42, porch.floor + 0.26)
      for (const s of both) {
        relief('christofle-pot', pot, s * 4, 0.7, 0.98, 0.7, 0.9, 0.7, 0xffffff)
        relief(
          'christofle-stem',
          () =>
            turned(
              [
                [0.03, 0],
                [0.022, 1],
              ],
              8,
              0x5c4c38,
            ),
          s * 4,
          1.1,
          0.98,
          1,
          0.3,
          1,
          0xffffff,
        )
        globe(s * 4, 0.98, 0.86, 0.52, 1.36)
      }
    })
    planting()
    // The end of Lambert's garden seen past the lawn: a mirror of the one
    // behind the glove pavilion across the avenue.
    relief('lambert-shaft-8', () => beaconForm(8, false), -22.92, 0.1, 147.4, 0.88, 1, 0.88, 0xffffff)
    trellisRun([-30.4, 148.05], [-23.6, 148.05], [0.62, 1.58, 2.54, 3.5, 4.46, 5.42, 6.38], 0.24)
    for (const [key, make] of [
      ['lamp', lamp],
      ['lantern', lantern],
    ] as const)
      relief('christofle-' + key, make, -11.85, walk, 151.78, 0.82, 0.985, 0.82, 0xffffff)
    // Folding chairs along the walk.
    for (const [x, z, facing] of [
      [-12.0, 150.6, 140],
      [-11.72, 149.8, 148],
      [-14.9, 151.45, 170],
      [-15.75, 151.6, 192],
      [-16.5, 151.4, 176],
    ] as const)
      chair('slat', x, z, facing, walk)
  })
  return true
}
