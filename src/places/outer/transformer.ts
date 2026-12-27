import { Form, relief, type XYZ } from '../cours/form.ts'
import { setLine } from '../../kit/signs/block.ts'
import { tower } from '../albert/quay.ts'
import { rect, rim, wall, type P } from './alsace.ts'
import { weathered } from './masonry.ts'
import { shrub } from './shrub.ts'

// Model of a regional transformer station by Pierre Patout for the Compagnie générale
// d'électricité, plate CNAM-II-42. x runs east and z south from its north-west corner,
// y from the pavement of the Cours Albert Ier. The tower goes on down to the lower quay.
const render = 0xcfc8b7
const shade = 0x5d5a53
const cement = 0xb9b2a3
const iron = 0x2c2f2f
const { w, d, cheek, front, landing, post, steps } = tower
const roof = { y: 9.88, thick: 0.14, out: 0.83 }
const foot = -5.8
const fin = { from: 6.5, out: 0.82, thick: 0.075 }
const loft = 8.36

export function transformer() {
  const f = new Form(136)
  walls(f)
  crown(f)
  porch(f)
  gasLamp(f, tower.lamp[0], tower.lamp[1])
  // The young tree beside it is leafy down to the parapet in the plate.
  shrub(f, {
    x: -0.98,
    z: -0.45,
    y: -0.05,
    rx: 0.52,
    rz: 0.46,
    h: 1.75,
    square: 2,
    crown: 0.55,
    foot: 0.7,
    leaf: 0.075,
    density: 520,
  })
  return f
}
// One wall seen from outside: x to the right, z out of the wall.
function side(f: Form, k: number, fn: (half: number) => void) {
  const long = k % 2 === 0
  f.at(w / 2, 0, d / 2, k * 90, () => f.at(0, 0, (long ? d : w) / 2, 0, () => fn((long ? w : d) / 2)))
}
const thick = 0.26
// Three tall lights under the roof, as wide as the space between two fins.
const lights: [number, number, number, number] = [-1.09, 8.42, 1.03, roof.y]
const slot: [number, number, number, number] = [-0.6, 1.67, 0.65, 7.31]
const door: [number, number, number, number] = [-0.82, 1.1, 0.92, 3.55]
function walls(f: Form) {
  // South, west, north and east. The plate shows the north and west sides. The other two repeat them.
  for (let k = 0; k < 4; k++)
    side(f, k, (half) => {
      // The two walls with a slot lap over the ends of the others by a millimetre.
      const slotted = k % 2 === 1,
        proud = slotted ? 0.0015 : 0
      const holes: P[][] = [rect(lights[0], lights[1], lights[2], lights[3] - 0.02)]
      if (slotted) holes.push(rect(...slot))
      if (k === 2) holes.push(rect(...door))
      f.use('plaster', render)
      wall(
        f,
        rect(-half + (slotted ? 0.001 : 0), foot, half - (slotted ? 0.001 : 0), roof.y),
        proud - 0.004,
        thick,
        holes,
      )
      weathered(
        f,
        [-half, foot, half, roof.y],
        proud,
        render,
        slotted ? [lights, slot] : k === 2 ? [lights, door] : [lights],
        stains(k, half),
      )
      glazing(f)
      if (slotted) grille(f)
      if (k === 2) {
        doors(f)
        name(f)
      }
      // Hanging fins that shade the lights.
      for (const x of [half * -1 + 0.89, half - 0.9]) blade(f, x)
    })
  // The room under the roof is empty, and light comes through it from the far side.
  f.use('plaster', 0xa9a294)
  f.box(w / 2, loft - 0.12, d / 2, w - 2 * thick, 0.12, d - 2 * thick)
  // Darkness behind the bricks.
  f.use('plaster', 0x1b1916)
  f.box(w / 2, foot + 0.1, d / 2, w - 1.4, 12.3, 2.6)
}
// The marks of the plate: patches in the render, dark runs below the fins and sills, and
// damp that climbs from the landing and the ground.
function stains(k: number, half: number) {
  const s = k * 5.3
  return (x: number, y: number) => {
    const patch =
      Math.sin(1.9 * x + 1.3 * y + s) * Math.sin(1.1 * y - 1.4 * x + 2 * s) +
      0.6 * Math.sin(4.3 * x - 2.1 * y + s) * Math.sin(3.1 * y + 2.2 * x) +
      0.35 * Math.sin(9 * x + 7 * y + s) * Math.sin(8 * y - 6 * x)
    let run = 0
    for (const [at, top, long, wide, deep] of [
      [-half + 0.89, fin.from, 1.5, 0.1, 0.16],
      [half - 0.9, fin.from, 1.9, 0.11, 0.18],
      [-0.9, 8.4, 1.3, 0.16, 0.12],
      [0.2, 8.4, 0.9, 0.3, 0.09],
      [0.95, 8.4, 1.7, 0.12, 0.13],
    ])
      if (y < top)
        run += deep * Math.exp(-((x - at) ** 2) / wide ** 2) * Math.max(0, 1 - (top - y) / long)
    const wash = 0.05 * Math.sin(2.7 * x + 0.8 * y + 3 * s) * Math.sin(0.55 * y + s)
    const damp =
      0.17 * Math.exp(-(y - foot) / 0.7) +
      (k === 2 ? 0.13 * Math.exp(-Math.max(0, y - landing) / 0.35) : 0)
    // The render just under the roof stays clean and pale.
    return 0.93 + 0.08 * patch + wash - 1.25 * run - damp + 0.04 * Math.max(0, y - 9)
  }
}
function blade(f: Form, x: number) {
  f.use('plaster', render, f.vary(0.02))
  f.box(x, fin.from, fin.out / 2 - 0.01, fin.thick, roof.y - fin.from + 0.01, fin.out + 0.02, 0.006)
  // Drip along the lower edge.
  f.use('plaster', shade)
  f.box(x, fin.from - 0.012, fin.out / 2, fin.thick * 0.6, 0.014, fin.out - 0.06)
}
function glazing(f: Form) {
  const [l, b, r, t] = lights,
    n = 3,
    step = (r - l) / n,
    z = -0.13
  f.use('metal', 0x4a4b47)
  rim(f, rect(l, b, r, t), rect(l + 0.035, b + 0.04, r - 0.035, t - 0.05), z, 0.05)
  for (let i = 1; i < n; i++) f.box(l + i * step, b, z - 0.025, 0.035, t - b, 0.05, 0.004)
  f.use('stone', cement)
  f.box((l + r) / 2, b - 0.035, -0.055, r - l, 0.045, 0.16, 0.006)
  f.use('pane', 0x8b9794)
  for (let i = 0; i < n; i++) {
    const [p, q] = [l + i * step + 0.018, l + (i + 1) * step - 0.018]
    f.quad([p, b, z - 0.03], [q, b, z - 0.03], [q, t, z - 0.03], [p, t, z - 0.03])
  }
}
// Small bricks laid with gaps, each row shifted by half, so that air reaches the machines.
function grille(f: Form) {
  const [l, b, r, t] = slot,
    row = 0.079,
    pitch = 0.17
  const rows = Math.floor((t - b) / row)
  for (let j = 0; j < rows; j++) {
    const y = b + j * row
    for (let x = l - (j % 2) * pitch * 0.5; x < r; x += pitch) {
      const [p, q] = [Math.max(l, x), Math.min(r, x + pitch * (0.76 + 0.06 * f.random()))]
      if (q - p < 0.02) continue
      f.use('stone', [0x7d766a, 0x877f72, 0x6c665b, 0x8f8778][Math.floor(f.random() * 4)], f.vary(0.06))
      f.box((p + q) / 2, y, -0.18 - 0.012 * f.random(), q - p, row - 0.012, 0.075, 0.004)
    }
    // The bed joint that carries the next row.
    f.use('stone', 0x6d675c)
    f.box((l + r) / 2, y + row - 0.012, -0.182, r - l, 0.012, 0.066)
  }
  f.use('stone', 0xcac3b3)
  f.box((l + r) / 2, b - 0.26, -0.05, r - l + 0.04, 0.26, 0.2, 0.01)
  // The plate shows a dark drip under the sill.
  f.use('plaster', 0x4b463e)
  f.box((l + r) / 2, b - 0.34, -0.03, r - l + 0.02, 0.08, 0.07, 0.006)
}
function doors(f: Form) {
  const [l, b, r, t] = door,
    m = (l + r) / 2 - 0.02
  f.use('plaster', 0xc9c2b1)
  for (const [p, q] of [
    [l + 0.008, m - 0.005],
    [m + 0.005, r - 0.008],
  ])
    f.box((p + q) / 2, b + 0.01, -0.024, q - p, t - b - 0.018, 0.044, 0.004)
  f.use('plaster', 0x2a2723)
  f.quad([l, b, -0.012], [r, b, -0.012], [r, t, -0.012], [l, t, -0.012])
  // Handle and lock plate, too small to be seen in the plate.
  f.use('metal', 0x4b4a45)
  f.box(m + 0.07, 2.08, 0, 0.032, 0.17, 0.012, 0.003)
  f.tube(
    [
      [m + 0.07, 2.19, 0.004],
      [m + 0.07, 2.19, 0.045],
      [m + 0.17, 2.19, 0.045],
    ],
    0.0085,
    8,
  )
  // Dark base on both sides of the door.
  f.use('plaster', 0x4b4740)
  f.box((-w / 2 + l) / 2, landing, 0.012, l + w / 2, 0.36, 0.03, 0.006)
  f.box((w / 2 + r) / 2, landing, 0.012, w / 2 - r, 0.36, 0.03, 0.006)
  f.use('stone', cement)
  f.box((l + r) / 2, landing, 0.06, r - l + 0.02, 0.12, 0.22, 0.01)
}
// The words of the plate, in black, each line set at its measured width.
function name(f: Form) {
  const line = (text: string, from: number, to: number, y: number, high: number, stroke: number) =>
    relief(f, setLine(text, from - w / 2, to - w / 2, y, high, { s: stroke }, 0.24), 0.004, 0.008)
  f.use('plaster', 0x24211e)
  line('COMPAGNIE', 1.1, 3.08, 6.18, 0.215, 0.046)
  line('GENERALE', 1.25, 2.96, 5.835, 0.2, 0.044)
  line("D'ELECTRICITE", 0.96, 3.23, 5.455, 0.215, 0.046)
  line('TYPE', 0.52, 1.44, 4.7, 0.25, 0.056)
  line('DE', 1.75, 2.02, 4.695, 0.15, 0.036)
  line('POSTE', 2.32, 3.7, 4.66, 0.25, 0.056)
  line('REGIONAL', 1.15, 3.19, 4.2, 0.24, 0.056)
  line('1925', 1.86, 2.39, 3.8, 0.125, 0.034)
}
function crown(f: Form) {
  const { y, thick, out } = roof
  f.use('plaster', render, 1.02)
  f.box(w / 2, y, d / 2, w + 2 * out, thick, d + 2 * out, 0.012)
  // Its underside has weathered darker than the edge.
  f.use('plaster', 0x8f897c)
  f.box(w / 2, y - 0.004, d / 2, w + 2 * out - 0.12, 0.01, d + 2 * out - 0.12)
  f.use('zinc', 0x8a8c88)
  f.box(w / 2, y + thick, d / 2, w + 2 * out - 0.1, 0.012, d + 2 * out - 0.1)
}
function porch(f: Form) {
  const { near, far, count } = steps
  const going = (far - near) / (count - 1),
    rise = (landing - 0.03) / (count - 1)
  // Treads of one stone with a rounded nose that throws a dark line on the riser.
  for (let i = 0; i < count - 1; i++) {
    const y = 0.03 + i * rise,
      z = near + i * going
    f.use('stone', cement, f.vary(0.05))
    f.box(w / 2, y - 0.045, z + (going + 0.05) / 2 - 0.02, w - 2 * cheek, 0.045, going + 0.05, 0.012)
    f.use('stone', 0x98917f, f.vary(0.05))
    f.box(w / 2, y, z + going + 0.03, w - 2 * cheek, rise - 0.045, 0.06)
  }
  // Two low cheeks beside the steps, then a square post behind each.
  for (const x of [cheek / 2, w - cheek / 2]) {
    f.use('roughcast', 0xaea695, f.vary(0.02))
    f.box(x, foot * 0.1, (front + post[1]) / 2, cheek, 0.95 - foot * 0.1 - 0.012, post[1] - front, 0.012)
    f.use('stone', 0xd2ccbd)
    f.box(x, 0.925, (front + post[0]) / 2, cheek + 0.012, 0.05, post[0] - front + 0.01, 0.012)
    f.use('roughcast', 0x9f9787)
    f.box(x, 0.93, (post[0] + post[1]) / 2, cheek - 0.01, 1.13, post[1] - post[0], 0.012)
    f.use('stone', 0xc8c1b1)
    f.box(x, 2.045, (post[0] + post[1]) / 2, cheek + 0.012, 0.03, post[1] - post[0] + 0.012, 0.008)
  }
  // The landing is a slab that bridges the planted strip.
  f.use('stone', cement)
  f.box(w / 2, landing - 0.15, far / 2, w, 0.15, -far, 0.012)
  f.use('plaster', 0x99917f)
  f.box(w / 2, foot, far - 0.1, w, landing - foot - 0.15, 0.24)
  // East side: a wall that climbs from the post to the tower.
  const [p, q]: P[] = [
    [0, 3.05],
    [-post[1], 2.06],
  ]
  f.at(w, 0, 0, -90, () => {
    f.use('plaster', 0xc4bcab)
    wall(
      f,
      [
        [p[0], landing - 0.15],
        [q[0], landing - 0.15],
        [q[0], q[1]],
        [p[0], p[1]],
      ],
      0,
      0.16,
    )
    f.use('stone', 0xd2ccbd)
    f.bar([p[0], p[1] + 0.01, -0.08], [q[0] + 0.02, q[1], -0.08], 0.2, 0.05)
  })
  rails(f)
}
// Iron rails: three on the open west side, four on two posts before the wall on the east.
function rails(f: Form) {
  f.use('metal', iron)
  const [a, b] = [post[1], -0.02]
  for (const y of [1.97, 1.72, 1.47, 1.22])
    f.tube(
      [
        [0.06, y, a - 0.02],
        [0.06, y, b],
      ],
      0.011,
      7,
    )
  for (const z of [a + 0.06, -0.7, -0.09]) f.box(0.06, landing, z, 0.026, 1.0, 0.026, 0.004)
  const x = w - cheek
  for (const y of [1.98, 1.74, 1.49, 1.24])
    f.tube(
      [
        [x, y, a - 0.02],
        [x, y, -0.3],
      ],
      0.011,
      7,
    )
  for (const [z, high] of [
    [a + 0.03, 1.02],
    [-0.92, 1.42],
    [-0.3, 1.02],
  ])
    f.box(x, landing, z, 0.026, high, 0.026, 0.004)
}

// Gas lamp of the Cours: cast foot, thin column, four ribs that hold an open cone of glass
// under a shallow hat. 4.7 m high in the plate.
export function gasLamp(f: Form, x: number, z: number) {
  f.use('metal', 0x2d302d)
  f.at(x, 0, z, 22.5, () => {
    // Eight-sided foot under its rings.
    f.lathe(
      0,
      0,
      [
        [0, 0.175],
        [0.05, 0.175],
        [0.07, 0.158],
        [0.5, 0.145],
        [0.53, 0.16],
        [0.56, 0.166],
        [0.585, 0.15],
      ],
      8,
    )
  })
  f.lathe(
    x,
    z,
    [
      [0.58, 0.15],
      [0.6, 0.158],
      [0.625, 0.15],
      [0.635, 0.12],
      [0.65, 0.12],
      [0.665, 0.137],
      [0.69, 0.137],
      [0.705, 0.11],
      [0.76, 0.092],
      [0.8, 0.083],
      [0.84, 0.095],
      [0.87, 0.08],
      [1.2, 0.068],
      [2.4, 0.06],
      [3.62, 0.05],
      [3.64, 0.066],
      [3.68, 0.07],
      [3.71, 0.054],
      [3.8, 0.052],
      [3.84, 0.066],
      [3.9, 0.064],
      [3.93, 0.03],
      [3.94, 0],
    ],
    24,
  )
  // Bar for the lighter's ladder is not seen in the plate, so there is none.
  f.lathe(
    x,
    z,
    [
      [4.345, 0.295],
      [4.33, 0.312],
      [4.35, 0.315],
      [4.385, 0.306],
      [4.43, 0.272],
      [4.475, 0.21],
      [4.505, 0.15],
      [4.52, 0.12],
      [4.545, 0.11],
      [4.56, 0.06],
      [4.58, 0.028],
      [4.61, 0.022],
      [4.63, 0.03],
      [4.655, 0.016],
      [4.7, 0.004],
      [4.702, 0],
    ],
    32,
  )
  f.lathe(
    x,
    z,
    [
      [4.43, 0],
      [4.42, 0.1],
      [4.36, 0.24],
      [4.345, 0.295],
    ],
    32,
  )
  for (let k = 0; k < 4; k++)
    f.at(x, 0, z, 45 + k * 90, () => {
      const rib: XYZ[] = [
        [0.05, 3.86, 0],
        [0.075, 3.93, 0],
        [0.1, 4.03, 0],
        [0.135, 4.18, 0],
        [0.165, 4.29, 0],
        [0.2, 4.355, 0],
      ]
      f.tube(rib, 0.0095, 6)
    })
  // Burner and its white mantle.
  f.tube(
    [
      [x, 3.92, z],
      [x, 4.05, z],
    ],
    0.012,
    8,
  )
  f.use('stone', 0xe9e4d4)
  f.lathe(
    x,
    z,
    [
      [4.05, 0.02],
      [4.07, 0.03],
      [4.13, 0.03],
      [4.19, 0.018],
      [4.21, 0.002],
    ],
    14,
  )
  f.use('pane', 0xb9c4c2)
  f.lathe(
    x,
    z,
    [
      [3.93, 0.062],
      [4.05, 0.09],
      [4.2, 0.13],
      [4.345, 0.178],
    ],
    28,
  )
}
