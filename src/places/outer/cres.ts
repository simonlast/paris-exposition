import { Vector3 } from 'three'
import { Form, letters, type XYZ } from '../cours/form.ts'
import { reveal, rect, wall, type P } from './alsace.ts'
import { shrub } from './shrub.ts'
import {
  attic,
  axis,
  back,
  door,
  doors,
  front,
  half,
  heights as h,
  terrace,
  tub,
  wedges,
  wing,
  yard,
  window as pane,
} from './cresPlan.ts'

// Georges Crès et Cie, publishers. The front follows the ministry's photograph 00158918 and A46181X,
// the door its photograph 00159407 with the ironwork of Schwartz. The curls at the top of the door
// are blurred there and only follow their run. The north half repeats the south one, as on the
// plan. Behind the glass stand plain books, as pale as in the photograph.
const cream = 0xe6dfcd
const shade = 0xdbd3bf
const slate = 0x3a3d42
const iron = 0x33312f

type Flat = [x: number, z: number]
export function cres() {
  const f = new Form(42)
  for (const [i, w] of wedges.entries()) wedge(f, i, w)
  for (const d of doors) bay(f, d.z, d.name)
  body(f)
  for (const s of [-1, 1]) side(f, s)
  rear(f)
  ground(f)
  return f
}

// An upright block over any outline that runs clockwise from above, closed at the top.
function prism(f: Form, line: Flat[], y0: number, y1: number) {
  const mid: Flat = [0, 0]
  for (const p of line) {
    mid[0] += p[0] / line.length
    mid[1] += p[1] / line.length
  }
  // The normal at a point, halfway between its two faces.
  const out = line.map((_, i) => {
    const [a, b] = [line[(i + line.length - 1) % line.length], line[(i + 1) % line.length]]
    return new Vector3(b[1] - a[1], 0, a[0] - b[0]).normalize()
  })
  line.forEach((a, i) => {
    const j = (i + 1) % line.length
    const b = line[j]
    const [p, q, r, s]: XYZ[] = [
      [b[0], y0, b[1]],
      [a[0], y0, a[1]],
      [a[0], y1, a[1]],
      [b[0], y1, b[1]],
    ]
    // Short faces belong to the rounded nose.
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05) {
      f.tri(p, q, r, [out[j], out[i], out[i]])
      f.tri(p, r, s, [out[j], out[i], out[j]])
    } else f.quad(p, q, r, s)
    f.tri([a[0], y1, a[1]], [mid[0], y1, mid[1]], [b[0], y1, b[1]])
  })
}
// The outline of a wedge, `o` wider all round. The nose is rounded on both sides.
function outline(w: (typeof wedges)[number], o: number, end: number): Flat[] {
  const [a, b] = [w.at - half - o, w.at + half + o]
  const r = 0.24 + o,
    x = w.nose - o
  // The sides run on to `end` along the slant.
  const t = Math.min(1, (end - w.nose - 0.24) / (front + 0.06 - w.nose))
  const out: Flat[] = [[end, b + (w.south + o - b) * t]]
  for (let i = 0; i <= 20; i++) {
    const t = (i / 20) * (Math.PI / 2)
    out.push([x + r - r * Math.sin(t), b - r + r * Math.cos(t)])
  }
  for (let i = 0; i <= 20; i++) {
    const t = (i / 20) * (Math.PI / 2)
    out.push([x + r - r * Math.cos(t), a + r - r * Math.sin(t)])
  }
  out.push([end, a + (w.north - o - a) * t])
  return out
}

function wedge(f: Form, k: number, w: (typeof wedges)[number]) {
  const [low, high] = h.frieze
  const end = front + 0.3
  const x0 = w.nose + 0.24
  // Slanted or straight sides. Local x runs to the right as one faces them.
  const faces = [
    { from: [x0, w.at + half] as Flat, to: [end, w.south] as Flat, glass: k < 2 },
    { from: [end, w.north] as Flat, to: [x0, w.at - half] as Flat, glass: k > 0 },
  ]
  for (const { from, to, glass } of faces) {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]]
    const long = Math.hypot(dx, dz)
    f.at(from[0], 0, from[1], (Math.atan2(dz, dx) * 180) / Math.PI, () => {
      const across = (x: number) => (Math.abs(x - from[0]) * long) / Math.abs(dx)
      const [p, q] = [across(pane.l), across(pane.r)].sort((a, b) => a - b)
      const hole = rect(p, pane.b, q, pane.t)
      f.use('plaster', cream)
      wall(f, rect(0, 0, long, h.wedge), 0, 0.12, glass ? [hole] : [])
      if (glass) showcase(f, p, q)
      frieze(f, 0.02, long, low, high)
      // Joints of the slabs, and the course at the sill.
      f.use('plaster', shade, 0.86)
      const joint = (a: number, b: number, y: number) =>
        f.box((a + b) / 2, y, 0.001, b - a, 0.008, 0.003)
      if (glass) {
        joint(0, p, pane.b - 0.03)
        joint(q, long, pane.b - 0.03)
        joint(0, p, pane.t)
        joint(q, long, pane.t)
        for (const x of [p, q]) f.box(x, pane.t, 0.001, 0.008, low - pane.t, 0.003)
      } else {
        for (const y of [0.6, 1.8, 3]) joint(0, long, y)
        for (const x of [long / 3, (2 * long) / 3]) f.box(x, 0, 0.001, 0.008, low, 0.003)
      }
      // The groove beside the nose.
      f.use('plaster', shade, 0.55)
      f.box(from[0] === x0 ? 0.03 : long - 0.03, 0.6, 0.001, 0.022, low - 0.62, 0.004)
    })
  }
  // The nose itself, on a dark foot, with a dark plaque in the frieze.
  const nose = (o: number) => outline(w, o, x0 + 0.02)
  f.use('plaster', cream)
  prism(f, nose(0), 0.6, h.wedge - 0.02)
  f.use('stone', slate, 1.15)
  prism(f, nose(0.012), 0, 0.64)
  f.use('stone', slate)
  f.at(w.nose, 0, w.at, 90, () => {
    f.box(0, low + 0.03, -0.012, 0.64, high - low - 0.06, 0.05, 0.004)
    // Upright ribs. The photographs show pale streaks here and no more.
    f.use('stone', 0x6d6e6d)
    for (const x of [-0.22, -0.11, 0, 0.11, 0.22])
      f.box(x, low + 0.09, 0.016, 0.034, high - low - 0.18, 0.014, 0.004)
  })
  // Fine flutes down the nose.
  f.use('plaster', shade, 0.9)
  f.at(w.nose, 0, w.at, 90, () => {
    for (let i = -2; i <= 2; i++) f.box(i * 0.09, 0.66, 0.001, 0.012, low - 0.74, 0.004)
  })
  // White courses above and below the frieze, and the plain cap.
  f.use('plaster', 0xf2ecdd)
  for (const y of [low - 0.045, high]) prism(f, outline(w, 0.018, end), y, y + 0.045)
  f.use('plaster', cream, 0.97)
  prism(f, outline(w, 0.006, attic.l + 0.05), high + 0.045, h.wedge)
}

// Two rows of zigzag in low relief, one inside the other, with blunt tips.
function frieze(f: Form, from: number, to: number, low: number, high: number) {
  f.use('plaster', shade, 0.8)
  f.box((from + to) / 2, low, 0.001, to - from, high - low, 0.006)
  const n = Math.max(2, Math.round((to - from) / 0.86)),
    w = (to - from) / n
  const t = 0.07
  const line = (points: P[], tone: number) => {
    f.use('plaster', cream, tone)
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]]
      f.bar([a[0], a[1], 0.012], [b[0], b[1], 0.012], t, 0.026)
    }
  }
  const [b0, t0] = [low + 0.05, high - 0.05]
  for (const [drop, tone] of [
    [0, 1.08],
    [0.19, 1.04],
  ]) {
    const top = t0 - drop
    const points: P[] = []
    for (let i = 0; i < n; i++) {
      const x = from + i * w,
        s = ((w / 2 - 0.05) * (top - b0)) / (t0 - b0)
      const c = x + w / 2
      points.push([c - 0.05 - s, b0], [c - 0.05, top], [c + 0.05, top], [c + 0.05 + s, b0])
    }
    line(points, tone)
  }
}

// A shop window sunk in the wall: metal frame, one shelf, books.
function showcase(f: Form, l: number, r: number) {
  const { b, t } = pane
  const deep = 0.42
  f.use('plaster', shade)
  reveal(f, rect(l, b, r, t), rect(l, b, r, t), 0, -0.12)
  f.use('metal', iron)
  for (const [x, y, w, k] of [
    [(l + r) / 2, b, r - l, 0.045],
    [(l + r) / 2, t - 0.045, r - l, 0.045],
  ])
    f.box(x, y, -0.06, w, k, 0.05)
  for (const x of [l + 0.02, r - 0.02]) f.box(x, b, -0.06, 0.04, t - b, 0.05)
  f.use('pane', 0x9aa8a8)
  f.quad([l, b, -0.07], [r, b, -0.07], [r, t, -0.07], [l, t, -0.07])
  // The case behind it.
  f.use('plaster', 0x5a5145)
  const z = -0.1 - deep
  f.quad([l, b, z], [r, b, z], [r, t, z], [l, t, z])
  f.quad([l, b, -0.09], [l, b, z], [l, t, z], [l, t, -0.09])
  f.quad([r, b, z], [r, b, -0.09], [r, t, -0.09], [r, t, z])
  f.quad([l, b + 0.02, -0.09], [r, b + 0.02, -0.09], [r, b + 0.02, z], [l, b + 0.02, z])
  f.paint(0x37322b)
  f.quad([l, t, z], [r, t, z], [r, t, -0.09], [l, t, -0.09])
  const shelf = 1.3
  f.use('wood', 0x6b5a44)
  f.box((l + r) / 2, shelf, -0.33, r - l, 0.03, 0.32)
  const covers = [0xe9e2cf, 0xddd3ba, 0xeee9dc, 0xd9cdb1, 0xc9b48c]
  const book = (x: number, y: number, w: number, k: number, turn: number, lean = -0.24) => {
    const paint = covers[Math.floor(f.random() * covers.length)]
    f.at(
      x,
      y,
      -0.33,
      turn,
      () => {
        f.use('plaster', paint)
        f.box(0, 0, 0, w, k, 0.022, 0.002)
        f.use('plaster', 0x4c443a)
        f.box(0, k * 0.72, 0.0115, w * 0.6, 0.012, 0.002)
        f.box(0, k * 0.62, 0.0115, w * 0.4, 0.007, 0.002)
        f.box(0, k * 0.16, 0.0115, w * 0.3, 0.006, 0.002)
      },
      lean,
    )
  }
  const n = 4
  for (let i = 0; i < n; i++) {
    const x = l + ((i + 0.5) * (r - l)) / n
    book(x, shelf + 0.03, 0.2 + 0.03 * f.random(), 0.27 + 0.05 * f.random(), 20 * (f.random() - 0.5))
    book(
      x + 0.04 * (f.random() - 0.5),
      b + 0.02,
      0.22 + 0.05 * f.random(),
      0.3 + 0.06 * f.random(),
      20 * (f.random() - 0.5),
    )
  }
}

// The wall between two wedges, with its door and the oval over it. Pixels of 00159407, eight
// to one, become metres here: the opening is 1.5 m wide.
const px = (x: number, y: number): P => [(x - 377) * 0.002256, door.b + (1635 - y) * 0.002155]
const curves: { w: number; line: [number, number][] }[] = [
  // Trunk and limbs.
  {
    w: 0.026,
    line: [
      [372, 1590],
      [375, 1450],
      [385, 1250],
      [368, 1120],
      [372, 1000],
      [365, 860],
      [360, 560],
    ],
  },
  {
    w: 0.017,
    line: [
      [372, 1000],
      [300, 985],
      [235, 945],
      [195, 890],
      [160, 800],
      [185, 700],
    ],
  },
  {
    w: 0.017,
    line: [
      [372, 985],
      [450, 955],
      [520, 915],
      [560, 870],
      [590, 780],
      [560, 700],
    ],
  },
  {
    w: 0.011,
    line: [
      [372, 900],
      [320, 840],
      [250, 800],
      [200, 830],
    ],
  },
  {
    w: 0.011,
    line: [
      [380, 880],
      [440, 830],
      [500, 800],
      [555, 830],
    ],
  },
  // The large scrolls.
  {
    w: 0.013,
    line: [
      [60, 1060],
      [90, 1020],
      [140, 1005],
      [200, 1030],
      [235, 1075],
      [225, 1110],
    ],
  },
  {
    w: 0.014,
    line: [
      [230, 1065],
      [280, 1010],
      [345, 1000],
      [430, 1005],
      [490, 1040],
      [530, 1100],
      [545, 1125],
    ],
  },
  {
    w: 0.014,
    line: [
      [245, 1060],
      [290, 1095],
      [315, 1150],
      [300, 1210],
      [250, 1245],
      [190, 1240],
      [150, 1205],
      [150, 1160],
      [185, 1138],
      [230, 1145],
      [252, 1172],
    ],
  },
  {
    w: 0.013,
    line: [
      [500, 950],
      [530, 1010],
      [545, 1080],
      [540, 1120],
    ],
  },
  {
    w: 0.013,
    line: [
      [485, 945],
      [560, 960],
      [610, 1000],
      [590, 1070],
      [545, 1125],
    ],
  },
  {
    w: 0.014,
    line: [
      [596, 1165],
      [580, 1135],
      [535, 1128],
      [492, 1160],
      [488, 1205],
      [520, 1238],
      [560, 1240],
      [590, 1222],
    ],
  },
  {
    w: 0.013,
    line: [
      [620, 1055],
      [665, 1110],
      [688, 1180],
      [665, 1250],
      [610, 1310],
      [530, 1350],
      [400, 1372],
    ],
  },
  {
    w: 0.012,
    line: [
      [545, 1135],
      [550, 1210],
      [530, 1290],
      [470, 1340],
      [400, 1342],
    ],
  },
  {
    w: 0.012,
    line: [
      [430, 1215],
      [465, 1230],
      [470, 1262],
      [440, 1290],
      [398, 1302],
    ],
  },
  {
    w: 0.012,
    line: [
      [398, 1302],
      [470, 1275],
      [515, 1240],
    ],
  },
  {
    w: 0.012,
    line: [
      [640, 1330],
      [580, 1365],
      [500, 1385],
      [400, 1392],
    ],
  },
]
// Bars like water on the left leaf, and the short ones at the foot.
const waves = [
  [1205, 65, 145],
  [1252, 62, 215],
  [1290, 62, 345],
  [1318, 62, 345],
  [1350, 62, 345],
  [1382, 62, 345],
  [1422, 62, 345],
  [1422, 400, 690],
  [1458, 62, 690],
  [1550, 62, 690],
  [1588, 62, 690],
]

function smooth(line: P[], z: number): XYZ[] {
  const out: XYZ[] = []
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b, c, d] = [
      line[Math.max(0, i - 1)],
      line[i],
      line[i + 1],
      line[Math.min(line.length - 1, i + 2)],
    ]
    for (let k = 0; k < 5; k++) {
      const t = k / 5
      const q = (e: 0 | 1) =>
        0.5 *
        (2 * b[e] +
          (c[e] - a[e]) * t +
          (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t +
          (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3)
      out.push([q(0), q(1), z])
    }
  }
  const e = line[line.length - 1]
  out.push([e[0], e[1], z])
  return out
}

function bay(f: Form, z: number, name: string) {
  const [w0, w1] = z < axis ? [wedges[0].south, wedges[1].north] : [wedges[1].south, wedges[2].north]
  const [y0, y1] = [2.86, 3.54]
  f.at(front, 0, z, 90, () => {
    const oval = Array.from({ length: 48 }, (_, i): P => {
      const a = (i / 48) * 2 * Math.PI
      return [0.75 * Math.cos(a), (y0 + y1) / 2 + ((y1 - y0) / 2) * Math.sin(a)]
    })
    const hole = rect(-door.half, door.b, door.half, door.t)
    f.use('plaster', cream)
    wall(f, rect(w0 - z - 0.05, 0, w1 - z + 0.05, h.bay), 0, 0.3, [hole, oval])
    // A course under the flat roof, and the slab of the doorway a little proud of the wall.
    f.use('plaster', shade)
    f.box((w0 + w1) / 2 - z, h.bay - 0.02, -0.12, w1 - w0, 0.05, 0.34, 0.006)
    f.use('plaster', shade, 0.86)
    for (const y of [0.62, 1.4, 2.62, 4.05])
      for (const s of [-1, 1])
        f.box((s * (0.75 + (w1 - w0) / 2)) / 2, y, 0.001, (w1 - w0) / 2 - 0.75, 0.008, 0.003)
    for (const x of [-0.9, 0.9]) f.box(x, door.b, 0.001, 0.008, 4.05 - door.b, 0.003)
    // The ring of the oval, its glass and the monogram.
    f.use('metal', iron)
    const ring = (k: number, d: number): XYZ[] =>
      [...oval, oval[0]].map(([x, y]) => [
        x * k,
        (y0 + y1) / 2 + (y - (y0 + y1) / 2) * (k - (1 - k) * 0.9),
        d,
      ])
    f.tube(ring(0.99, 0.01), 0.035, 8)
    f.tube(ring(0.94, -0.07), 0.018, 6)
    const o = (x: number, y: number): P => [(x - 368) * 0.0022, (y0 + y1) / 2 - (y - 225) * 0.00225]
    const mono: [number, number][][] = [
      [
        [222, 232],
        [240, 236],
        [250, 215],
        [230, 195],
        [195, 195],
        [160, 220],
        [152, 265],
        [175, 310],
        [220, 332],
        [265, 310],
        [298, 260],
        [300, 200],
        [285, 178],
      ],
      [
        [330, 178],
        [355, 200],
        [345, 250],
        [326, 300],
        [340, 340],
        [375, 335],
        [400, 300],
      ],
      [
        [470, 178],
        [420, 190],
        [390, 235],
        [395, 290],
        [430, 335],
        [480, 335],
        [520, 290],
        [540, 235],
        [520, 200],
      ],
      [
        [405, 320],
        [450, 270],
        [475, 240],
      ],
      [
        [505, 185],
        [560, 215],
        [580, 255],
      ],
      [
        [95, 240],
        [120, 235],
        [125, 262],
        [105, 270],
        [90, 252],
      ],
      [
        [590, 240],
        [610, 232],
        [618, 250],
        [600, 258],
        [540, 268],
        [500, 320],
      ],
      [
        [80, 275],
        [150, 330],
        [260, 358],
        [420, 362],
        [560, 330],
        [650, 280],
      ],
    ]
    for (const m of mono)
      f.tube(
        smooth(
          m.map(([x, y]) => o(x, y)),
          -0.06,
        ),
        0.011,
        6,
      )
    f.use('pane', 0x9aa8a8)
    for (let i = 0; i < 48; i++) {
      const [a, b] = [oval[i], oval[(i + 1) % 48]]
      f.tri([0, (y0 + y1) / 2, -0.12], [a[0], a[1], -0.12], [b[0], b[1], -0.12])
    }
    f.use('plaster', 0x2e2a25)
    f.quad(
      [-0.85, y0 - 0.1, -0.5],
      [0.85, y0 - 0.1, -0.5],
      [0.85, y1 + 0.1, -0.5],
      [-0.85, y1 + 0.1, -0.5],
    )
    gate(f)
    if (name) {
      f.use('plaster', 0x24221f)
      for (const s of [-1, 1]) letters(f, name, s * 1.12 - 0, 1.52, 0.004, 0.33, 0.15, 0.022, 0.006)
    }
  })
}

// Two leaves of wrought iron over dark glass.
function gate(f: Form) {
  const { half: w, b, t } = door
  f.use('plaster', shade, 0.8)
  reveal(f, rect(-w, b, w, t), rect(-w, b, w, t), 0, -0.3)
  f.use('plaster', 0x211e1a)
  f.quad([-w, b, -0.34], [w, b, -0.34], [w, t, -0.34], [-w, t, -0.34])
  f.use('pane', 0x9aa8a8)
  f.quad([-w, b, -0.16], [w, b, -0.16], [w, t, -0.16], [-w, t, -0.16])
  const z = -0.1
  f.use('metal', iron)
  for (const x of [-w + 0.02, w - 0.02]) f.box(x, b, z, 0.045, t - b, 0.05)
  f.box(0, t - 0.05, z, 2 * w, 0.05, 0.06)
  f.box(0, b, z, 2 * w, 0.1, 0.05)
  f.box(0, b, z - 0.02, 0.02, t - b, 0.03)
  f.use('metal', 0x5b564e)
  for (const { w: r, line } of curves)
    f.tube(
      smooth(
        line.map(([x, y]) => px(x, y)),
        z + 0.02,
      ),
      r,
      7,
    )
  for (const [y, l, r] of waves) {
    const [p, q] = [px(l, y), px(r, y)]
    f.tube(
      [
        [p[0], p[1], z + 0.01],
        [(p[0] + q[0]) / 2, p[1] + 0.006, z + 0.01],
        [q[0], q[1], z + 0.01],
      ],
      0.008,
      6,
    )
  }
  for (let x = 75; x < 690; x += 22) {
    if (x > 335 && x < 405) continue
    const [p, q] = [px(x, 1462), px(x, 1548)]
    f.box(p[0], q[1], z + 0.01, 0.014, p[1] - q[1], 0.014)
  }
  // The crown of the tree: small curls with leaves at their tips.
  for (let i = 0; i < 120; i++) {
    const u = (i * 0.618034) % 1,
      v = ((i * 0.754878) % 1) ** 0.9
    const x = 60 + 630 * u,
      y = 560 + 330 * v
    // Open under the crown, on both sides of the trunk.
    if (Math.abs(x - 365) < 175 && y > 740 && y < 960) continue
    if (y > 800 && x > 110 && x < 620 && f.random() < 0.6) continue
    const [cx, cy] = px(x, y)
    const s = f.random() < 0.5 ? -1 : 1,
      e = f.random() * 2 * Math.PI,
      r = 0.035 + 0.03 * f.random()
    f.use('metal', 0x5b564e, f.vary(0.12))
    f.tube(
      Array.from({ length: 11 }, (_, k): XYZ => {
        const a = e + s * k * 0.52,
          q = r * (1 - k * 0.075)
        return [
          Math.max(-w + 0.04, Math.min(w - 0.04, cx + q * Math.cos(a))),
          Math.min(t - 0.06, cy + q * Math.sin(a)),
          z + 0.02 + 0.008 * Math.sin(k),
        ]
      }),
      0.0065,
      5,
    )
    if (i % 3 === 0) {
      f.use('metal', 0x8a806a)
      f.box(cx, cy - 0.012, z + 0.03, 0.026, 0.026, 0.008, 0.003)
    }
  }
}

// The hall over the shop, its lower neighbour at the back and the flat roofs between.
function body(f: Form) {
  const { l, r, half: d } = attic
  const mid = (l + r) / 2
  f.use('plaster', cream)
  f.box(mid, 4, axis, r - l, h.attic - 4.02, 2 * d, 0.012)
  // A parapet round a sunk roof with a low skylight.
  for (const s of [-1, 1]) {
    f.box(mid, h.attic - 0.03, axis + s * (d - 0.16), r - l, 0.16, 0.32, 0.01)
    f.box(s < 0 ? l + 0.16 : r - 0.16, h.attic - 0.03, axis, 0.32, 0.158, 2 * d - 0.64, 0.01)
  }
  const sky = { l: l + 0.9, r: r - 0.9, d: d - 0.9 }
  f.use('metal', 0x8b8f8c)
  f.box((sky.l + sky.r) / 2, h.attic, axis, sky.r - sky.l, 0.2, 2 * sky.d)
  const [y, top] = [h.attic + 0.2, h.attic + 0.5]
  const ridge = [axis - sky.d + 0.9, axis + sky.d - 0.9]
  f.use('glass', 0xaab4b0)
  f.quad([sky.l, y, axis - sky.d], [sky.l, y, axis + sky.d], [mid, top, ridge[1]], [mid, top, ridge[0]])
  f.quad([sky.r, y, axis + sky.d], [sky.r, y, axis - sky.d], [mid, top, ridge[0]], [mid, top, ridge[1]])
  f.tri([sky.l, y, axis + sky.d], [sky.r, y, axis + sky.d], [mid, top, ridge[1]])
  f.tri([sky.r, y, axis - sky.d], [sky.l, y, axis - sky.d], [mid, top, ridge[0]])
  f.use('metal', 0x777b78)
  for (let z = ridge[0]; z <= ridge[1] + 0.01; z += 0.52)
    for (const x of [sky.l, sky.r]) f.bar([x, y + 0.012, z], [mid, top + 0.012, z], 0.03)
  f.bar([mid, top + 0.015, ridge[0]], [mid, top + 0.015, ridge[1]], 0.06, 0.04)
  // One low step at its back (00158918), then the room behind, lower and shut.
  f.use('plaster', cream)
  f.box(r + 0.3, 4, axis, 0.62, h.step - 4, 2 * d - 0.02, 0.012)
  f.use('plaster', cream, 0.98)
  f.box((r + back.r) / 2, 0, axis, back.r - r, h.back, 2 * back.half, 0.012)
  f.use('plaster', shade)
  f.box((r + back.r) / 2 + 0.02, h.back, axis, back.r - r + 0.1, 0.07, 2 * back.half + 0.08, 0.01)
  f.use('stone', 0xa9a294)
  f.box(back.r - 0.1, 0, axis, 0.24, 0.32, 2 * back.half + 0.04, 0.008)
}

// One of the two wings: a wall that slopes to the garden, with rooflights between solid cheeks.
function side(f: Form, s: number) {
  const { l, r, far, near } = wing
  const at = (x: number, y: number, v: number): XYZ => [x, y, axis + s * v]
  const quad = (a: XYZ, b: XYZ, c: XYZ, d: XYZ) => (s > 0 ? f.quad(a, b, c, d) : f.quad(d, c, b, a))
  const section: [number, number][] = [
    [near - 0.9, 0],
    [far, 0],
    [far, h.eave],
    [h.slope, h.wing],
    [near - 0.9, h.wing],
  ]
  f.use('plaster', cream)
  // Cheeks at both ends stand .16 over the glass.
  for (const [a, b] of [
    [l, l + 0.45],
    [r - 0.45, r],
  ]) {
    const up = (p: [number, number], k: number): [number, number] =>
      p[1] > 1 && p[0] > h.slope - 0.01 ? [p[0], p[1] + k] : p
    const line = section.map((p) => up(p, 0.16))
    const face = (x: number, out: number) => {
      const c = line.map(([v, y]) => at(x, y, v))
      for (let i = 1; i < c.length - 1; i++)
        out * s > 0 ? f.tri(c[0], c[i + 1], c[i]) : f.tri(c[0], c[i], c[i + 1])
    }
    face(a, 1)
    face(b, -1)
    for (let i = 1; i < 4; i++)
      quad(
        at(a, line[i][1], line[i][0]),
        at(b, line[i][1], line[i][0]),
        at(b, line[i + 1][1], line[i + 1][0]),
        at(a, line[i + 1][1], line[i + 1][0]),
      )
  }
  // The garden wall, with a course at the sill of the glass.
  quad(
    at(l, 0, far - 0.004),
    at(r, 0, far - 0.004),
    at(r, h.eave, far - 0.004),
    at(l, h.eave, far - 0.004),
  )
  f.use('plaster', shade)
  f.box((l + r) / 2, h.eave - 0.05, axis + s * (far - 0.02), r - l - 0.9, 0.09, 0.14, 0.008)
  f.use('stone', 0xa9a294)
  f.box((l + r) / 2, 0, axis + s * (far - 0.07), r - l + 0.02, 0.3, 0.18, 0.008)
  // Glass on eight bays of iron bars.
  const [x0, x1] = [l + 0.45, r - 0.45]
  f.use('glass', 0x9fb0b2)
  quad(
    at(x0, h.eave + 0.03, far - 0.04),
    at(x1, h.eave + 0.03, far - 0.04),
    at(x1, h.wing - 0.02, h.slope),
    at(x0, h.wing - 0.02, h.slope),
  )
  f.use('metal', 0xd5d0c2)
  for (let i = 0; i <= 16; i++) {
    const x = x0 + ((x1 - x0) * i) / 16
    f.bar(at(x, h.eave + 0.06, far - 0.03), at(x, h.wing + 0.02, h.slope), i % 2 ? 0.03 : 0.055, 0.05)
  }
  // Flat roof as far as the hall, and the box hedge that shows over the wing.
  f.use('stone', 0xb7b0a1)
  f.box(
    (l + r) / 2,
    h.flat - 0.25,
    axis + s * ((attic.half + h.slope) / 2),
    r - l,
    0.25,
    h.slope - attic.half + 0.02,
  )
  f.use('plaster', cream)
  f.box((l + r) / 2, h.wing, axis + s * (h.slope - 0.08), r - l, 0.2, 0.16, 0.008)
  for (let i = 0; i < 6; i++)
    shrub(f, {
      x: l + 0.75 + i * 0.98,
      z: axis + s * (h.slope - 0.42),
      y: h.flat - 0.05,
      rx: 0.56,
      rz: 0.26,
      h: 0.62 + 0.05 * f.random(),
      square: 5,
      crown: 0.16,
      leaf: 0.05,
      density: 620,
    })
  // The porch at the back, cut off at the corner, with its door shut. A45532S shows the stepped
  // wall standing back on its roof.
  const [a, b, c, d]: Flat[] = [
    [r, 6.75],
    [21.6, 6.75],
    [23.1, 5.2],
    [23.1, back.half - 0.1],
  ]
  const top = h.porch
  f.use('plaster', cream)
  const run = (p: Flat, q: Flat) =>
    quad(at(p[0], 0, p[1]), at(q[0], 0, q[1]), at(q[0], top, q[1]), at(p[0], top, p[1]))
  run(a, b)
  run(b, c)
  run(c, d)
  quad(
    at(a[0], top, a[1]),
    at(b[0], top, b[1]),
    at(b[0], top, back.half - 0.1),
    at(a[0], top, back.half - 0.1),
  )
  quad(at(b[0], top, b[1]), at(c[0], top, c[1]), at(d[0], top, d[1]), at(b[0], top, back.half - 0.1))
  const [mx, mz] = [(b[0] + c[0]) / 2, axis + (s * (b[1] + c[1])) / 2]
  f.at(mx, 0, mz, s > 0 ? -46 : -134, () => {
    f.use('plaster', shade)
    f.box(0, 0, 0.01, 1.2, 2.55, 0.05, 0.006)
    f.use('wood', 0x4a4a44)
    f.box(0, 0.12, 0.035, 0.98, 2.3, 0.05, 0.006)
    f.use('wood', 0x54544d)
    for (const y of [0.25, 1.3]) f.box(0, y, 0.062, 0.74, 0.92, 0.02, 0.01)
    f.use('stone', 0xb7b0a1)
    f.box(0, 0, 0.32, 1.4, 0.12, 0.6, 0.012)
  })
}

// The stepped wall behind the shop with its flowers, and the low wall round the lawn.
function rear(f: Form) {
  const { l, r, half: d, low, steps } = terrace
  f.use('plaster', cream)
  f.box(r - 0.14, 0, axis, 0.28, low, 2 * d, 0.012)
  for (const s of [-1, 1])
    f.box((l + r) / 2 - 0.14, 0, axis + s * (d - 0.14), r - l - 0.28, low, 0.28, 0.012)
  steps.forEach(([wide, top], i) => {
    const from = i ? steps[i - 1][1] : low - 0.02
    f.box(terrace.in - 0.14, from, axis, 0.28, top - from, 2 * wide, 0.012)
  })
  f.use('stone', 0x4b4034)
  f.box((l + r) / 2, low - 0.3, axis, r - l - 0.5, 0.2, 2 * d - 0.5)
  const { mid, bay, thick, half: e } = yard
  f.use('plaster', cream, 0.97)
  for (const x of [yard.l, yard.r]) f.box(x, 0, axis, thick, yard.h, 2 * e + thick, 0.012)
  for (const s of [-1, 1]) {
    for (const [a, b] of [
      [yard.l + thick / 2, mid - bay + thick / 2],
      [mid + bay - thick / 2, yard.r - thick / 2],
    ])
      f.box((a + b) / 2, 0, axis + s * e, b - a, yard.h, thick, 0.012)
    const at = (radius: number, k: number, y: number): XYZ => {
      const a = (Math.PI * (s > 0 ? k : 24 - k)) / 24
      return [mid + radius * Math.cos(a), y, axis + s * (e + radius * Math.sin(a))]
    }
    const [near, far] = [bay - thick / 2, bay + thick / 2]
    for (let k = 0; k < 24; k++) {
      f.quad(at(far, k + 1, 0), at(far, k, 0), at(far, k, yard.h), at(far, k + 1, yard.h))
      f.quad(at(near, k, 0), at(near, k + 1, 0), at(near, k + 1, yard.h), at(near, k, yard.h))
      f.quad(at(far, k + 1, yard.h), at(far, k, yard.h), at(near, k, yard.h), at(near, k + 1, yard.h))
    }
  }
}

// Pavement before the doors, a step, and round tubs of flowers under the noses.
function ground(f: Form) {
  for (let k = 0; k < 2; k++) {
    const [z0, z1] = [wedges[k].at + 0.25, wedges[k + 1].at - 0.25]
    f.use('stone', 0xcac4b5)
    f.box((11.6 + front) / 2, -0.05, (z0 + z1) / 2, front - 11.6, 0.095, z1 - z0, 0.008)
    f.use('stone', 0xd8d2c3)
    f.box(front - 0.2, 0, doors[k].z, 0.44, 0.13, 2.05, 0.01)
  }
  for (const w of wedges) {
    const x = w.nose + 0.3
    f.use('stone', 0xc4bdac)
    f.lathe(
      x,
      w.at,
      [
        [0, tub],
        [0.2, tub],
        [0.215, tub - 0.03],
        [0.215, tub - 0.12],
        [0.12, tub - 0.13],
      ],
      8,
    )
    f.use('stone', 0x4b4034)
    f.lathe(
      x,
      w.at,
      [
        [0.14, tub - 0.12],
        [0.15, 0],
      ],
      8,
    )
  }
}
