// Pavillon de la Société de l'Art appliqué aux métiers, plot 18. The south
// front comes from A47971S at 118 px to the metre, a scale checked against the
// door. That plate stops at the corners; the other three sides are inferred.
import * as T from 'three'
import * as kit from '../kit.ts'
import { both } from '../kit.ts'
import { turfed } from '../gardens.ts'
import {
  ease,
  fuse,
  hedge as clipped,
  painted,
  planting as planted,
  sheet,
  slab,
  turned,
  vase,
  type V3,
} from '../southKit.ts'
import { mix, noise } from './faience.ts'

// Dimensions below are at 118 px to the metre. The camera distance that goes
// with them falls inside the next pavilion, so the building is drawn at nine
// tenths. It then sits well inside the plan's octagon, with a 2.3 m door.
const K = 0.9
const box = (x: number, y: number, z: number, w: number, h: number, d: number, tone: number) =>
  kit.box(x * K, y * K, z * K, w * K, h * K, d * K, tone)
const group = (x: number, y: number, z: number, bearing: number, fn: () => void) =>
  kit.group(x * K, y * K, z * K, bearing, fn)
const relief: typeof kit.relief = (key, make, x, y, z, w, h, d, tone, bearing) =>
  kit.relief(key, make, x * K, y * K, z * K, w * K, h * K, d * K, tone, bearing)
const hedge = (x: number, y: number, z: number, w: number, h: number, d: number) =>
  clipped(x * K, y * K, z * K, w * K, h * K, d * K)

const wall = 0xebe7de,
  pale = 0xf3efe7,
  shade = 0xc2bcb0,
  slate = 0xa7a9ac,
  iron = 0x4a4540
const base = 0.35,
  front = 7.7

const slates = (u: number, v: number) =>
  mix(
    slate,
    0x94979c,
    noise(u * 7.3, v * 9.1) + (Math.abs(v * 6.2 - Math.round(v * 6.2)) < 0.2 ? -0.7 : 0),
  )
// Flutes 1 m wide, ten to the metre, 1 m tall and ready to stretch.
const flute = () =>
  sheet(
    80,
    1,
    (u, v) => [u - 0.5, v, 0.04 * Math.abs(Math.sin(u * Math.PI * 10)) ** 0.7],
    (x) => mix(0x9f998e, pale, Math.abs(Math.sin((x + 0.5) * Math.PI * 10)) ** 0.5),
  )
function fluted(x: number, y: number, z: number, w: number, h: number) {
  relief(
    'ama-flute' + Math.max(1, Math.round(w * 10)),
    () => {
      const n = Math.max(1, Math.round(w * 10)),
        g = flute()
      if (n === 10) return g
      return sheet(
        n * 8,
        1,
        (u, v) => [u - 0.5, v, 0.04 * Math.abs(Math.sin(u * Math.PI * n)) ** 0.7],
        (q) => mix(0x9f998e, pale, Math.abs(Math.sin((q + 0.5) * Math.PI * n)) ** 0.5),
      )
    },
    x,
    y,
    z,
    w,
    h,
    1,
    0xffffff,
  )
}
function curtain(x: number, y: number, z: number, w: number, h: number) {
  relief(
    'ama-curtain',
    () => {
      const g = sheet(
        90,
        1,
        (u, v) => [u - 0.5, v, 0],
        (q) =>
          mix(0x2b2a29, 0x8c877c, Math.max(0, Math.sin(q * 71)) ** 2 * (0.35 + 0.65 * noise(q * 6, 4))),
      )
      g.name = 'glazed-ama'
      return g
    },
    x,
    y,
    z,
    w,
    h,
    1,
    0xffffff,
  )
}
// Folding security gate: uprights with crossed bars pivoting at three heights.
function gate(x: number, y: number, z: number, w: number, h: number) {
  const n = Math.max(2, Math.round(w / 0.17))
  relief(
    'ama-gate' + n,
    () => {
      const parts: T.BufferGeometry[] = []
      const rod = (a: [number, number], b: [number, number], t: number) => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1])
        parts.push(
          painted(
            new T.BoxGeometry(t / w, l, t)
              .rotateZ(-Math.atan2(b[0] - a[0], b[1] - a[1]))
              .translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0),
            0x8a8175,
          ),
        )
      }
      for (let i = 0; i <= n; i++) {
        const q = i / n - 0.5
        rod([q, 0], [q, 1], 0.014)
        if (i === n) continue
        for (const [lo, hi] of [
          [0.03, 0.4],
          [0.36, 0.97],
        ]) {
          rod([q, lo], [q + 1 / n, hi], 0.01)
          rod([q + 1 / n, lo], [q, hi], 0.01)
        }
      }
      return fuse(...parts)
    },
    x,
    y,
    z,
    w,
    h,
    1,
    0xffffff,
  )
}

// Cast balustrade: forked balusters, a fountain at the middle, roses below.
function balustrade(w: number) {
  const parts: T.BufferGeometry[] = []
  const h = 1.2
  parts.push(slab(0, h, 0, w, 0.09, 0.16, pale), slab(0, -0.02, 0, w, 0.07, 0.2, shade))
  const n = Math.round(w / 0.2)
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * (w - 0.08)
    parts.push(slab(x, 0.04, 0, 0.05, h - 0.2, 0.06, wall))
    for (const s of both)
      parts.push(
        painted(
          new T.BoxGeometry(0.03, 0.2, 0.05).rotateZ(-s * 0.2).translate(x + s * 0.022, h - 0.1, 0),
          pale,
        ),
      )
  }
  // Jets: two tall central loops and lower arcs falling either side.
  const jet = (x0: number, x1: number, top: number, foot: number) => {
    for (const q of [-0.05, 0, 0.05]) {
      const pts: T.Vector3[] = []
      const r = Math.abs(x1 - x0) / 2 + q
      pts.push(new T.Vector3(x0 - Math.sign(x1 - x0) * q, 0.3, 0.07))
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI - (i / 8) * Math.PI
        pts.push(
          new T.Vector3(
            (x0 + x1) / 2 + Math.sign(x1 - x0) * r * Math.cos(a),
            top - Math.abs(x1 - x0) / 2 + r * Math.sin(a),
            0.07,
          ),
        )
      }
      pts.push(new T.Vector3(x1 + Math.sign(x1 - x0) * q, foot, 0.07))
      parts.push(
        painted(
          new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'catmullrom', 0.1), 14, 0.021, 4),
          pale,
        ),
      )
    }
  }
  for (const s of both) {
    jet(s * 0.03, s * 0.3, 1.13, 0.3)
    jet(s * 0.3, s * 0.92, 0.92, 0.32)
    jet(s * 0.05, s * 0.42, 0.52, 0.2)
  }
  parts.push(slab(0, 0.04, 0.05, 1.05, 0.2, 0.16, wall))
  const span = w / 2 - 0.6
  for (let i = 0; i < 24; i++) {
    const s = i % 2 ? 1 : -1,
      t = ((i >> 1) + 0.5) / 12,
      x = s * (0.58 + t * span)
    // The heaps rise toward the fountain and thin out at the posts.
    const bank = 0.16 + 0.32 * Math.sin(Math.PI * Math.min(1, 0.3 + t * 0.8)) * noise(i * 1.7, 2)
    const r = 0.1 + 0.08 * noise(i * 2.3, 8)
    for (const [k, y] of [0.1, bank].entries()) {
      // Dahlias: petals raised in two rings about a button.
      const n = 5 + ((i + k) % 3)
      parts.push(
        sheet(
          n * 3,
          4,
          (u, v) => {
            const a = -u * Math.PI * 2,
              lobe = Math.abs(Math.cos((a * n) / 2)),
              q = r * v * (0.72 + 0.28 * lobe)
            return [
              x + (k ? 0.05 : 0) + q * Math.cos(a),
              y + q * Math.sin(a),
              0.05 + (v < 0.3 ? 0.075 : 0.02 + 0.06 * Math.sin(v * 2.6) * (0.35 + 0.65 * lobe)),
            ]
          },
          (_x, _y, z) => mix(0x9b958a, pale, ease(0.04, 0.12, z)),
        ),
      )
    }
  }
  return fuse(...parts)
}

// Half width of the gable at a height above the eaves, read down the coping.
const slope: [number, number][] = [
  [2.86, 5.5],
  [2.6, 5.5],
  [2.42, 5.6],
  [2.24, 5.8],
  [1.98, 6.2],
  [1.2, 7.1],
  [0.55, 8.02],
  [0.28, 8.42],
  [0.13, 8.56],
  [0, 8.6],
]
function gable() {
  const shape = new T.Shape()
  shape.moveTo(-2.62, base)
  shape.lineTo(2.62, base)
  for (const [x, y] of slope.slice(1)) shape.lineTo(x, y)
  for (const [x, y] of slope.slice(1, -1).reverse()) shape.lineTo(-x, y)
  const face = painted(
    new T.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: false }).translate(0, 0, -0.42),
    wall,
  )
  const parts = [face]
  // Broad rolled coping, ending in an upturned lip beyond the wall.
  for (const s of both) {
    const line = [[2.98, 5.62] as [number, number], ...slope]
    parts.push(
      sheet(
        line.length - 1,
        10,
        (u, v) => {
          const i = Math.round(u * (line.length - 1)),
            [x, y] = line[i],
            a = line[Math.max(0, i - 1)],
            b = line[Math.min(line.length - 1, i + 1)]
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
            nx = i === line.length - 1 ? 0 : (b[1] - a[1]) / l,
            ny = i === line.length - 1 ? 1 : -(b[0] - a[0]) / l
          const t = v * Math.PI * 1.35 - 0.55
          return [
            s * (x + nx * 0.105 * Math.sin(t)),
            y + ny * 0.105 * Math.sin(t),
            0.16 * Math.cos(t) + 0.03 - 0.4 * ease(0.75, 1, v),
          ]
        },
        pale,
        s < 0,
      ),
    )
  }
  // Sunk oval, then the society's interlaced M A A.
  parts.push(
    painted(new T.TorusGeometry(1, 0.022, 5, 48).scale(0.6, 1.1, 1).translate(0, 6.66, 0.0), shade),
  )
  const bars: [V3, V3][] = [
    [
      [-0.38, 6.05, 0],
      [-0.2, 7.05, 0],
    ],
    [
      [-0.2, 7.05, 0],
      [-0.02, 6.05, 0],
    ],
    [
      [-0.3, 6.45, 0],
      [-0.1, 6.45, 0],
    ],
    [
      [0.05, 6.05, 0],
      [0.22, 7.05, 0],
    ],
    [
      [0.22, 7.05, 0],
      [0.4, 6.05, 0],
    ],
    [
      [0.12, 6.45, 0],
      [0.32, 6.45, 0],
    ],
    [
      [-0.2, 7.05, 0],
      [0, 6.6, 0],
    ],
    [
      [0, 6.6, 0],
      [0.22, 7.05, 0],
    ],
    [
      [0, 5.95, 0],
      [0, 6.6, 0],
    ],
  ]
  for (const [a, b] of bars) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    parts.push(
      painted(
        new T.BoxGeometry(0.035, l, 0.03)
          .rotateZ(-Math.atan2(b[0] - a[0], b[1] - a[1]))
          .translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.01),
        pale,
      ),
    )
  }
  for (const y of [7.22, 5.86])
    parts.push(painted(new T.TorusGeometry(0.13, 0.018, 5, 18).translate(0, y, 0.01), pale))
  return fuse(...parts)
}
// Bell-shaped fish-scale roof over the bay.
function bayRoof() {
  // Half width and height up the bell, from the plate's outline.
  const line = new T.CatmullRomCurve3(
    [
      [2.56, 0],
      [2.18, 0.06],
      [1.72, 0.29],
      [1.37, 0.62],
      [0.95, 0.85],
      [0.6, 0.92],
    ].map(([x, y]) => new T.Vector3(x, y, 0)),
  )
  const ends = 0.16
  const part = (
    v0: number,
    v1: number,
    nu: number,
    nv: number,
    paint: (u: number, v: number) => number,
  ) => {
    const at = (u: number, v: number): V3 => {
      const p = line.getPoint(v0 + (v1 - v0) * v),
        out = 0.1 + 0.5 * p.x
      // The last sixth at each end is the splayed return.
      const c = Math.min(1, Math.max(0, (u - ends) / (1 - 2 * ends))) * 2 - 1,
        back = Math.max(0, ends - Math.min(u, 1 - u)) / ends
      return [c * p.x * 0.8 + Math.sign(c) * 0.2 * p.x * back, 4.22 + p.y, out * (1 - back)]
    }
    const g = sheet(nu, nv, at, wall)
    const c = g.getAttribute('color')
    const tone = new T.Color()
    const uv: [number, number][] = []
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) uv.push([i / nu, j / nv])
    // The sheet may walk its grid either way, so match each vertex by position.
    const seen = new Map(
      uv.map((q) => [
        at(...q)
          .map((k) => k.toFixed(4))
          .join(),
        q,
      ]),
    )
    const pos = g.getAttribute('position')
    for (let i = 0; i < c.count; i++) {
      const q = seen.get([pos.getX(i), pos.getY(i), pos.getZ(i)].map((k) => k.toFixed(4)).join()) ?? [
        0, 0,
      ]
      tone.setHex(paint(...q))
      c.setXYZ(i, tone.r, tone.g, tone.b)
    }
    return g
  }
  const lead = 0x55575d
  return fuse(
    part(0, 0.52, 60, 24, (u, v) =>
      mix(mix(0xb0b0b0, 0x92949a, noise(u * 60, v * 9)), lead, Math.round(v * 24) % 3 ? 0 : 0.7),
    ),
    part(0.52, 1, 132, 35, (u, v) => {
      // Rounded slates lapped in half drop, seven courses.
      const row = v * 7,
        k = Math.floor(row),
        q = Math.abs(((((u * 22 + k / 2) % 1) + 1) % 1) - 0.5) * 2,
        f = row - k
      return mix(
        mix(0xb6b7ba, 0x96989e, noise(Math.floor(u * 22 + k / 2) * 1.7, k * 2.3)),
        lead,
        ease(0.24, 0.04, Math.abs(f - 0.42 * q ** 2.5)),
      )
    }),
    slab(0, 4.12, 0.62, 5.1, 0.1, 1.32, 0x57514b),
    ...Array.from({ length: 11 }, (_, i) =>
      slab((i / 10 - 0.5) * 4.7, 4.05, 1.2, 0.09, 0.08, 0.2, 0x8a857c),
    ),
  )
}
// The main roof is one narrow slated arm from end to end, steep on both sides,
// which swells into an eight-sided hub where the gables cross it. Its ridge was
// measured twice, from A47971S and A45557S (within 0.4 m of each other), and the
// air photograph gives its width. Metres from the middle and height, before K.
const ridgeLine = new T.CatmullRomCurve3(
  [
    [0, 9.75],
    [1.6, 9.12],
    [2.5, 8.68],
    [3.9, 8.03],
    [5.3, 7.7],
    [7.4, 7.5],
  ].map(([x, y]) => new T.Vector3(x / K, y / K, 0)),
)
const roofEnd = 7.4 / K
function mainRoof() {
  const spine = Array.from({ length: 61 }, (_, i) => ridgeLine.getPoint(i / 60))
  const ridge = (x: number) => {
    const d = Math.abs(x)
    const i = Math.max(
      1,
      spine.findIndex((q) => q.x >= d),
    )
    const p = spine[i - 1],
      q = spine[i] ?? p
    return p.y + ((q.y - p.y) * (d - p.x)) / Math.max(1e-6, q.x - p.x)
  }
  return sheet(
    110,
    44,
    (u, v) => {
      const x = (u - 0.5) * 2 * roofEnd * 0.999,
        deep = (2.3 + 1.7 * ease(4.3, 2.3, Math.abs(x) * K)) / K
      return [x, 3.85 + (ridge(x) - 3.85) * (v ** 0.93 * 0.9 + 0.1 * v ** 3), deep * (1 - v)]
    },
    (x, y) => slates(x, y),
    false,
  )
}
function crossRoof() {
  const parts: T.BufferGeometry[] = []
  for (const s of both)
    parts.push(
      sheet(
        40,
        30,
        (u, v) => [s * 3.5 * (1 - v) ** 1.15, 4.9 + 3.45 * v ** 1.1, (u - 0.5) * 14.4],
        (_x, y, z) => slates(z, y),
        s < 0,
      ),
    )
  return fuse(...parts)
}
function dormer() {
  const parts: T.BufferGeometry[] = []
  const tri = new T.Shape([new T.Vector2(-0.62, 0), new T.Vector2(0.62, 0), new T.Vector2(0, 2.05)])
  parts.push(painted(new T.ShapeGeometry(tri), wall))
  for (const s of both) {
    parts.push(
      sheet(
        12,
        20,
        (u, v) => [s * 0.72 * (1 - v), 2.2 * v, 0.14 - 3.4 * u],
        (_x, y, z) => slates(z, y),
        s < 0,
      ),
    )
    parts.push(
      painted(
        new T.BoxGeometry(0.075, 2.32, 0.09).rotateZ(s * 0.316).translate(s * 0.36, 1.09, 0.12),
        0x4c4140,
      ),
    )
  }
  return fuse(...parts)
}
function rotunda() {
  const parts = [
    turned(
      [
        [0.94, 0],
        [0.94, 2.3],
      ],
      28,
      wall,
    ),
    vase(
      [
        [0.92, 2.3],
        [0.9, 2.55],
        [0.74, 2.95],
        [0.45, 3.2],
        [0, 3.3],
      ],
      28,
      pale,
    ),
  ]
  for (const y of [0.95, 1.95]) {
    parts.push(
      turned(
        [
          [0.94, y],
          [1.0, y],
          [1.0, y + 0.3],
          [0.94, y + 0.3],
        ],
        28,
        pale,
      ),
    )
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2
      parts.push(
        painted(
          new T.TorusGeometry(0.075, 0.018, 4, 9)
            .rotateY(a)
            .translate(1.0 * Math.sin(a), y + 0.15, 1.0 * Math.cos(a)),
          shade,
        ),
      )
    }
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    parts.push(slab(0.945 * Math.sin(a), 0, 0.945 * Math.cos(a), 0.05, 2.3, 0.05, pale))
    const pts = [
      [0.92, 2.3],
      [0.9, 2.55],
      [0.74, 2.95],
      [0.45, 3.2],
      [0.02, 3.31],
    ].map(([r, y]) => new T.Vector3(r * Math.sin(a), y + 0.01, r * Math.cos(a)))
    parts.push(painted(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 8, 0.022, 4), shade))
  }
  return fuse(...parts)
}

// A length of elevation in local x, wall face at z = 0, openings as listed.
type Hole = [from: number, to: number, sill: number, head: number]
function elevation(x0: number, x1: number, hole: Hole) {
  const [a, b, sill, head] = hole,
    top = 3.78
  box((x0 + a) / 2, base, -0.12, a - x0, top - base, 0.24, wall)
  box((b + x1) / 2, base, -0.12, x1 - b, top - base, 0.24, wall)
  box((a + b) / 2, head, -0.12, b - a, top - head, 0.24, wall)
  if (sill > base + 0.1) box((a + b) / 2, base, -0.12, b - a, sill - base, 0.24, wall)
  curtain((a + b) / 2, sill, -0.2, b - a, head - sill)
  gate((a + b) / 2, sill, -0.05, b - a, head - sill)
  for (let k = 1; k < Math.round((b - a) / 0.75); k++)
    box(a + ((b - a) * k) / Math.round((b - a) / 0.75), sill, -0.15, 0.05, head - sill, 0.06, 0x5f4138)
  // Architrave, then upright panels of flutes between plain strips.
  for (const x of [a - 0.05, b + 0.05]) box(x, sill, 0.03, 0.09, head - sill, 0.1, pale)
  box((a + b) / 2, head, 0.04, b - a + 0.2, 0.08, 0.13, pale)
  if (sill > base + 0.1) box((a + b) / 2, sill - 0.1, 0.07, b - a + 0.2, 0.1, 0.2, pale)
  const panels = (from: number, to: number, y0: number, y1: number) => {
    const n = Math.max(1, Math.round((to - from) / 0.63)),
      step = (to - from) / n
    for (let i = 0; i < n; i++) {
      if (step > 0.2) fluted(from + (i + 0.5) * step, y0, 0.004, step - 0.1, y1 - y0)
      box(from + i * step, y0, 0.025, 0.07, y1 - y0, 0.07, pale)
    }
  }
  panels(x0 + 0.05, a - 0.1, base, top - 0.03)
  panels(b + 0.14, x1 - 0.03, base, top - 0.03)
  panels(a, b, head + 0.09, top - 0.03)
  if (sill > base + 0.4) panels(a, b, base, sill - 0.12)
  box((x0 + x1) / 2, top - 0.04, 0.05, x1 - x0, 0.07, 0.14, shade)
  box((x0 + x1) / 2, top + 0.03, 0.05, x1 - x0, 0.13, 0.22, pale)
}
function rail(x0: number, x1: number) {
  const w = x1 - x0
  relief('ama-rail' + w.toFixed(1), () => balustrade(w), (x0 + x1) / 2, 3.95, -0.02, 1, 1, 1, 0xffffff)
}
function bay() {
  box(0, base, 0.45, 3.96, 0.7, 0.92, wall)
  box(0, 3.5, 0.45, 3.96, 0.62, 0.92, wall)
  // Splayed returns at either end of the bay.
  for (const s of both) group(s * 2.27, 0, 0.44, s * -58, () => box(0, base, 0, 1.06, 3.77, 0.1, wall))
  for (const [a, b] of [
    [-1.98, -1.46],
    [-0.93, -0.73],
    [0.79, 0.98],
    [1.53, 1.98],
  ])
    box((a + b) / 2, 1.05, 0.79, b - a, 2.45, 0.24, wall)
  for (const [a, b] of [
    [-1.46, -0.93],
    [-0.73, 0.79],
    [0.98, 1.53],
  ]) {
    curtain((a + b) / 2, 1.05, 0.72, b - a, 2.45)
    gate((a + b) / 2, 1.05, 0.83, b - a, 2.45)
  }
  box(0, 0.88, 0.96, 3.12, 0.17, 0.2, pale)
  relief('ama-bay', bayRoof, 0, 0, 0, 1, 1, 1, 0xffffff)
}

export function appliedArts() {
  // The front stops at 7.1 m west; the chamfer carries the east side to 7.9.
  const half = 7.1,
    side = 7.9
  // The solid behind the elevations: two corners are cut and two are stepped.
  const slice = (y: number, h: number, out: number, tone: number) => {
    const half: [number, number][] = [
      [5.55, front],
      [side, front - 1.9],
      [side, -5.8],
      [7.1, -5.8],
      [7.1, -front],
    ]
    const ring = [...half, ...half.map(([x, z]) => [-x, -z] as [number, number])]
    const shape = new T.Shape(
      ring.map(([x, z]) => new T.Vector2(x + Math.sign(x) * out, -z - Math.sign(z) * out)),
    )
    return painted(
      new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false })
        .rotateX(-Math.PI / 2)
        .translate(0, y, 0),
      tone,
    )
  }
  relief(
    'ama-core',
    () =>
      fuse(slice(0, base, 0.1, shade), slice(base, 3.5, -0.3, 0x7d766c), slice(3.8, 0.14, -0.05, shade)),
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  for (const s of both) {
    box(-s * 7.0, base, s * 6.65, 0.2, 3.45, 2.1, wall)
    box(-s * 7.5, base, s * 5.7, 0.8, 3.45, 0.2, wall)
  }
  for (const face of [0, 180])
    group(0, 0, 0, face, () => {
      group(0, 0, front, 0, () => {
        elevation(-half, -2.62, [-5.68, -3.35, 1.03, 3.27])
        elevation(2.62, 5.55, [3.14, 4.55, base + 0.06, 2.99])
        relief('ama-gable', gable, 0, 0, 0, 1, 1, 1, 0xffffff)
        bay()
        rail(-half, -2.65)
        rail(2.65, 5.38)
        for (const x of [-half, 5.5]) {
          box(x, base, 0, 0.27, 4.98, 0.3, pale)
          box(x, base + 4.98, 0, 0.31, 0.06, 0.34, pale)
        }
      })
      // Chamfered corner, with the return rail that recedes in the plate.
      group(5.55 + 1.175, 0, front - 0.95, -38.95, () => {
        box(0, base, -0.12, 3.02, 3.45, 0.24, wall)
        box(0, 3.78, 0.05, 3.02, 0.16, 0.24, pale)
        rail(-1.48, 1.48)
      })
    })
  for (const face of [90, 270])
    group(0, 0, 0, face, () => {
      group(0, 0, side, 0, () => {
        elevation(-5.8, 0, [-4.1, -1.8, 1.03, 3.27])
        elevation(0, 5.8, [1.8, 4.1, 1.03, 3.27])
        // White end parapet closing the slates.
        relief(
          'ama-end',
          () => {
            const s = new T.Shape(
              [
                [-2.85, 3.8],
                [2.85, 3.8],
                [0.5, 8.62],
                [-0.5, 8.62],
              ].map(([x, y]) => new T.Vector2(x, y)),
            )
            return painted(
              new T.ExtrudeGeometry(s, { depth: 0.45, bevelEnabled: false }).translate(
                0,
                0,
                roofEnd - side - 0.25,
              ),
              pale,
            )
          },
          0,
          0,
          0,
          1,
          1,
          1,
          0xffffff,
        )
        for (const x of [-4.2, -1.4, 1.4, 4.2]) rail(x - 1.365, x + 1.365)
      })
    })
  for (const b of [0, 180]) relief('ama-roof', mainRoof, 0, 0, 0, 1, 1, 1, 0xffffff, b)
  relief('ama-cross', crossRoof, 0, 0, 0, 1, 1, 1, 0xffffff)
  for (const s of both)
    for (const face of [0, 180])
      group(0, 0, 0, face, () =>
        relief('ama-dormer', dormer, s < 0 ? -4.0 : 3.45, 5.5, 3.9, 1.17, 1.17, 0.9, 0xffffff),
      )
  box(1.5, 9.6, 0.4, 0.1, 2.2, 0.1, pale)
  // Both photographs together set the ribbed drum in front of the cut corner.
  relief('ama-rotunda', rotunda, 6.45, 0, 9.07, 1.22, 1.06, 1.22, 0xffffff)
  hedge(8.1, 0, 10.75, 3, 0.55, 0.6)
  // The clipped lawn and wired hedge between the front and the garden path.
  relief(
    'ama-lawn',
    () =>
      sheet(
        60,
        30,
        (u, v) => [
          (u - 0.5) * 15.6,
          0.3 + 0.05 * v - 0.3 * ease(0.985, 1, 2 * Math.abs(u - 0.5)) + 0.03 * noise(u * 70, v * 40),
          16.4 - 7.4 * v,
        ],
        (x, _y, z) => mix(0x6d7252, 0x8b8b68, noise(x * 4, z * 4)),
      ),
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  turfed(
    [
      [-7.6 * K, 9.05 * K],
      [7.6 * K, 9.05 * K],
      [7.6 * K, 16.3 * K],
      [-7.6 * K, 16.3 * K],
    ],
    (_x, z) => K * (0.325 + (0.05 * (16.4 - z / K)) / 7.4),
  )
  hedge(0, 0, 16.6, 15.6, 0.53, 0.36)
  for (let i = 0; i <= 25; i++) box((i / 25 - 0.5) * 15.6, 0, 16.82, 0.02, 0.56, 0.02, iron)
  for (const y of [0.545, 0.03]) box(0, y, 16.82, 15.6, 0.02, 0.02, iron)
  for (const x of [-7.6, 7.6]) planted('ball', x * K, 0.35, 15.4 * K, 0.5, 0.5, 0.5)
}
