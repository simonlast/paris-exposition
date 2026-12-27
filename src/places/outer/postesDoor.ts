import type { Form, XYZ } from '../cours/form.ts'
import { deck } from '../albert/tousShell.ts'
import type { P } from './alsace.ts'
import { door, floor, plinth } from './postesPlan.ts'
import { granite, iron, pale } from './postes.ts'

// The doors in the cut corners, from notice 00159544, which shows one square on. The leads and bars
// were traced there. In this frame x runs along the wall from the middle of the door and z outwards.
// Pixels of the plate, four times enlarged, for the two leaves and the light over them.
const leafAt = (px: number, py: number): [number, number] => [(px - 597) / 656, 0.31 + (1708 - py) / 676]
const lightAt = (px: number, py: number): [number, number] => [
  (px - 742) / 820,
  0.31 + (2885 - py) / 845,
]
const boughs: number[][][] = [
  [
    [50, 280],
    [130, 235],
    [215, 195],
  ],
  [
    [215, 270],
    [240, 225],
    [270, 190],
  ],
  [
    [215, 270],
    [300, 300],
    [380, 292],
    [430, 250],
    [480, 190],
  ],
  [
    [310, 200],
    [370, 235],
    [560, 235],
    [740, 235],
    [790, 220],
    [870, 245],
    [960, 275],
    [1050, 300],
    [1170, 312],
    [1290, 305],
    [1405, 265],
  ],
  [
    [1130, 290],
    [1240, 250],
    [1390, 190],
  ],
  [
    [430, 250],
    [520, 255],
    [610, 310],
    [650, 365],
    [780, 390],
    [880, 350],
    [950, 390],
    [1130, 410],
    [1240, 430],
    [1405, 440],
  ],
  [
    [290, 345],
    [420, 350],
    [610, 320],
  ],
  [
    [270, 395],
    [430, 400],
    [600, 385],
  ],
  [
    [280, 435],
    [560, 440],
  ],
  [
    [270, 490],
    [540, 470],
  ],
  [
    [520, 550],
    [560, 470],
    [620, 410],
    [740, 410],
  ],
  [
    [430, 270],
    [440, 350],
  ],
  [
    [50, 330],
    [130, 290],
  ],
  [
    [50, 385],
    [130, 345],
  ],
  [
    [50, 465],
    [130, 410],
  ],
  [
    [50, 550],
    [140, 490],
  ],
  [
    [610, 500],
    [670, 510],
    [730, 560],
    [740, 590],
  ],
  [
    [1020, 570],
    [1090, 510],
    [1150, 560],
  ],
  [
    [990, 190],
    [1000, 265],
    [1120, 265],
    [1130, 200],
  ],
]
// Leaves cut from sheet, as [middle, middle, half width, half height].
const leaves = [
  [150, 455, 22, 110],
  [207, 460, 14, 105],
  [262, 440, 22, 120],
  [1060, 225, 34, 34],
]
const lines: number[][][] = [
  [
    [497, 330],
    [497, 1160],
    [430, 1425],
    [185, 1425],
    [145, 1250],
    [112, 1080],
    [112, 420],
    [45, 420],
  ],
  [
    [497, 330],
    [575, 330],
    [575, 385],
    [510, 385],
  ],
  [
    [515, 425],
    [597, 425],
  ],
  [
    [470, 1100],
    [375, 1360],
  ],
  [
    [275, 1425],
    [275, 1495],
  ],
  [
    [310, 1425],
    [310, 1495],
  ],
  [
    [345, 1425],
    [345, 1495],
  ],
]
const reach = 0.86
export function doorway(f: Form, open: boolean) {
  const { outer, deep, head } = door
  const top = head + 0.16
  for (const e of [-1, 1]) {
    // Three flutes step back from the wall to the leaf.
    f.use('plaster', pale, 1.05)
    for (let k = 0; k < 3; k++) {
      const [w, front] = [0.108 * (k + 1), -0.005 - 0.15 * k]
      f.box(
        e * (outer + 0.03 - w / 2),
        plinth,
        (front - deep) / 2,
        w + 0.06,
        top - plinth + 0.04,
        front + deep,
        0.028,
      )
    }
    f.use('spatter', granite, 1.04)
    const line: P[] = [
      [e * (outer + 0.01), 0.05],
      [e * 1.05, 0.05],
      [e * 0.875, -deep],
      [e * (outer + 0.01), -deep],
    ]
    deck(f, line, 0, plinth + 0.004)
    f.use('oak', 0x2a231d)
    f.box(e * (reach + 0.02), floor, -deep, 0.05, top - floor, 0.1, 0.006)
  }
  f.use('plaster', pale, 0.86)
  f.quad([-outer, top, 0], [-outer, top, -deep], [outer, top, -deep], [outer, top, 0])
  // Header, transom and the light between them.
  f.use('oak', 0x2a231d)
  f.board([1, 0, 0], () => {
    f.box(0, head - 0.16, -deep, 2 * reach, top - head + 0.16, 0.1, 0.006)
    f.box(0, 2.94, -deep, 2 * reach, 0.2, 0.12, 0.012)
  })
  f.at(0, 0, -deep, 0, () => {
    pane(f, -reach, reach, 3.14, head - 0.16)
    f.use('metal', iron)
    for (const bough of boughs) wire(f, bough, lightAt, 0.013)
    for (const [x, y, w, h] of leaves) {
      const [a, b] = lightAt(x, y)
      const rim = Array.from({ length: 14 }, (_, i) => {
        const t = (i / 14) * Math.PI * 2
        return [a + (Math.cos(t) * w) / 820, b + (Math.sin(t) * h) / 845]
      })
      f.slab(rim, -0.006, 0.012, [], true)
    }
  })
  f.use('stone', 0x8d8678)
  // A little higher than the step before it and the floor behind it, or their faces fight.
  f.box(0, floor - 0.1, -deep / 2 + 0.03, 1.8, 0.104, deep + 0.1, 0.01)
  for (const e of [-1, 1]) {
    // Leaves hang at the sides and open into the hall.
    const turn = open ? e * 84 : 0
    f.at(e * reach, 0, -deep, turn, () => f.at(-e * reach, 0, 0, 0, () => leaf(f, e)))
  }
  hopper(f, top)
  if (open) shield(f)
}
function leaf(f: Form, e: number) {
  const [a, b] = [0.008, reach - 0.006]
  const m = (e * (a + b)) / 2
  f.use('metal', 0x1f2022)
  for (const x of [a + 0.025, b - 0.025]) f.box(e * x, floor + 0.01, 0, 0.05, 2.62, 0.05, 0.006)
  f.box(m, floor + 0.01, 0, b - a, 0.3, 0.044, 0.006)
  f.box(m, floor + 2.58, 0, b - a, 0.05, 0.05, 0.006)
  pane(f, Math.min(e * a, e * b), Math.max(e * a, e * b), floor + 0.3, floor + 2.6)
  f.use('metal', iron)
  const side = ([x, y]: number[]) => (e < 0 ? [x, y] : [1194 - x, y])
  for (const line of lines) wire(f, line.map(side), leafAt, 0.014)
  // A knot of leaves hangs from the top bar.
  const at = side([300, 65])
  const [x, y] = leafAt(at[0], at[1])
  for (let i = 0; i < 9; i++) {
    const t = Math.PI * (1 + i / 8)
    const [r, w] = [0.115, 0.024]
    const [c, s] = [Math.cos(t), Math.sin(t)]
    f.slab(
      [
        [x + c * 0.03, y + s * 0.03],
        [x + c * 0.075 - s * w, y + s * 0.075 + c * w],
        [x + c * r, y + s * r],
        [x + c * 0.075 + s * w, y + s * 0.075 - c * w],
      ],
      -0.008,
      0.016,
      [],
      true,
    )
  }
  f.use('metal', 0xa08a58)
  f.box(m, leafAt(0, 897)[1], 0, b - a - 0.05, 0.018, 0.026, 0.004)
  const [h0, h1] = [leafAt(0, 1080)[1], leafAt(0, 925)[1]]
  for (const z of [-0.055, 0.055]) {
    f.box(e * 0.085, h0, z, 0.02, h1 - h0, 0.022, 0.007)
    f.box(e * 0.085, h1 - 0.03, z, 0.045, 0.045, 0.03, 0.01)
    for (const y of [h0 + 0.02, h1 - 0.04]) f.box(e * 0.085, y, z / 2, 0.014, 0.014, 0.055)
  }
}
const wire = (f: Form, line: number[][], at: (x: number, y: number) => [number, number], w: number) =>
  line.slice(1).forEach((b, i) => {
    const [p, q] = [at(line[i][0], line[i][1]), at(b[0], b[1])]
    f.bar([...p, 0] as XYZ, [...q, 0] as XYZ, w, w * 1.5)
  })
function pane(f: Form, l: number, r: number, y0: number, y1: number) {
  f.use('pane', 0x9aa3a0)
  f.quad([l, y0, 0], [r, y0, 0], [r, y1, 0], [l, y1, 0])
}
// Over the door the wall widens upwards into a shallow hood under a thin slab.
function hopper(f: Form, y0: number) {
  const [y1, half, wide, out] = [4.55, 1.35, 1.95, 0.6]
  f.use('plaster', pale, 0.94)
  f.quad([-half, y0 + 0.05, 0.02], [half, y0 + 0.05, 0.02], [wide, y1, out], [-wide, y1, out])
  f.quad([half, y0 + 0.05, 0.02], [half, y0 + 0.05, 0], [wide, y1, 0], [wide, y1, out])
  f.quad([-half, y0 + 0.05, 0], [-half, y0 + 0.05, 0.02], [-wide, y1, out], [-wide, y1, 0])
  f.quad([-half, y0 + 0.05, 0], [half, y0 + 0.05, 0], [half, y0 + 0.05, 0.02], [-half, y0 + 0.05, 0.02])
  f.use('plaster', pale, 1.06)
  f.box(0, y1, out / 2 + 0.03, 2 * wide + 0.12, 0.12, out + 0.06, 0.012)
}
// A shield with six corners and a stepped bracket under the roof. The sign on the shield is too
// small to read in the only photograph, so it stays blank.
function shield(f: Form) {
  const six = (by: number) => {
    const [w, h, c] = [0.46 - by, 0.74 - by, 0.24 - by * 0.3]
    return [
      [0, 5.78 - h],
      [w, 5.78 - h + c],
      [w, 5.78 + h - c],
      [0, 5.78 + h],
      [-w, 5.78 + h - c],
      [-w, 5.78 - h + c],
    ]
  }
  f.use('plaster', pale, 1.1)
  f.slab(six(0), 0, 0.05)
  f.use('metal', 0x2b2c2e)
  f.slab(six(0.035), 0.05, 0.006, [six(0.06)])
  f.slab(six(0.1), 0.05, 0.005, [six(0.115)])
  f.use('plaster', pale, 1.02)
  for (const [k, w, h] of [
    [0, 0.5, 0.3],
    [1, 0.72, 0.28],
    [2, 0.94, 0.28],
  ])
    f.box(0, 6.8 + [0, 0.29, 0.56][k], (0.22 + 0.2 * k) / 2, w, h + 0.02, 0.22 + 0.2 * k, 0.015)
}
