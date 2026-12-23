import * as T from 'three'
import type { XYZ } from '../cours/form.ts'
import { along, run, type Point } from '../italy/mould.ts'
import { level } from './plan.ts'
import { tone, type Mason } from './parts.ts'

// The ground floor of the Petit Palais, where a visitor stands beside it.
// Heights and joints are measured on the square-on view of the wings in
// Girault's album (page 34 of the scan) and on Guérinet's plates 6 and 19.
const sides = [-1, 1] as const
type Spot = [x: number, y: number]

// Middles of the channels between the courses.
export const channels = [1.366, 1.768, 2.172, 2.576, 2.98, 3.38, 3.783]
const cut = 0.035
const bevel = 0.03
const half = 0.01
// The same courses as a section, for walls that bend.
export const coursed: Point[] = [
  [0, level.plinth],
  ...channels.flatMap((y): Point[] => [
    [0, y - half - bevel],
    [-cut, y - half],
    [-cut, y + half],
    [0, y + half + bevel],
  ]),
  [0, level.string],
]

// One stone: a flat face with bevelled arrises, `z` the plane of the face.
// Corners run anticlockwise. Edges that meet the next stone flush are `flat`.
export function stone(
  f: Mason,
  corners: Spot[],
  z: number,
  flat: (a: Spot, b: Spot) => boolean = () => false,
) {
  const n = corners.length
  const edge = corners.map((a, i) => {
    const b = corners[(i + 1) % n]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    // Inwards from each edge.
    const [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
    return { nx, ny, inset: flat(a, b) ? 0 : bevel }
  })
  const inner = corners.map(([x, y], i): Spot => {
    const p = edge[(i + n - 1) % n],
      q = edge[i]
    const det = p.nx * q.ny - p.ny * q.nx
    if (Math.abs(det) < 0.02) return [x + q.nx * q.inset, y + q.ny * q.inset]
    return [x + (p.inset * q.ny - q.inset * p.ny) / det, y + (q.inset * p.nx - p.inset * q.nx) / det]
  })
  const faces = T.ShapeUtils.triangulateShape(
    inner.map(([x, y]) => new T.Vector2(x, y)),
    [],
  )
  const front = new T.Vector3(0, 0, 1)
  for (const [a, b, c] of faces)
    f.tri([...inner[a], z], [...inner[b], z], [...inner[c], z], [front, front, front])
  for (let i = 0; i < n; i++) {
    if (!edge[i].inset) continue
    const j = (i + 1) % n
    f.quad([...corners[i], z - cut], [...corners[j], z - cut], [...inner[j], z], [...inner[i], z])
  }
}
const ledge = (y: number) => (a: Spot, b: Spot) => a[1] === y && b[1] === y
// The bottoms of the channels.
const back = (f: Mason, l: number, b: number, r: number, t: number, z: number) =>
  f.quad([l, b, z - cut], [r, b, z - cut], [r, t, z - cut], [l, t, z - cut])

// Square-headed lights of the wings, `middles` from left to right.
const light = { frame: 0.805, half: 0.715, sill: 1.58, head: 3.36, lintel: 3.49 }
const key = { low: 0.178, high: 0.22 }
export function wingBasement(
  f: Mason,
  l: number,
  r: number,
  middles: number[],
  z: number,
  sash: (outline: number[][], z: number) => void,
) {
  const top = level.string
  const [mitreX, mitreY] = [0.86, channels[6]]
  const splay = (x: number, dx: number, y: number) =>
    x + (dx * (y - light.lintel)) / (top - light.lintel)
  const ends = [undefined, ...middles, undefined]
  f.use('stone', tone.wall)
  for (let i = 1; i < ends.length; i++) {
    const [p, q] = [ends[i - 1], ends[i]]
    const [a, b] = [p === undefined ? l : p + light.frame, q === undefined ? r : q - light.frame]
    const free = (x: number) => (x === l && p === undefined) || (x === r && q === undefined)
    const flat = (u: Spot, v: Spot) =>
      (u[0] === v[0] && free(u[0])) || (u[1] === v[1] && (u[1] === level.plinth || u[1] === top))
    back(f, a, level.plinth, b, top, z)
    const rows = [level.plinth, ...channels.slice(0, 6)]
    for (let k = 0; k < rows.length - 1; k++) {
      const [y0, y1] = [k ? rows[k] + half : rows[0], rows[k + 1] - half]
      stone(
        f,
        [
          [a, y0],
          [b, y0],
          [b, y1],
          [a, y1],
        ],
        z,
        flat,
      )
    }
    // The last channel turns down along the lintel.
    const [y0, y1] = [channels[5] + half, mitreY - half]
    const slope = (mitreX - 0.77) / (mitreY - light.lintel)
    const at = (y: number) => 0.77 + slope * (y - light.lintel)
    const [c, d] = [p === undefined ? l : p + at(y1) + 0.012, q === undefined ? r : q - at(y1) - 0.012]
    stone(
      f,
      [
        [a, y0],
        [b, y0],
        [b, light.lintel - 0.02],
        [d, y1],
        [c, y1],
        [a, light.lintel - 0.02],
      ].filter(([x, y], j) => !(y === light.lintel - 0.02 && free(x)) || j < 0) as Spot[],
      z,
      flat,
    )
    const over: Spot[] = []
    if (p === undefined) over.push([l, mitreY + half])
    else
      over.push(
        [p + splay(0.485, 0.09, light.lintel), light.lintel],
        [p + 0.77 - 0.01, light.lintel],
        [p + at(mitreY + half) - 0.01, mitreY + half],
      )
    if (q === undefined) over.push([r, mitreY + half])
    else
      over.push(
        [q - at(mitreY + half) + 0.01, mitreY + half],
        [q - 0.77 + 0.01, light.lintel],
        [q - splay(0.485, 0.09, light.lintel), light.lintel],
      )
    over.push(
      q === undefined ? [r, top] : [q - splay(0.485, 0.09, top), top],
      p === undefined ? [l, top] : [p + splay(0.485, 0.09, top), top],
    )
    stone(f, over, z, flat)
  }
  for (const x of middles)
    f.at(x, 0, 0, 0, () => {
      f.use('stone', tone.wall)
      back(f, -light.frame, light.lintel - 0.01, light.frame, top, z)
      for (const s of sides) {
        const line: Spot[] = [
          [s * (key.low + 0.02), light.lintel],
          [s * 0.465, light.lintel],
          [s * splay(0.465, 0.09, top), top],
          [s * (key.high + 0.02), top],
        ]
        stone(f, s > 0 ? line : line.reverse(), z, ledge(top))
      }
      // A plain margin round the light, down to the plinth.
      const m = z - cut
      const [a, b] = [light.frame, light.half]
      f.quad([-a, level.plinth, m], [a, level.plinth, m], [a, light.sill, m], [-a, light.sill, m])
      f.quad([-a, light.head, m], [a, light.head, m], [a, light.lintel, m], [-a, light.lintel, m])
      for (const s of sides)
        f.quad(
          [s < 0 ? -a : b, light.sill, m],
          [s < 0 ? -b : a, light.sill, m],
          [s < 0 ? -b : a, light.head, m],
          [s < 0 ? -a : b, light.head, m],
        )
      const deep = m - 0.32
      f.quad(
        [-b, light.sill, m],
        [b, light.sill, m],
        [b, light.sill + 0.02, deep],
        [-b, light.sill + 0.02, deep],
      )
      f.quad([-b, light.head, deep], [b, light.head, deep], [b, light.head, m], [-b, light.head, m])
      f.quad([-b, light.sill, m], [-b, light.sill, deep], [-b, light.head, deep], [-b, light.head, m])
      f.quad([b, light.sill, deep], [b, light.sill, m], [b, light.head, m], [b, light.head, deep])
      sash(
        [
          [-b, light.sill],
          [b, light.sill],
          [b, light.head],
          [-b, light.head],
        ],
        deep,
      )
      wedge(f, z)
    })
}
// Smooth plain wedge under the lion's block, with three drops at its head.
function wedge(f: Mason, z: number) {
  f.use('stone', tone.pale)
  const [y0, y1] = [light.lintel - 0.05, level.string + 0.14]
  const n = 10
  const at = (t: number): [w: number, y: number, z: number] => [
    key.low + (key.high - key.low) * t,
    y0 + (y1 - y0) * t,
    z + 0.05 + 0.1 * t + 0.03 * Math.sin(Math.PI * t),
  ]
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i / n), at((i + 1) / n)]
    f.quad([-a[0], a[1], a[2]], [a[0], a[1], a[2]], [b[0], b[1], b[2]], [-b[0], b[1], b[2]])
    f.quad([a[0], a[1], a[2]], [a[0], a[1], z - cut], [b[0], b[1], z - cut], [b[0], b[1], b[2]])
    f.quad([-a[0], a[1], z - cut], [-a[0], a[1], a[2]], [-b[0], b[1], b[2]], [-b[0], b[1], z - cut])
  }
  const [w, y, d] = at(0)
  f.quad([-w, y, z - cut], [w, y, z - cut], [w, y, d], [-w, y, d])
  for (const x of [-0.125, 0, 0.125])
    f.lathe(
      x,
      z + 0.17,
      [
        [level.string + 0.12, 0.05],
        [level.string + 0.03, 0.045],
        [level.string - 0.03, 0.026],
        [level.string - 0.05, 0],
      ].reverse(),
      10,
    )
  // Block and head, breaking the belt.
  f.box(0, level.string + 0.13, z + 0.12, 0.53, level.sill - level.string - 0.1, 0.34, 0.012)
  lion(f, level.string + 0.4, z + 0.29)
}

// The lion of the keystones (plate 19), in relief on a field 0.46 m square.
export function lion(f: Mason, y: number, z: number, size = 0.44) {
  const bump = (u: number, v: number, x: number, w: number, a: number, b: number) =>
    Math.exp(-(((u - x) / a) ** 2) - ((v - w) / b) ** 2)
  const height = (u: number, v: number) => {
    const s = Math.abs(u)
    // Skull and cheeks.
    let h = 0.42 * Math.sqrt(Math.max(0, 1 - (s / 0.74) ** 2 - ((v - 0.12) / 0.86) ** 2))
    // Mane: locks that fall outwards and down, forking.
    const r = Math.hypot(s, v - 0.35),
      a = Math.atan2(s, 0.35 - v)
    const locks = 0.5 + 0.5 * Math.cos(a * 15 + 5 * r)
    const ring = Math.max(0, 1 - ((r - 0.78) / 0.36) ** 2) * (v < 0.55 ? 1 : 0.3)
    h = Math.max(h, ring * (0.2 + 0.13 * locks))
    // Ears.
    h += 0.24 * bump(s, v, 0.6, 0.8, 0.15, 0.15) - 0.22 * bump(s, v, 0.59, 0.77, 0.075, 0.085)
    // Brow, with a furrow, and eyes under it.
    h += 0.13 * bump(s, v, 0.25, 0.5, 0.17, 0.08) - 0.05 * bump(s, v, 0, 0.6, 0.035, 0.14)
    h -= 0.13 * bump(s, v, 0.27, 0.37, 0.1, 0.05)
    h += 0.07 * bump(s, v, 0.26, 0.37, 0.045, 0.035)
    // Bridge, nose and muzzle.
    h += 0.17 * bump(s, v, 0, 0.32, 0.11, 0.24)
    h += 0.24 * bump(s, v, 0, 0.12, 0.13, 0.07)
    h += 0.24 * bump(s, v, 0.15, 0, 0.17, 0.13)
    h -= 0.05 * bump(s, v, 0.06, 0.1, 0.022, 0.02)
    // Open jaw.
    h -= 0.4 * bump(s, v, 0, -0.24, 0.17, 0.1)
    h += 0.13 * bump(s, v, 0, -0.42, 0.17, 0.07)
    const rim = Math.max(s, Math.abs(v))
    return size * 0.62 * Math.max(0, h) * Math.min(1, Math.max(0, (1 - rim) / 0.07))
  }
  relief(f, 38, 40, (i, j) => {
    const u = (i / 38) * 2 - 1,
      v = (j / 40) * 2 - 1
    return [(u * size) / 2, y + (v * size) / 2, z + height(u, v)]
  })
}
// A smooth sheet from a function of a grid.
function relief(
  f: Mason,
  n: number,
  m: number,
  at: (i: number, j: number) => XYZ,
  flip = false,
  bare?: (i: number, j: number) => boolean,
) {
  const p = Array.from({ length: m + 1 }, (_, j) =>
    Array.from({ length: n + 1 }, (_, i) => new T.Vector3(...at(i, j))),
  )
  const normal = p.map((row, j) =>
    row.map((_, i) => {
      const x = row[Math.min(n, i + 1)].clone().sub(row[Math.max(0, i - 1)])
      const y = p[Math.min(m, j + 1)][i].clone().sub(p[Math.max(0, j - 1)][i])
      return x
        .cross(y)
        .multiplyScalar(flip ? -1 : 1)
        .normalize()
    }),
  )
  const xyz = (v: T.Vector3): XYZ => [v.x, v.y, v.z]
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      if (bare?.(i, j) && bare(i + 1, j) && bare(i, j + 1) && bare(i + 1, j + 1)) continue
      const c = (
        flip
          ? [
              [i + 1, j],
              [i, j],
              [i, j + 1],
              [i + 1, j + 1],
            ]
          : [
              [i, j],
              [i + 1, j],
              [i + 1, j + 1],
              [i, j + 1],
            ]
      ) as [number, number][]
      const [a, b, d, e] = c.map(([k, q]) => xyz(p[q][k]))
      const [k, q, r, s] = c.map(([k, q]) => normal[q][k])
      f.tri(a, b, d, [k, q, r])
      f.tri(a, d, e, [k, r, s])
    }
}

// The belt over the wings: two keys and a square to either side of each lion,
// and a long sunk panel between them.
export function keyPattern(f: Mason, middles: number[], l: number, r: number, z: number) {
  const [y, h, t, d] = [level.key + 0.1, 0.27, 0.042, 0.026]
  f.use('stone', tone.pale)
  const bar = (x0: number, y0: number, x1: number, y1: number) => {
    const [a, b, c, e] = [Math.min(x0, x1), y + y0, Math.max(x0, x1), y + y1]
    const g = 0.01
    f.quad([a + g, b + g, z + d], [c - g, b + g, z + d], [c - g, e - g, z + d], [a + g, e - g, z + d])
    f.quad([a, b, z], [c, b, z], [c - g, b + g, z + d], [a + g, b + g, z + d])
    f.quad([c, b, z], [c, e, z], [c - g, e - g, z + d], [c - g, b + g, z + d])
    f.quad([c, e, z], [a, e, z], [a + g, e - g, z + d], [c - g, e - g, z + d])
    f.quad([a, e, z], [a, b, z], [a + g, b + g, z + d], [a + g, e - g, z + d])
  }
  // One key, 0.27 m wide, hooked inwards. `s` turns it round.
  const hook = (x: number, s: number) => {
    const at = (a: number, b: number, c: number, e: number) => bar(x + s * a, b, x + s * c, e)
    at(0, 0, t, h)
    at(t, h - t, 0.25, h)
    at(0.25 - t, 0.09, 0.25, h - t)
    at(0.1, 0.09, 0.25 - t, 0.09 + t)
    at(0.1, 0.09 + t, 0.1 + t, 0.17)
  }
  for (const x of middles)
    for (const s of sides) {
      // From the lion outwards: key, square, key, panel.
      const out = (v: number) => x + s * v
      hook(out(0.62), -s)
      bar(out(0.62), 0, out(0.98), t)
      bar(out(0.68), 0.075, out(0.92), h - 0.01)
      hook(out(0.98), s)
      const far = Math.min(1.875, s > 0 ? r - x : x - l)
      if (far < 1.4) continue
      bar(out(0.98), 0, out(far), t)
      bar(out(1.3), 0.07, out(far), h)
    }
}

// Upright joints of the slabs of the plinth, and of any other smooth course.
export function joints(f: Mason, path: Point[], y0: number, y1: number, out: number, pitch: number) {
  f.use('stone', tone.deep)
  along(f, path, y0, out + 0.002, pitch, () =>
    f.quad([-0.004, 0, 0], [0.004, 0, 0], [0.004, y1 - y0, 0], [-0.004, y1 - y0, 0]),
  )
}

// The leaf that wraps a corner of the bowl, as plate 6 shows it in full sun: long
// flutes leave the lip together, swing outwards on their way down and end in
// hooked tips along the foot. Half-way up, a smaller leaf curls off the last of
// them and trails into a tendril. Every stroke is a rounded ridge: the points of
// its middle line (from the corner, up the bowl), and its half width and height
// at both ends, in metres.
const LEAF: [number, number] = [96, 72]
const SUNK = -0.012
// The upright lines of the sheet swing out with the flutes, so that no ridge is cut into steps.
const swing = (i: number, v: number) =>
  0.86 * (i / LEAF[0]) ** (1 + 1.05 * T.MathUtils.smoothstep(v, 0.08, 0.86))
type Stroke = { line: Spot[]; wide: Spot; high: Spot }
const strokes: Stroke[] = [
  {
    line: [
      [0.0, 1.0],
      [0.0, 0.7],
      [0.0, 0.35],
      [0.01, 0.03],
    ],
    wide: [0.036, 0.05],
    high: [0.06, 0.05],
  },
  {
    line: [
      [0.075, 0.99],
      [0.07, 0.72],
      [0.085, 0.36],
      [0.125, 0.05],
    ],
    wide: [0.03, 0.046],
    high: [0.05, 0.044],
  },
  {
    line: [
      [0.135, 0.98],
      [0.125, 0.74],
      [0.16, 0.4],
      [0.235, 0.075],
    ],
    wide: [0.028, 0.044],
    high: [0.044, 0.04],
  },
  {
    line: [
      [0.19, 0.97],
      [0.18, 0.76],
      [0.235, 0.44],
      [0.345, 0.1],
    ],
    wide: [0.026, 0.04],
    high: [0.038, 0.036],
  },
  {
    line: [
      [0.235, 0.95],
      [0.235, 0.78],
      [0.31, 0.49],
      [0.45, 0.14],
    ],
    wide: [0.024, 0.035],
    high: [0.034, 0.03],
  },
  // The hooks at the foot.
  {
    line: [
      [0.125, 0.08],
      [0.165, 0.045],
      [0.185, 0.085],
    ],
    wide: [0.026, 0.012],
    high: [0.036, 0.018],
  },
  {
    line: [
      [0.235, 0.1],
      [0.285, 0.06],
      [0.305, 0.105],
    ],
    wide: [0.026, 0.012],
    high: [0.034, 0.018],
  },
  {
    line: [
      [0.345, 0.12],
      [0.4, 0.08],
      [0.42, 0.125],
    ],
    wide: [0.024, 0.012],
    high: [0.032, 0.016],
  },
  {
    line: [
      [0.45, 0.15],
      [0.505, 0.11],
      [0.53, 0.155],
    ],
    wide: [0.02, 0.01],
    high: [0.026, 0.014],
  },
  // The leaf that curls away under the lip.
  {
    line: [
      [0.26, 0.93],
      [0.36, 0.97],
      [0.44, 0.9],
      [0.47, 0.76],
    ],
    wide: [0.024, 0.03],
    high: [0.03, 0.042],
  },
  {
    line: [
      [0.27, 0.85],
      [0.35, 0.87],
      [0.4, 0.78],
      [0.41, 0.66],
    ],
    wide: [0.022, 0.028],
    high: [0.028, 0.04],
  },
  {
    line: [
      [0.28, 0.76],
      [0.33, 0.76],
      [0.355, 0.68],
      [0.355, 0.6],
    ],
    wide: [0.02, 0.024],
    high: [0.026, 0.036],
  },
  {
    line: [
      [0.47, 0.77],
      [0.51, 0.68],
      [0.5, 0.57],
    ],
    wide: [0.028, 0.014],
    high: [0.04, 0.02],
  },
  {
    line: [
      [0.41, 0.67],
      [0.445, 0.57],
      [0.435, 0.48],
    ],
    wide: [0.026, 0.013],
    high: [0.038, 0.018],
  },
  // Its tendrils.
  {
    line: [
      [0.36, 0.56],
      [0.47, 0.44],
      [0.6, 0.37],
      [0.72, 0.38],
    ],
    wide: [0.018, 0.008],
    high: [0.024, 0.008],
  },
  {
    line: [
      [0.47, 0.44],
      [0.55, 0.32],
      [0.65, 0.27],
    ],
    wide: [0.016, 0.007],
    high: [0.02, 0.007],
  },
]
// Each middle line in short straight steps.
const walked = strokes.map(({ line, wide, high }) => {
  const curve = new T.CatmullRomCurve3(line.map(([u, v]) => new T.Vector3(u, v * 0.65, 0)))
  const points = curve.getPoints(18)
  return { points, wide, high, far: Math.max(...wide) }
})
/** How far the carving stands off the bowl, `u` metres from the corner and `v` of its height up. */
function cornerLeaf(u: number, v: number) {
  const y = v * 0.65
  let [most, ground] = [0, 0]
  for (const { points, wide, high, far } of walked) {
    let [best, at] = [Infinity, 0]
    for (let k = 0; k < points.length - 1; k++) {
      const [p, q] = [points[k], points[k + 1]]
      const [dx, dy] = [q.x - p.x, q.y - p.y]
      const t = Math.min(1, Math.max(0, ((u - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy)))
      const gap = Math.hypot(u - p.x - t * dx, y - p.y - t * dy)
      if (gap < best) [best, at] = [gap, (k + t) / (points.length - 1)]
    }
    if (best > far * 1.5) continue
    const half = wide[0] + (wide[1] - wide[0]) * at
    const tall = high[0] + (high[1] - high[0]) * at
    // Full in the middle, with a steep edge.
    const r = best / half
    if (r < 1) most = Math.max(most, tall * (1 - r * r))
    // The web of stone between the ridges.
    ground = Math.max(ground, 0.4 * tall * (1 - T.MathUtils.smoothstep(r, 0.9, 1.45)))
  }
  const rise = Math.max(most, ground)
  // Beyond the carving the sheet dips under the bowl, and `relief` leaves it out.
  return rise > 0.0015 ? rise : SUNK
}

// Block for a group of figures beside the steps: a plain die, a bowl whose
// corners are wrapped in leaves, and a slab (plate 6, album page 33).
export function pedestal(f: Mason, y: number, w = 1.45, d = 1.1) {
  const box: Point[] = [
    [-w, -d],
    [-w, d],
    [w, d],
    [w, -d],
  ]
  const face = (v: number) => {
    // How far the bowl stands out, from its foot (0) to its lip (1).
    if (v < 0.2) return 0.02
    const t = (v - 0.2) / 0.8
    return 0.02 - 0.13 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.8 * (1 - 0.35 * t) + 0.015 * t
  }
  const [foot, tall] = [y + 0.56, 0.65]
  f.use('stone', tone.pale)
  run(
    f,
    box,
    [
      [0.22, y - 0.3],
      [0.22, y + 0.525],
      [0.205, y + 0.54],
      [0.04, y + 0.55],
      [0.0, y + 0.552],
      [0.0, foot],
      ...Array.from({ length: 15 }, (_, i): Point => [face(i / 14), foot + (tall * i) / 14]),
      [0.0, foot + tall + 0.02],
      [-0.1, foot + tall + 0.03],
      [-0.17, foot + tall + 0.07],
      [-0.2, foot + tall + 0.14],
      [-0.2, foot + tall + 0.17],
      [-0.245 + 0.015, foot + tall + 0.17],
    ],
    true,
  )
  const top = foot + tall + 0.17
  run(
    f,
    box,
    [
      [-0.24, top],
      [-0.215, top],
      [-0.205, top + 0.01],
      [-0.205, top + 0.225],
      [-0.215, top + 0.235],
      [-d, top + 0.24],
    ],
    true,
  )
  for (const a of sides)
    for (const b of sides)
      for (const long of [true, false]) {
        // Each leaf lies on a face and turns the corner to its other half.
        const reach = long ? 0.86 : 0.68
        const point = (i: number, j: number): XYZ => {
          const v = 0.012 + 0.982 * (j / LEAF[1])
          const u = swing(i, v)
          const out = face(v) + cornerLeaf(u, v)
          // The two halves meet on the slope of the corner.
          const turn = cornerLeaf(0, v) + face(v)
          const from = turn * Math.max(0, 1 - u / 0.09)
          const across = (u * reach) / 0.86
          return long
            ? [a * (w + from - across), foot + tall * v, b * (d + out)]
            : [a * (w + out), foot + tall * v, b * (d + from - across)]
        }
        const bare = (i: number, j: number) =>
          cornerLeaf(swing(i, 0.012 + 0.982 * (j / LEAF[1])), 0.012 + 0.982 * (j / LEAF[1])) === SUNK
        relief(f, ...LEAF, point, long ? a * b > 0 : a * b < 0, bare)
      }
  // Upright joints of the die.
  const line: Point[] = [
    [-w - 0.22, d + 0.22],
    [w + 0.22, d + 0.22],
  ]
  joints(f, line, y, y + 0.52, 0, 1.2)
}

// Stones round an arched light (album pages 42 and 44). Each channel turns down
// to the arch, and two more joints lie between the last of them and the key.
export const archLine = { spring: 2.86, rise: 0.84, wide: 0.42 }
export function archStones(f: Mason, out: number, halfWide: number, z: number) {
  const { spring, rise } = archLine
  const top = level.string
  const arch = (x: number) => spring + rise * (1 - (x / out) ** 2)
  // The way a joint leaves the arch.
  const ray = (x: number): Spot => {
    const k = (2 * rise * x) / out ** 2
    const l = Math.hypot(k, 1)
    return [k / l, 1 / l]
  }
  // Where the ray that reaches height y after `long` starts on the arch.
  const turned = channels.map((y): { foot: number; head: number; low: number } => {
    if (y < spring + 0.05) return { foot: out, head: out, low: y }
    let [a, b] = [0, out]
    for (let i = 0; i < 40; i++) {
      const x = (a + b) / 2
      if (arch(x) + 0.3 * ray(x)[1] > y) a = x
      else b = x
    }
    return { foot: a, head: a + 0.3 * ray(a)[0], low: arch(a) }
  })
  const flat = (a: Spot, b: Spot) =>
    (Math.abs(a[0]) === halfWide && a[0] === b[0]) ||
    (a[1] === b[1] && (a[1] === top || a[1] === level.plinth))
  const last = turned.at(-1)!
  const joints = [last.foot, (last.foot * 2 + 0.26) / 3, (last.foot + 0.52) / 3, 0.26]
  const up = (x: number, y: number) => x + ((y - arch(x)) * ray(x)[0]) / ray(x)[1]
  f.use('stone', tone.wall)
  const crest = Array.from({ length: 9 }, (_, i): Spot => {
    const x = (0.26 - half) * (i / 4 - 1)
    return [x, arch(x)]
  })
  stone(f, [...crest, [up(0.26, top) - half, top], [half - up(0.26, top), top]], z, flat)
  // Set back behind the channels, cut out to the arch.
  const n = 16
  for (const s of sides) {
    const put = (line: Spot[]) => {
      const p = line.map(([x, y]): Spot => [s * x, y])
      stone(f, s > 0 ? p : p.reverse(), z, flat)
    }
    const behind = (a: number, b: number, low: (x: number) => number) => {
      const c: XYZ[] = [
        [s * a, low(a), z - cut],
        [s * b, low(b), z - cut],
        [s * b, top, z - cut],
        [s * a, top, z - cut],
      ]
      if (s > 0) f.quad(c[0], c[1], c[2], c[3])
      else f.quad(c[1], c[0], c[3], c[2])
    }
    behind(out, halfWide, () => level.plinth)
    for (let i = 0; i < n; i++) behind((out * i) / n, (out * (i + 1)) / n, arch)
    const follow = (from: number, to: number) =>
      Array.from({ length: 6 }, (_, i): Spot => [
        from + ((to - from) * i) / 5,
        arch(from + ((to - from) * i) / 5),
      ])
    for (let k = 0; k < channels.length; k++) {
      const y1 = channels[k] - half,
        y0 = k ? channels[k - 1] + half : level.plinth
      const [a, b] = [turned[k - 1], turned[k]]
      const line: Spot[] = [
        [halfWide, y0],
        [halfWide, y1],
        [b.head + half, y1],
      ]
      if (b.foot < out)
        line.push(
          ...follow(b.foot + half, a && a.foot < out ? a.foot - half : out).filter(
            (_, i, all) => i < all.length,
          ),
        )
      if (a && a.foot < out) line.push([a.head, y0])
      else line.push([out, y0])
      put(line)
    }
    // Over the last channel, then the stones of the arch.
    put([
      [halfWide, last.low > 0 ? channels[6] + half : 0],
      [halfWide, top],
      [up(joints[1], top) + half, top],
      ...follow(joints[1] + half, joints[0] - half),
      [last.head, channels[6] + half],
    ])
    for (let i = 1; i < 3; i++)
      put([
        [up(joints[i], top) - half, top],
        [up(joints[i + 1], top) + half, top],
        ...follow(joints[i + 1] + half, joints[i] - half),
      ])
  }
}
