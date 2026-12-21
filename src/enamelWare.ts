import type { BufferGeometry } from 'three'
import { Mold } from './geometry/mold.ts'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { turned } from './turned.ts'

// The narrow vertical repeats in the background of XI, pl. XVII have a
// broken top line. A continuous gathered lining is one interpretation.
const curtain = (() => {
  const g = new Mold()
  // Continue the gathered field along both reveals. In the oblique
  // plate the dark left-hand folds rise behind the first shelf. The
  // turn and the hidden ceiling fixing are inferred. One connected sheet
  // runs from the left jamb via the back wall to the right jamb.
  const side = 36,
    rear = 84
  for (let i = 0; i <= 2 * side + rear; i++) {
    const u = (i - side) / rear,
      outside = u < 0 || u > 1,
      t = i * 0.156 + Math.sin(i * 0.17) * 0.178 + Math.cos(i * 0.068) * 0.29
    for (const v of [0, 0.54, 1]) {
      const a = Math.cos(2 * Math.PI * (t + 0.081 * v * Math.sin(i * 0.15))),
        x = -0.547 + 2.253 * Math.max(0, Math.min(1, u)),
        z = -1.302 + (1.184 * Math.max(-u, u - 1, 0) * rear) / side
      g.p.push(
        i === 0
          ? -0.579
          : i === 2 * side + rear
            ? 1.749
            : x + (outside ? (u < 0 ? 0.016 : 0.026) * a : 0),
        0.58 + v * 3.08,
        z + (outside ? 0 : 0.055 * (a - 0.12 * a * a) + Math.sin(23 * u) * 0.025),
      )
    }
    if (i)
      for (let j = 0; j < 2; j++) {
        const k = i * 3 + j
        g.indices.push(k - 3, k, k + 1, k - 3, k + 1, k - 2)
      }
  }
  const shape = g.geometry()
  shape.name = 'Enamel · pleats'
  return shape
})()
const vase = turned(
  'Enamel · jar',
  [
    [0, 0],
    [0.52, 0],
    [0.71, 0.1],
    [0.99, 0.51],
    [1, 0.6],
    [0.96, 0.69],
    [0.56, 0.94],
    [0.62, 0.96],
    [0.62, 1],
    [0.49, 1],
    [0.48, 0.92],
    [0, 0.8],
  ],
  16,
)
const capped = turned(
  'Enamel · canister',
  [
    [0, 0],
    [0.79, 0],
    [0.87, 0.06],
    [0.88, 0.68],
    [1, 0.71],
    [1, 0.78],
    [0.91, 0.81],
    [0.7, 0.9],
    [0.19, 0.94],
    [0.2, 1],
    [0, 1],
  ],
  12,
)
const dish = turned(
  'Enamel · dish',
  [
    [0, 0],
    [0.75, 0],
    [0.8, 0.13],
    [1, 0.89],
    [1, 1],
    [0.95, 1],
    [0.91, 0.8],
    [0.75, 0.23],
    [0, 0.18],
  ],
  16,
)
const tazza = turned(
  'Enamel · footed bowl',
  [
    [0, 0],
    [0.46, 0],
    [0.47, 0.05],
    [0.14, 0.26],
    [0.08, 0.42],
    [0.53, 0.48],
    [0.91, 0.69],
    [1, 1],
    [0.94, 1],
    [0.85, 0.77],
    [0.42, 0.55],
    [0, 0.55],
  ],
  16,
)
const urn = turned(
  'Enamel · urn',
  [
    [0, 0],
    [0.58, 0],
    [0.88, 0.24],
    [0.99, 0.48],
    [0.99, 0.53],
    [0.69, 0.76],
    [0.65, 0.9],
    [0.91, 0.97],
    [0.91, 1],
    [0.82, 1],
    [0.57, 0.91],
    [0, 0.86],
  ],
  16,
)
const belt = turned(
  'Enamel · dark rim',
  [
    [0.88, 0],
    [1, 0],
    [1, 1],
    [0.88, 1],
    [0.88, 0],
  ],
  16,
)
// A few contrasting intervals following the curvature of the underlying
// enamel. The exact decoration of the pots cannot be read in the print.
function stripes(name: string, rings: number[][], count: number) {
  const g = new Mold()
  for (let i = 0; i < count; i++) {
    for (const [r, y] of rings) {
      const j = g.p.length / 3
      for (let n = 0; n <= 4; n++) {
        const a = ((i + (n - 2) * 0.124) * Math.PI * 2) / count
        g.p.push(r * Math.sin(a), y, r * Math.cos(a))
        if (n && y > rings[0][1]) {
          const k = j + n
          g.indices.push(k - 6, k - 5, k - 1, k - 5, k, k - 1)
        }
      }
    }
  }
  return Object.assign(g.geometry(), { name })
}
const panels = stripes(
  'Enamel · petals',
  [
    [0.682, 0.075],
    [1.013, 0.51],
    [1.018, 0.6],
    [0.981, 0.69],
    [0.695, 0.87],
  ],
  4,
)
const dice = stripes(
  'Enamel · squares',
  [
    [0.91, 0.25],
    [0.918, 0.57],
  ],
  8,
)
const checks = stripes(
  'Enamel · checks',
  [
    [0.837, 0.18],
    [0.996, 0.78],
  ],
  14,
)

export function enamelWare(put: Put, m: Finishes, cube: BufferGeometry) {
  const pale = 0xe7dcc4,
    dark = 0x283734,
    rust = 0x763930,
    ink = 0x292328,
    steel = 0x706957
  put(curtain, m.stone, 0xbcb09f, 0, 0, 0, 1, 1, 1)
  function bar(x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
    put(cube, m.bronze, c, x, y, z, w, h, d)
  }
  // At an assumed 54 cm setback the two upper shelf centres
  // project to x623 and x885 in the 1272 × 937 print.
  const foot = 0.59,
    long = 0.91,
    middle = 1.177,
    top = 1.43
  const pot = (
    shape: BufferGeometry,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: number,
  ) => {
    put(shape, m.ceramic, c, x, y, z, r, h, r)
  }
  function jar(x: number, y: number, z: number, r: number, h: number, c: number, trim?: number) {
    pot(vase, x, y, z, r, h, c)
    if (trim) pot(panels, x, y, z, r, h, trim)
  }
  function box(x: number, y: number, z: number, r: number, h: number, c: number, trim: number) {
    pot(capped, x, y, z, r, h, c)
    pot(belt, x, y + 0.69 * h, z, 1.02 * r, h * 0.09, trim)
    pot(dice, x, y, z, r, h, trim)
  }
  bar(0.525, long - 0.012, -0.548, 2.09, 0.024, 0.353, 0xa0937b)
  for (const x of [-0.225, 1.283]) {
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        bar(x + 0.149 * a, (foot + top) / 2, -0.543 + 0.145 * b, 0.011, top - foot, 0.013, steel)
    for (const y of [middle, top]) bar(x, y - 0.01, -0.548, 0.461, 0.02, 0.348, 0xbaad95)
    box(x, middle, -0.529, 0.081, 0.104, pale, ink)
  }
  pot(urn, -0.225, top, -0.543, 0.104, 0.233, dark)
  pot(belt, -0.225, top + 0.101, -0.543, 0.106, 0.043, pale)
  jar(1.283, top, -0.543, 0.106, 0.211, ink)
  pot(dish, -0.225, long, -0.527, 0.089, 0.089, dark)
  jar(0.125, long, -0.552, 0.101, 0.203, ink, rust)
  pot(dish, 0.523, long, -0.528, 0.066, 0.071, pale)
  jar(0.946, long, -0.549, 0.095, 0.197, ink, pale)
  box(1.316, long, -0.527, 0.074, 0.117, pale, rust)
  // Foreground group and smaller lidded canisters under the long shelf.
  const lids = [0.204, 0.221, 0.238, 0.196, 0.235, 0.248, 0.246]
  for (const [i, h] of lids.entries())
    box(-0.208 + i * 0.224, foot, -0.969, 0.066 + 0.005 * (i % 3), h, i % 3 ? 0xd1bc9e : pale, steel)
  jar(-0.29, foot, -0.273, 0.107, 0.226, pale, dark)
  pot(dish, 0.122, foot, -0.305, 0.122, 0.079, ink)
  pot(tazza, 0.625, foot, -0.32, 0.113, 0.154, dark)
  pot(dish, 1.075, foot, -0.307, 0.112, 0.067, rust)
  pot(checks, 1.075, foot, -0.307, 0.112, 0.067, pale)
  jar(1.542, foot, -0.352, 0.096, 0.201, 0x7a6145)
}
