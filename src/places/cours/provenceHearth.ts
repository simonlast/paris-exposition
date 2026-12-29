import { Form, type XYZ } from './form.ts'
import { paper } from '../../kit/paintings.ts'
import { provence } from './provencePlan.ts'

// "Les contes de Perrault", the fireplace by Paul Dardé in the garden court.
// The stones, the painted relief and the two figures in front follow four
// museum plates taken square to it (A46189S to A46191, A47897S to A47900S).
// The brass screens of the first two are left open, as in the later plates.
const { hearth, court, range } = provence
const ground = court.ground
const stone = 0xdfdcd6
// All below is in the measure of the plates, with the front at 0, and drawn at "size".
const front = 0
const [half, open, back] = [hearth.half, hearth.open, hearth.z - hearth.back].map(
  (v, i) => (i === 2 ? -v : v) / hearth.size,
)
const wall = (range.wall - hearth.z) / hearth.size

// A dressed block from its plan outline (x, z, clockwise from above), with
// the arrises cut back so that every joint shows as a groove.
function block(f: Form, plan: number[][], y0: number, y1: number, cut = 0.012) {
  const cx = plan.reduce((s, p) => s + p[0], 0) / plan.length,
    cz = plan.reduce((s, p) => s + p[1], 0) / plan.length
  const inner = plan.map(([x, z]) => [
    x - Math.sign(x - cx) * Math.min(cut, Math.abs(x - cx)),
    z - Math.sign(z - cz) * Math.min(cut, Math.abs(z - cz)),
  ])
  f.use('gypsum', stone, f.vary(0.035))
  const n = plan.length
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const [a, b, c, d] = [plan[i], plan[j], inner[i], inner[j]]
    // Walk the outline so that faces look outwards.
    f.quad(
      [b[0], y0 + cut, b[1]],
      [a[0], y0 + cut, a[1]],
      [a[0], y1 - cut, a[1]],
      [b[0], y1 - cut, b[1]],
    )
    f.quad([b[0], y1 - cut, b[1]], [a[0], y1 - cut, a[1]], [c[0], y1, c[1]], [d[0], y1, d[1]])
    f.quad([a[0], y0 + cut, a[1]], [b[0], y0 + cut, b[1]], [d[0], y0, d[1]], [c[0], y0, c[1]])
    if (i > 0 && i < n - 1) {
      f.tri(
        [inner[0][0], y1, inner[0][1]],
        [inner[j][0], y1, inner[j][1]],
        [inner[i][0], y1, inner[i][1]],
      )
      f.tri(
        [inner[0][0], y0, inner[0][1]],
        [inner[i][0], y0, inner[i][1]],
        [inner[j][0], y0, inner[j][1]],
      )
    }
  }
}
// Seen from above with south at the bottom, from the north-west corner on.
const rect = (x0: number, x1: number, z0: number, z1: number) => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
]
// The same with a narrow cut corner towards the opening.
const pier = (s: number, inner: number, grow: number) => {
  const c = 0.03,
    [a, b, z] = [half + grow, inner - grow, front + grow]
  const right = [
    [b, front - 1.2],
    [a, front - 1.2],
    [a, z],
    [b + c, z],
    [b, z - c],
  ]
  return s > 0 ? right : right.map(([x, w]) => [-x, w]).reverse()
}

// Everything that carries a picture goes into one shape on the shared sheet.
class Sheet {
  points: number[] = []
  uv: number[] = []
  index: number[] = []
  // Each corner is a place in metres and a pixel on the sheet, anticlockwise.
  face(corners: [XYZ, number, number][]) {
    const at = this.points.length / 3
    for (const [p, u, v] of corners) this.vertex(p, u, v)
    for (let i = 2; i < corners.length; i++) this.index.push(at, at + i - 1, at + i)
  }
  vertex(p: XYZ, u: number, v: number) {
    this.points.push(...p)
    this.uv.push(u / 1248, 1 - v / 940)
  }
}

// A small figure turned out of its outline: each row of the plate gives its left
// and right edge, and the picture is laid on from the front.
type Row = [y: number, left: number, right: number]
function figure(
  s: Sheet,
  rows: Row[],
  ox: number,
  oy: number,
  middle: number,
  foot: number,
  at: XYZ,
  deep = 0.8,
  scale = 249,
) {
  const sides = 20,
    start = s.points.length / 3
  // Rows a little closer together, so that the outline bends smoothly.
  const fine: Row[] = []
  rows.forEach((r, i) => {
    if (i) {
      const p = rows[i - 1],
        n = Math.max(1, Math.round((r[0] - p[0]) / 6))
      for (let k = 1; k <= n; k++) {
        const t = k / n,
          e = n > 1 ? t * t * (3 - 2 * t) * 0.5 + t * 0.5 : 1
        fine.push([p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * e, p[2] + (r[2] - p[2]) * e])
      }
    } else fine.push(r)
  })
  const ring = (y: number, l: number, r: number, k: number) => {
    const half = ((r - l) / 2) * k,
      c = (l + r) / 2
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * 2 * Math.PI
      const x = half * Math.sin(a)
      s.vertex(
        [
          at[0] + (c + x - middle) / scale,
          at[1] + (foot - y) / scale,
          at[2] + (half * deep * Math.cos(a)) / scale,
        ],
        ox + c + x * 0.93,
        oy + y,
      )
    }
  }
  const [top, end] = [fine[0], fine[fine.length - 1]]
  ring(top[0] - 1.5, top[1], top[2], 0.02)
  for (const [y, l, r] of fine) ring(y, l, r, 1)
  ring(end[0], end[1], end[2], 0.02)
  const w = sides + 1
  for (let j = 0; j < fine.length + 1; j++)
    for (let i = 0; i < sides; i++) {
      const a = start + j * w + i
      s.index.push(a, a + w, a + w + 1, a, a + w + 1, a + 1)
    }
}

export function provenceHearth(f: Form) {
  const s = new Sheet()
  const standing = () => {
    // The chamber is wider than its opening: the plates cut the outer pictures.
    const wide = 1.99
    const mid = front - 0.6,
      deep = back - 0.45
    // Piers in five courses. The joints fall where the plates show them.
    const courses: [number, number, number, number?][] = [
      [0, 0.46, 0.035],
      [0.46, 0.69, 0.012],
      [0.69, 1.57, 0],
      [1.57, 2.23, 0, -2.14],
      [2.23, 2.555, 0],
    ]
    for (const e of [-1, 1])
      for (const [y0, y1, grow, joint] of courses) {
        if (joint) {
          const j = -joint
          const parts = [
            rect(j, half, front - 1.2, front),
            pier(1, open, 0).map(([x, z]) => [Math.min(x, j), z]),
          ]
          for (const p of parts) block(f, e > 0 ? p : p.map(([x, z]) => [-x, z]).reverse(), y0, y1)
        } else block(f, pier(e, open, grow), y0, y1)
        // The rest of the depth, back to the wall of the range.
        const [a, b] = e > 0 ? [wide + 0.12, half] : [-half, -wide - 0.12]
        block(f, rect(a, b, wall, front - 1.19), y0, y1)
      }
    // Corbels to the front and to the sides.
    for (const e of [-1, 1]) {
      block(f, rect(e * 2.45 - 0.155, e * 2.45 + 0.155, front - 0.05, front + 0.37), 2.24, 2.58)
      const [a, b] = e > 0 ? [half - 0.05, half + 0.22] : [-half - 0.22, -half + 0.05]
      block(f, rect(a, b, front - 0.42, front - 0.08), 2.26, 2.55)
    }
    // The lintel is one long shelf under the painted relief.
    block(f, rect(-2.19, 2.19, mid, front + 0.02), 2.515, 2.625, 0.012)
    const depth: [number, number] = [mid, front]
    for (const e of [-1, 1]) {
      const [a, b] = e > 0 ? [2.185, half] : [-half, -2.185]
      block(f, rect(a, b, ...depth), 2.555, 3.655)
    }
    // Stones over the relief. Their lower edges rise to the middle.
    const rise = (x: number) => 3.655 + 0.19 * (1 - Math.min(1, Math.abs(x) / 1.98))
    const joints = [-half, -2.655, -1.985, -1.32, -0.66, 0, 0.672, 1.344, 2.008, 2.68, half]
    for (let i = 1; i < joints.length; i++) {
      const [a, b] = [joints[i - 1], joints[i]],
        [ya, yb] = [rise(a), rise(b)],
        c = 0.009
      f.use('gypsum', stone, f.vary(0.035))
      f.slab(
        [
          [a + c, ya + c],
          [b - c, yb + c],
          [b - c, 4.15 - c],
          [a + c, 4.15 - c],
        ],
        front - 0.05,
        0.05 - c / 2,
      )
      f.slab(
        [
          [a + 2 * c, ya + 2 * c],
          [b - 2 * c, yb + 2 * c],
          [b - 2 * c, 4.15 - 2 * c],
          [a + 2 * c, 4.15 - 2 * c],
        ],
        front - 0.02,
        0.02,
      )
    }
    const upper = [-half, -2.31, -1.65, -0.985, -0.325, 0.34, 1.01, 1.683, 2.355, half]
    for (let i = 1; i < upper.length; i++)
      block(f, rect(upper[i - 1], upper[i], ...depth), 4.15, 4.33, 0.008)
    // The mass behind, and the dark of the joints.
    f.use('gypsum', stone, 0.8)
    f.box(0, 3.62, (mid + front) / 2 - 0.02, 2 * half - 0.04, 0.7, 0.54)
    f.use('gypsum', stone, 0.9)
    f.box(0, 2.62, (wall + front) / 2 - 0.15, 2 * half - 0.02, 1.7, front - wall - 0.35)
    // Chamber: two side walls with a ledge, a low bench and a paved floor.
    f.use('gypsum', 0xa8a59c)
    f.box(0, 0, (deep + front) / 2 + 0.06, 2 * wide + 0.1, 0.035, front - deep + 0.1, 0.01)
    const rear = back + 0.02
    for (const e of [-1, 1]) {
      const [a, b] = e > 0 ? [open - 0.22, wide + 0.02] : [-wide - 0.02, -open + 0.22]
      block(f, rect(a, b, rear, front - 1.22), 0.03, 0.46)
      f.use('gypsum', stone, 0.94)
      const [l, r] = e > 0 ? [wide, wide + 0.14] : [-wide - 0.14, -wide]
      for (const [y0, y1] of [
        [0.46, 0.7],
        [0.7, 1.55],
        [1.55, 2.2],
        [2.2, 2.62],
      ])
        block(f, rect(l, r, rear, front - 1.19), y0, y1)
    }
    f.use('gypsum', stone, 0.8)
    f.box(0, 0, back - 0.1, 2 * wide + 0.2, 2.6, 0.18)
    // The hood over the hearth is dark.
    f.use('plaster', 0x211f1d)
    f.box(0, 2.505, (back + front) / 2 - 0.03, 2 * wide, 0.02, front - back - 0.12)

    // The painted relief lies a hand's breadth behind the frame.
    const px = (x: number, y: number, z: number): [XYZ, number, number] => [
      [x, y, z],
      518 + 240 * x,
      290 - (y - 2.656) * 240,
    ]
    const z = front - 0.03
    s.face([
      px(-2.15, 2.62, z),
      px(2.17, 2.62, z),
      px(2.17, 3.655, z),
      px(1.98, 3.655, z),
      px(0, 3.84, z),
      px(-1.98, 3.655, z),
      px(-2.15, 3.655, z),
    ])
    // Back wall: rows of glazed pictures between ledges of stone.
    const cell = (u: number, v: number, w: number): [XYZ, number, number] => [
      [(u - 400) / 198, 0.035 + (862 - v) / 197, w],
      u,
      v,
    ]
    // The plates see less of the right end, so its last hand's breadth mirrors the left.
    const strip = (points: number[][], w: number) => {
      s.face(points.map(([u, v]) => cell(u, v, w)))
      s.face(
        points.map(([u, v]) => {
          const [at] = cell(u === 6 ? 757 : 794, v, w)
          return [at, u === 6 ? 43 : 6, v]
        }),
      )
    }
    const w = back + 0.0
    strip(
      [
        [6, 862],
        [757, 862],
        [757, 775],
        [6, 775],
      ],
      w + 0.03,
    )
    strip(
      [
        [6, 775],
        [757, 775],
        [757, 724],
        [6, 724],
      ],
      w + 0.05,
    )
    strip(
      [
        [6, 724],
        [757, 724],
        [757, 556],
        [6, 556],
      ],
      w,
    )
    strip(
      [
        [6, 556],
        [757, 556],
        [757, 424],
        [6, 424],
      ],
      w + 0.02,
    )
    strip(
      [
        [6, 424],
        [757, 424],
        [757, 387],
        [6, 387],
      ],
      w,
    )
    const ledge = (v: number, out: number, thick = 0.022) => {
      f.use('gypsum', stone, 0.98)
      f.box(0, 0.035 + (862 - v) / 197 - thick / 2, back + out / 2, 2 * wide, thick, out, 0.005)
    }
    ledge(775, 0.085, 0.03)
    ledge(724, 0.075)
    ledge(556, 0.06, 0.035)
    ledge(424, 0.06, 0.03)
    // The hood around the ploughman stands forward.
    const hood = [
      [230, 862],
      [572, 862],
      [566, 742],
      [482, 622],
      [318, 622],
      [232, 742],
    ]
    const gold = [
      [262, 824],
      [540, 824],
      [538, 742],
      [462, 655],
      [345, 655],
      [262, 748],
    ]
    const out = back + 0.3,
      sunk = back + 0.235
    const n = hood.length
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      s.face([
        cell(hood[i][0], hood[i][1], out),
        cell(hood[j][0], hood[j][1], out),
        cell(gold[j][0], gold[j][1], out),
        cell(gold[i][0], gold[i][1], out),
      ])
      f.use('gypsum', 0x9b9a96)
      const side = (p: number[], d: number): XYZ => cell(p[0], p[1], d)[0]
      f.quad(side(hood[j], out), side(hood[i], out), side(hood[i], back), side(hood[j], back))
      f.quad(side(gold[i], out), side(gold[j], out), side(gold[j], sunk), side(gold[i], sunk))
    }
    s.face(gold.map(([u, v]) => cell(u, v, sunk)))

    // Little Red Riding Hood and Tom Thumb on their corbels.
    const top = 2.58,
      stand = front + 0.2
    figure(
      s,
      [
        [256, 111, 207],
        [262, 109, 208],
        [275, 111, 207],
        [287, 114, 205],
      ],
      764,
      310,
      158,
      287,
      [-2.45, top, stand],
      0.85,
    )
    figure(
      s,
      [
        [214, 137, 159],
        [235, 136, 158],
        [244, 134, 161],
        [252, 131, 163],
        [257, 131, 163],
      ],
      764,
      310,
      158,
      287,
      [-2.45, top, stand],
      0.8,
    )
    figure(
      s,
      [
        [224, 119, 141],
        [236, 117, 142],
        [252, 120, 140],
        [257, 120, 140],
      ],
      764,
      310,
      158,
      287,
      [-2.45, top, stand + 0.02],
      0.9,
    )
    figure(
      s,
      [
        [214, 166, 180],
        [224, 160, 186],
        [240, 160, 198],
        [250, 160, 204],
        [257, 162, 204],
      ],
      764,
      310,
      158,
      287,
      [-2.45, top, stand + 0.02],
      0.6,
    )
    figure(
      s,
      [
        [29, 134, 146],
        [32, 129, 154],
        [45, 128, 162],
        [55, 124, 167],
        [73, 122, 171],
        [85, 126, 169],
        [92, 125, 171],
        [105, 121, 174],
        [120, 119, 175],
        [150, 120, 177],
        [180, 118, 182],
        [211, 117, 185],
        [213, 120, 182],
      ],
      764,
      310,
      158,
      287,
      [-2.45, top, stand],
      0.78,
    )
    figure(
      s,
      [
        [147, 75, 108],
        [150, 60, 115],
        [157, 45, 130],
        [165, 39, 136],
        [185, 36, 137],
        [205, 36, 137],
        [230, 40, 132],
        [260, 38, 130],
        [283, 40, 129],
        [287, 42, 128],
      ],
      1006,
      310,
      88,
      287,
      [2.45, top, stand],
      0.75,
    )
    figure(
      s,
      [
        [262, 100, 128],
        [283, 104, 126],
        [300, 109, 124],
        [317, 112, 118],
      ],
      1006,
      310,
      88,
      287,
      [2.45, top, stand + 0.155],
      0.7,
    )
    figure(
      s,
      [
        [29, 81, 92],
        [33, 75, 98],
        [48, 74, 98],
        [55, 78, 95],
        [60, 72, 102],
        [75, 64, 107],
        [87, 61, 109],
        [90, 68, 104],
        [110, 69, 102],
        [128, 72, 100],
        [143, 71, 105],
        [148, 71, 105],
      ],
      1006,
      310,
      88,
      287,
      [2.45, top, stand],
      0.72,
    )
    // The two on the sides are only seen in shade, from the edge of the plates.
    figure(
      s,
      [
        [62, 46, 68],
        [70, 40, 74],
        [84, 38, 74],
        [95, 26, 80],
        [130, 20, 80],
        [190, 18, 80],
        [222, 20, 80],
        [230, 32, 78],
        [250, 40, 76],
        [275, 34, 80],
        [297, 30, 80],
      ],
      764,
      310,
      50,
      297,
      [-half - 0.13, 2.55, front - 0.25],
      0.85,
    )
    figure(
      s,
      [
        [70, 166, 176],
        [78, 163, 178],
        [92, 164, 176],
        [100, 160, 180],
        [150, 158, 182],
        [200, 158, 182],
        [285, 156, 183],
        [297, 156, 183],
      ],
      1006,
      310,
      170,
      297,
      [half + 0.12, 2.55, front - 0.25],
      1.2,
      170,
    )
  }
  f.at(hearth.x, ground, hearth.z, 0, standing, 0, hearth.size)
  return s
}

// Hangs the pictures. The caller stands in the frame of the pavilion.
export function provencePictures() {
  // The stones are cast elsewhere, perhaps in a worker, so only the sheet is kept.
  const { points, uv, index } = provenceHearth(new Form())
  const all = new Sheet()
  all.points = points.map((v, i) => v * hearth.size + [hearth.x, ground, hearth.z][i % 3])
  all.uv = uv
  all.index = index
  // A flat piece of the sheet, facing +z.
  const flat = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z: number,
    u: number,
    v: number,
    w: number,
    h: number,
  ) =>
    all.face([
      [[x0, y0, z], u, v + h],
      [[x1, y0, z], u + w, v + h],
      [[x1, y1, z], u + w, v],
      [[x0, y1, z], u, v],
    ])
  // The last salon, from A45649S: the painting over its door, a relief on each
  // side of it, and the panel with small goods that shows through the opening.
  const { back } = provence.gallery
  flat(21.64, 25, 4.44, 5.58, back + 0.012, 764, 714, 294, 120)
  flat(21.2, 21.57, 2.28, 3, back + 0.05, 1062, 714, 41, 73)
  flat(25.145, 25.515, 2.27, 3.02, back + 0.05, 1110, 714, 32, 69)
  flat(22.4, 24.2, 1.3, 3.38, -8.38, 1044, 0, 132, 180)
  // The marble tablet by the gate names the competition. A46192S.
  flat(-11.0, -10.62, 1.02, 1.95, 0.036, 1150, 714, 74, 180)
  paper('provence-contes', all.points, all.uv, all.index, { tone: 0x9a938a })
}
