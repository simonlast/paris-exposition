// Glass ceiling of the hall in René Lalique's pavilion. A46182S was solved for
// its camera and the ceiling squared up: 32 plaster ribs meet over the middle of
// the room, with branches between them and pressed flowers in some of the panes.
// Everything out to 2 m from the middle was traced from the plate, half of one
// side, and mirrored as the plate shows it. Nearer the middle it is inferred.
//
// y is above the floor, the origin on the floor in the middle of the hall.
import * as T from 'three'
import { both } from '../kit.ts'
import { clamp, ease, fuse, painted, sheet, slab, type V3, sown } from '../southKit.ts'
import { cloud, mix, shade } from './plumet.ts'

export const half = 4.475
const top = 5.9
export const plaster = 0xdfd7c5

type Point = [number, number]
// Across: twentieths of a degree. Down: 1/1040 of the way from 4.7 m to 1.9 m,
// in the logarithm of the distance. 1018 is the middle of a wall.
const middle: Point[][] = [
  [
    [930, 60],
    [990, 110],
    [1022, 160],
    [1055, 240],
    [1078, 330],
    [1105, 390],
  ],
  [
    [1112, 60],
    [1045, 110],
    [1022, 160],
    [990, 250],
    [965, 330],
    [932, 430],
  ],
  [
    [925, 225],
    [985, 262],
    [1045, 310],
    [1100, 395],
  ],
  [
    [1112, 232],
    [1050, 255],
    [1010, 275],
    [985, 262],
  ],
  [
    [925, 465],
    [990, 505],
    [1060, 550],
    [1118, 575],
  ],
  [
    [990, 505],
    [1045, 470],
    [1115, 435],
  ],
  [
    [925, 645],
    [1005, 745],
    [1100, 885],
  ],
  [
    [1112, 640],
    [1035, 700],
    [1005, 745],
    [960, 810],
    [925, 875],
  ],
]
const side: Point[][] = [
  [
    [1135, 180],
    [1200, 125],
    [1260, 105],
    [1345, 92],
  ],
  [
    [1240, 0],
    [1215, 80],
    [1195, 170],
    [1175, 250],
    [1140, 335],
  ],
  [
    [1285, 100],
    [1270, 180],
    [1235, 260],
    [1190, 320],
    [1135, 390],
  ],
  [
    [1242, 262],
    [1290, 320],
    [1340, 380],
  ],
  [
    [1340, 365],
    [1280, 425],
    [1235, 490],
    [1190, 530],
    [1135, 580],
  ],
  [
    [1235, 490],
    [1270, 560],
    [1312, 625],
  ],
  [
    [1345, 575],
    [1290, 630],
    [1245, 700],
    [1200, 790],
    [1145, 890],
  ],
  [
    [1135, 748],
    [1210, 735],
    [1270, 725],
    [1345, 720],
  ],
  [
    [1355, 75],
    [1410, 70],
    [1468, 88],
  ],
  [
    [1515, 0],
    [1470, 85],
    [1445, 180],
    [1425, 262],
  ],
  [
    [1355, 325],
    [1400, 280],
    [1425, 262],
    [1445, 330],
    [1470, 410],
    [1490, 500],
    [1495, 600],
    [1495, 700],
    [1492, 780],
    [1482, 910],
  ],
  [
    [1445, 312],
    [1490, 258],
    [1560, 222],
  ],
  [
    [1358, 515],
    [1420, 455],
    [1455, 438],
    [1478, 448],
    [1520, 490],
    [1562, 520],
  ],
  [
    [1360, 640],
    [1440, 600],
    [1492, 588],
    [1562, 565],
  ],
  [
    [1360, 705],
    [1440, 705],
    [1494, 720],
  ],
  [
    [1562, 752],
    [1492, 778],
    [1440, 810],
    [1360, 875],
  ],
  [
    [1580, 150],
    [1605, 100],
    [1635, 45],
    [1680, 15],
    [1712, 20],
  ],
  [
    [1708, 0],
    [1720, 100],
    [1722, 200],
    [1715, 300],
    [1700, 400],
    [1690, 500],
    [1673, 670],
    [1676, 860],
  ],
  [
    [1580, 95],
    [1630, 210],
    [1665, 310],
    [1698, 400],
    [1730, 450],
    [1786, 530],
  ],
  [
    [1612, 208],
    [1660, 175],
    [1720, 155],
    [1788, 132],
  ],
  [
    [1722, 250],
    [1786, 312],
  ],
  [
    [1580, 525],
    [1640, 480],
    [1698, 440],
  ],
  [
    [1580, 712],
    [1660, 680],
    [1740, 660],
    [1788, 635],
  ],
]
const corner: Point[][] = [
  [
    [1880, 0],
    [1940, 60],
    [2010, 145],
  ],
  [
    [1806, 100],
    [1850, 145],
    [1920, 170],
    [2015, 210],
  ],
  [
    [1860, 0],
    [1862, 150],
    [1875, 250],
    [1890, 380],
    [1912, 480],
    [1945, 660],
    [1950, 870],
  ],
  [
    [2010, 175],
    [1945, 310],
    [1905, 410],
    [1860, 480],
    [1806, 555],
  ],
  [
    [1900, 420],
    [1945, 480],
    [2012, 550],
  ],
  [
    [1806, 325],
    [1880, 275],
  ],
  [
    [1806, 590],
    [1860, 650],
    [1930, 690],
    [2012, 690],
  ],
]
// Panes with a pressed flower: where, how wide and how deep.
const flowers: [number, number, number, number][] = [
  [1018, 40, 46, 36],
  [965, 182, 20, 32],
  [1066, 180, 20, 32],
  [1008, 612, 48, 48],
  [1218, 415, 38, 62],
  [1240, 835, 42, 60],
  [1430, 32, 36, 26],
  [1408, 195, 20, 58],
  [1512, 365, 26, 66],
  [1438, 520, 34, 34],
  [1440, 655, 32, 20],
  [1432, 775, 32, 26],
  [1682, 108, 26, 36],
  [1688, 262, 20, 50],
  [1636, 385, 30, 72],
  [1752, 390, 12, 56],
  [1930, 105, 28, 38],
  [1922, 270, 20, 50],
  [1864, 400, 16, 40],
  [1962, 445, 26, 40],
]
const turn = Math.PI / 180
const reach = Math.log(4.7 / 1.9) / 1040
const radius = (y: number) => 4.7 * Math.exp(-y * reach)
const angle = (x: number) => (x - 1018) * 0.05 * 0.9965 * turn
const edge = (a: number) => half / Math.cos(a)
// The ceiling lies flat over the room and rolls down in one curve to the walls,
// and on into the corners.
export const roll = (r: number) =>
  top -
  (r < half
    ? 0.42 * (Math.max(0, r - 3.6) / 0.875) ** 2
    : 0.42 + 0.5 * (1 - Math.exp(-(r - half) / 0.52)))

// A strand of plaster along a line, moulded round with a fillet at either side.
function strand(line: { a: number; r: number; w: number; h: number }[]) {
  const n = line.length - 1
  const at = (i: number): V3 => {
    const { a, r } = line[i]
    return [r * Math.sin(a), roll(r), r * Math.cos(a)]
  }
  const section: [number, number][] = [
    [-1, -0.05],
    [-0.9, 0.42],
    [-0.62, 0.55],
    [-0.52, 0.86],
    [-0.2, 1],
    [0.2, 1],
    [0.52, 0.86],
    [0.62, 0.55],
    [0.9, 0.42],
    [1, -0.05],
  ]
  return sheet(
    section.length - 1,
    n,
    (u, v) => {
      const i = Math.round(v * n),
        [s, k] = section[Math.round(u * (section.length - 1))]
      const p = at(i),
        q = at(Math.min(n, i + 1)),
        o = at(Math.max(0, i - 1))
      const dx = q[0] - o[0],
        dz = q[2] - o[2],
        d = Math.hypot(dx, dz) || 1
      const { w, h } = line[i]
      const x = p[0] - ((s * w) / 2) * (dz / d),
        z = p[2] + ((s * w) / 2) * (dx / d)
      return [clamp(x, -half, half), p[1] - k * h, clamp(z, -half, half)]
    },
    (x, y, z) =>
      shade(
        mix(0xcfc6b3, plaster, cloud(x * 2.1, z * 2.1)),
        0.7 + 0.3 * clamp((roll(Math.hypot(x, z)) - y) / 0.08),
      ),
    true,
  )
}
// The plate loses the last hand's breadth before the wall in shadow. A branch
// that ends there, clear of the ribs, runs on into the moulding.
function rooted(points: Point[]) {
  const line = [...points]
  for (const first of [true, false]) {
    const [p, q] = first ? [line[0], line[1]] : [line[line.length - 1], line[line.length - 2]]
    const a = angle(p[0]),
      far = edge(a),
      r = radius(p[1])
    const rib = Math.abs(((a / turn / 11.25 + 100) % 1) - 0.5) * 11.25 * turn * r
    if (r < far * 0.8 || r > far * 0.97 || rib < 0.13 || p[1] > q[1]) continue
    const y = -Math.log((far * 0.99) / 4.7) / reach
    const lean = clamp((p[0] - q[0]) / Math.max(1, q[1] - p[1]), -0.6, 0.6)
    const end: Point = [p[0] + lean * (p[1] - y), y]
    if (first) line.unshift(end)
    else line.push(end)
  }
  return line
}
// The plate hides some ends behind a rib. A branch that stops short runs on the
// way it was going, until it meets a rib or another branch.
function joined(line: Point[], all: Point[][]) {
  const pitch = 11.25 / (0.05 * 0.9965)
  const beside = ([x, y]: Point) => {
    const k = (x - 1018) / pitch - 0.5
    if (Math.abs(k - Math.round(k)) * pitch < 9) return true
    for (const other of all) {
      if (other[0][0] === lineX && other[0][1] === lineY) continue
      for (let i = 1; i < other.length; i++) {
        const [a, b] = [other[i - 1], other[i]]
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
        const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))
        if (Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy) < 7) return true
      }
    }
    return false
  }
  const [lineX, lineY] = line[0]
  const out = [...line]
  for (const first of [true, false]) {
    const [p, q] = first ? [out[0], out[1]] : [out[out.length - 1], out[out.length - 2]]
    const d = Math.hypot(p[0] - q[0], p[1] - q[1])
    const [dx, dy] = [(p[0] - q[0]) / d, (p[1] - q[1]) / d]
    for (let t = 0; t < 170; t += 3) {
      const at: Point = [p[0] + dx * t, p[1] + dy * t]
      if (!beside(at)) continue
      if (t) {
        if (first) out.unshift(at)
        else out.push(at)
      }
      break
    }
  }
  return out
}
const branch = (traced: Point[]) => {
  const points = rooted(traced)
  const curve = new T.CatmullRomCurve3(
    points.map(([x, y]) => new T.Vector3(x, y, 0)),
    false,
    'centripetal',
  )
  const n = 5 * (points.length - 1)
  return strand(
    Array.from({ length: n + 1 }, (_, i) => {
      const p = curve.getPoint(i / n)
      const a = angle(p.x),
        r = Math.min(radius(p.y), edge(a))
      // A branch spreads where it leaves a rib.
      const end = Math.min(i, n - i) / 5
      const w = r * 0.0215 * (1 + 0.55 * (1 - ease(0, 0.8, end)))
      return { a, r, w, h: 0.35 * w + 0.03 }
    }),
  )
}
// One side of the ceiling, a quarter turn wide.
export function ceilingBranches() {
  const parts: T.BufferGeometry[] = []
  const drawn = [
    ...middle.map((l) => [l, 1] as const),
    ...side.flatMap((l) => both.map((s) => [l, s] as const)),
    ...corner.map((l) => [l, 1] as const),
  ]
  const all = drawn.map(([l, s]) => l.map(([x, y]): Point => [s > 0 ? x : 2036 - x, y]))
  // The pattern repeats toward the middle, so a branch can end on the next row.
  const around = [0, 885, -885].flatMap((d) => all.map((l) => l.map(([x, y]): Point => [x, y + d])))
  for (const line of all.map((l) => joined(l, around))) {
    parts.push(branch(line))
    // Inferred: the pattern goes on, finer each time, to the boss in the middle.
    for (const d of [885, 1770]) parts.push(branch(line.map(([x, y]) => [x, y + d])))
  }
  for (let k = 0; k < 8; k++) {
    const a = (k - 3.5) * 11.25 * turn
    const n = 26,
      far = edge(a)
    parts.push(
      strand(
        Array.from({ length: n + 1 }, (_, i) => {
          const r = 0.62 * ((far * 0.955) / 0.62) ** (i / n)
          // Ribs sink into the moulding along the wall.
          const w = 0.054 * r + 0.012,
            sink = ease(far * 0.98, far * 0.8, r)
          return { a, r, w, h: (0.026 * r + 0.03) * (0.45 + 0.55 * sink) }
        }),
      ),
    )
    // Between two ribs the plaster runs down to the wall in a flat arch.
    if (k === 7) continue
    const b = a + 11.25 * turn
    // Its moulding bends out of one rib, runs along the wall and into the next.
    parts.push(
      strand(
        Array.from({ length: 33 }, (_, i) => {
          const s = -Math.cos((i / 32) * Math.PI),
            c = a + (b - a) * (0.5 + 0.5 * s)
          return { a: c, r: edge(c) * (1.004 - 0.16 * Math.abs(s) ** 9), w: 0.15, h: 0.11 }
        }),
      ),
    )
    const [from, to] = [edge(a) * Math.sin(a), edge(b) * Math.sin(b)]
    parts.push(
      sheet(
        14,
        5,
        (u, v) => {
          const x = from + (to - from) * u
          const sag = 0.09 * Math.sin(Math.PI * u) ** 0.7
          const y = roll(Math.hypot(x, half)) - sag
          const t = v * Math.PI * 0.5
          return [x, y + 0.02 - 0.1 * Math.cos(t), half - 0.09 * Math.sin(t)]
        },
        plaster,
        true,
      ),
    )
  }
  return fuse(...parts)
}
// The three mouldings that come down each side of a corner to the floor.
export function ceilingShafts() {
  const parts: T.BufferGeometry[] = []
  const paths: [number, Point[]][] = [
    [
      0.26,
      [
        [3.36, 0],
        [3.36, 2.4],
        [3.36, 4.35],
        [3.3, 4.8],
        [3.05, 5.1],
        [2.7, 5.2],
        [2.35, 5.22],
      ],
    ],
    [
      0.24,
      [
        [3.72, 0],
        [3.72, 2.4],
        [3.72, 4.5],
        [3.7, 4.95],
        [3.62, 5.2],
      ],
    ],
    [
      0.26,
      [
        [4.1, 0],
        [4.1, 2.4],
        [4.1, 4.6],
        [4.14, 5.05],
        [4.2, 5.3],
      ],
    ],
  ]
  for (const s of both)
    for (const [w, path] of paths) {
      const curve = new T.CatmullRomCurve3(
        path.map(([x, y]) => new T.Vector3(x, y, 0)),
        false,
        'centripetal',
      )
      const n = 40,
        m = 12
      parts.push(
        sheet(
          m,
          n,
          (u, v) => {
            const p = curve.getPoint(v),
              t = curve.getTangent(v)
            const a = Math.PI * (u - 0.5)
            // Round in the middle, with a quirk and a bead at both edges.
            const q = Math.abs(2 * u - 1)
            const out =
              q > 0.72 ? 0.035 * Math.sin(((1 - q) / 0.28) * Math.PI) : 0.02 + 0.095 * Math.cos(a) ** 0.8
            const o = (u - 0.5) * w
            return [s * (p.x + o * t.y), p.y - o * t.x, half - 0.005 - Math.max(0, out)]
          },
          (x, y) => shade(mix(0xcfc6b3, plaster, cloud(x * 3, y * 1.3)), 0.95),
          s > 0,
        ),
      )
    }
  return fuse(...parts)
}
// Blind plaster outside the glass, and the glazed field as one sheet each.
export function ceilingField() {
  return fuse(
    sheet(
      60,
      8,
      (u, v) => {
        const a = (u - 0.5) * 90 * turn,
          r = 4.36 + (edge(a) - 4.36) * v
        return [r * Math.sin(a), roll(r), r * Math.cos(a)]
      },
      (x, _y, z) => shade(mix(0xcfc6b3, plaster, cloud(x * 2, z * 2)), 0.88),
    ),
  )
}
export function ceilingBoss() {
  return painted(
    new T.SphereGeometry(0.66, 48, 12).scale(1, 0.16, 1).translate(0, top - 0.02, 0),
    plaster,
  )
}
// Panes lit by the day above them. Drawn at their own brightness.
export function ceilingPanes() {
  const glow = (x: number, z: number) => mix(0xa89e84, 0xc4b99c, cloud(x * 0.9 + 4, z * 0.9))
  const parts = [
    sheet(
      64,
      26,
      (u, v) => {
        const a = (u - 0.5) * 90 * turn,
          r = 0.6 + 3.8 * v
        return [r * Math.sin(a), roll(r) + 0.012, r * Math.cos(a)]
      },
      (x, _y, z) => glow(x, z),
    ),
  ]
  const petals: T.Matrix4[] = []
  const petal = new T.SphereGeometry(1, 7, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)
  const place = ([x, y, w, d]: [number, number, number, number], mirror: number, dy: number) => {
    const a0 = angle(x) * mirror,
      r0 = radius(y + dy)
    if (r0 > 4.36) return
    const W = w * 0.05 * turn * r0,
      D = d * reach * r0
    // Overlapping petals in rows, as in the plate, growing from one end.
    const rows = Math.max(3, Math.round(D / (0.045 * r0 * 0.28 + 0.028)))
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < 4; i++) {
        const t = ((i + (j % 2 ? 0.5 : 0)) / 3.5) * 2 - 1,
          q = ((j + 0.5) / rows) * 2 - 1
        if (t * t + q * q * 0.8 > 1.12) continue
        const X = r0 * Math.sin(a0) + (t * W * Math.cos(a0) + q * D * Math.sin(a0)) * 0.92,
          Z = r0 * Math.cos(a0) + (-t * W * Math.sin(a0) + q * D * Math.cos(a0)) * 0.92
        petals.push(
          new T.Matrix4()
            .makeRotationY(a0 + t * 0.5)
            .scale(new T.Vector3(W * 0.3, 0.018, (D / rows) * 1.05))
            .setPosition(X, roll(Math.hypot(X, Z)) + 0.008 - 0.004 * (j % 2), Z),
        )
      }
  }
  for (const f of flowers)
    for (const dy of [0, 885]) for (const s of f[0] > 1130 && f[0] < 1790 ? both : [1]) place(f, s, dy)
  parts.push(
    sown(petal, petals, (x, y, z) => {
      const deep = clamp((roll(Math.hypot(x, z)) + 0.008 - y) / 0.02)
      return mix(0x857048, 0xb9a274, ease(0, 0.9, deep))
    }),
  )
  const g = fuse(...parts)
  g.name = 'lit ceiling'
  return g
}
// A frame round the hall where the walls stop short of the mouldings.
export const lining = (x: number, y: number, z: number, w: number, h: number, d: number) =>
  slab(x, y, z, w, h, d, (px, py, pz) =>
    shade(mix(0xd3c5a4, plaster, cloud(px * 0.7 + pz, py * 0.6)), 1),
  )
