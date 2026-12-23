// Pavillon de la Société de l'Art appliqué aux métiers, plot 18. The south
// front comes from A47971S at 118 px to the metre, a scale checked against the
// door. The west side comes from A46722S, and the plan of the roof and the back
// from the air photograph. The north front and the north-west corner come from
// CNAM-II-8. The east wall is inferred from the west one.
import * as T from 'three'
import * as kit from '../kit.ts'
import { both } from '../kit.ts'
import { grassPlot } from '../gardens.ts'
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
  slate = 0x8b9098,
  iron = 0x4a4540
const base = 0.35,
  front = 7.7,
  // The north face, and the crossing of the roof between the two.
  back = 10.2,
  mid = -0.97

// Courses of the great roof: a dark line under each and a tone for each slate.
const courses = (x: number, y: number) => {
  const row = Math.floor(y * 4.6),
    f = y * 4.6 - row
  return mix(
    mix(slate, 0x7a8089, 0.75 * noise(Math.floor(x * 2.6 + (row % 2) / 2) * 3.1, row * 5.7)),
    0x5d636c,
    0.7 * ease(0.3, 0, f),
  )
}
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
const sideWindows = [-1.13, -0.565, 0, 0.565, 1.13]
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
// The side gables are narrower, with a row of five windows over a broad door.
const narrow = 0.86
function gable(flank = false, dark = flank) {
  const q = flank ? narrow : 1
  const edge = slope.map(([x, y]) => [x * q, y] as [number, number])
  const shape = new T.Shape()
  shape.moveTo(-2.62 * q, base)
  shape.lineTo(2.62 * q, base)
  for (const [x, y] of edge.slice(1)) shape.lineTo(x, y)
  for (const [x, y] of edge.slice(1, -1).reverse()) shape.lineTo(-x, y)
  if (flank)
    for (const [x, w, y0, y1] of [
      ...sideWindows.map((x) => [x, 0.36, 3.79, 4.83]),
      [0, 3.04, base + 0.01, 3.12],
    ])
      shape.holes.push(
        new T.Path(
          [
            [-1, y0],
            [-1, y1],
            [1, y1],
            [1, y0],
          ].map(([k, y]) => new T.Vector2(x + (k * w) / 2, y)),
        ),
      )
  const face = painted(
    new T.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: false }).translate(0, 0, -0.42),
    wall,
  )
  const parts = [face]
  // Broad rolled coping, ending in an upturned lip beyond the wall.
  for (const s of both) {
    const line = [[2.98 * q, 5.62] as [number, number], ...edge]
    parts.push(
      sheet(
        line.length - 1,
        14,
        (u, v) => {
          const i = Math.round(u * (line.length - 1)),
            [x, y] = line[i],
            a = line[Math.max(0, i - 1)],
            b = line[Math.min(line.length - 1, i + 1)]
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
            nx = i === line.length - 1 ? 0 : (b[1] - a[1]) / l,
            ny = i === line.length - 1 ? 1 : -(b[0] - a[0]) / l
          // From the face of the wall round to the back, so that no sky shows between.
          const t = v * 5.25 - 1.56
          return [
            s * (x + nx * 0.105 * Math.sin(t)),
            y + ny * 0.105 * Math.sin(t),
            0.16 * Math.cos(t) + 0.03 - 0.4 * ease(0.75, 1, v),
          ]
        },
        pale,
        s > 0,
      ),
    )
  }
  // Sunk oval, then the society's interlaced M A A. CNAM-II-8 shows a dark opening
  // behind the letters on the north and west gables, and A47971S plaster on the south.
  if (dark)
    parts.push(
      painted(new T.CircleGeometry(1, 48).scale(0.59, 1.09, 1).translate(0, 6.66, 0.004), 0x2b2825),
    )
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
  if (flank) {
    // Dark rooms behind the openings, the course under the windows and glazing bars.
    parts.push(
      slab(0, base, -0.38, 3.9, 4.6, 0.04, 0x0b0a09),
      slab(0, 3.62, 0.03, 3.3, 0.09, 0.12, pale),
    )
    for (const x of sideWindows) parts.push(slab(x, 3.83, -0.2, 0.03, 1, 0.04, 0x6b5a4c))
    for (const x of [-0.75, 0, 0.75]) parts.push(slab(x, base, -0.3, 0.06, 2.65, 0.06, 0x2a211b))
  }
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
// Four narrow slated arms, steep on both sides, run from the gables and swell
// into a broad hub. The ridge was measured twice, from A47971S and A45557S
// (within 0.4 m of each other), and A46722S shows the north and south arms with
// the same curve. The air photograph gives the width and the length of each arm.
// Metres from the middle and height, before K.
const ridgeLine = new T.CatmullRomCurve3(
  [
    [0, 9.45],
    [0.9, 9.36],
    [1.8, 9.06],
    [2.6, 8.62],
    [3.9, 8.03],
    [5.3, 7.7],
    [7.4, 7.5],
  ].map(([x, y]) => new T.Vector3(x / K, y / K, 0)),
)
const roofEnd = 7.4 / K
// One slope of a ridge that reaches `from` one way and `to` the other.
// `wings` are the distances at which the main walls stop beside the side gables.
function arm(from: number, to: number, wings?: [number, number]) {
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
    120,
    100,
    (u, v) => {
      const along = (u - 0.5) * 2,
        x = along * roofEnd * 0.999,
        deep = (2.3 + 1.7 * ease(4.3, 2.3, Math.abs(x) * K)) / K
      const reach = along * (along < 0 ? from : to),
        rise = v ** 0.93 * 0.9 + 0.1 * v ** 3,
        // Beyond the main walls the slates stop on the returns of the side gables.
        edge = wings?.[along < 0 ? 0 : 1] ?? 0,
        wing = wings ? ease(edge - 0.15, edge, Math.abs(reach)) : 0,
        foot = 3.85 + 1.5 * wing
      return [reach, foot + (ridge(x) - foot) * rise, (deep + (2.36 - deep) * wing) * (1 - v)]
    },
    (x, y) => courses(x, y),
    false,
  )
}
// Gabled dormers at the corners of the hub, between the arms. Their ridges
// climb into the hub.
function dormer() {
  const w = 1.38,
    h = 3.15
  const parts = [
    painted(
      new T.ShapeGeometry(
        new T.Shape([
          new T.Vector2(-w * 0.93, 0),
          new T.Vector2(w * 0.93, 0),
          new T.Vector2(0, h * 0.94),
        ]),
      ),
      wall,
    ),
    // The shallow arch that A46722S just shows in the middle of the face.
    painted(new T.TorusGeometry(0.42, 0.04, 5, 16, Math.PI).translate(0, 0.35, 0.01), shade),
  ]
  for (const s of both) {
    parts.push(
      sheet(
        16,
        20,
        (u, v) => [s * w * (1 - v), h * v + 1.1 * u * v, 0.16 - 3.2 * u],
        (_x, y, z) => courses(z, y),
        s < 0,
      ),
      painted(
        new T.BoxGeometry(0.09, Math.hypot(w, h), 0.12)
          .rotateZ(s * Math.atan2(w, h))
          .translate((s * w) / 2, h / 2 - 0.03, 0.12),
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
function elevation(x0: number, x1: number, hole: Hole, shut = false) {
  const [a, b, sill, head] = hole,
    top = 3.78
  box((x0 + a) / 2, base, -0.12, a - x0, top - base, 0.24, wall)
  box((b + x1) / 2, base, -0.12, x1 - b, top - base, 0.24, wall)
  box((a + b) / 2, head, -0.12, b - a, top - head, 0.24, wall)
  if (sill > base + 0.1) box((a + b) / 2, base, -0.12, b - a, sill - base, 0.24, wall)
  if (shut) box((a + b) / 2, sill, -0.12, b - a, head - sill, 0.1, pale)
  else {
    curtain((a + b) / 2, sill, -0.2, b - a, head - sill)
    gate((a + b) / 2, sill, -0.05, b - a, head - sill)
  }
  for (let k = 1; !shut && k < Math.round((b - a) / 0.75); k++)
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
  box(0, 0, 0.47, 3.98, base, 0.98, shade)
  for (const s of both) group(s * 2.27, 0, 0.44, s * -58, () => box(0, 0, 0, 1.08, base, 0.14, shade))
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

// The bay of the north front is narrower and stands further out than the south
// one, with a single light and broad splayed sides. CNAM-II-8.
function northBay() {
  const half = 1.6,
    light = 1.1,
    out = 1.15,
    foot = 2.6
  const turn = (Math.atan2(out, foot - half) * 180) / Math.PI,
    side = Math.hypot(out, foot - half)
  box(0, 0, out / 2, 2 * half + 0.02, base, out + 0.06, shade)
  box(0, base, out / 2, 2 * half, 0.63, out, wall)
  box(0, 3.35, out / 2, 2 * half, 0.77, out, wall)
  for (const s of both) {
    group((s * (half + foot)) / 2, 0, out / 2, -s * turn, () => {
      box(0, 0, 0.02, side, base, 0.14, shade)
      box(0, base, -0.04, side, 3.77, 0.1, wall)
    })
    box((s * (half + light)) / 2, 0.98, out - 0.12, half - light, 2.37, 0.24, wall)
  }
  curtain(0, 0.98, out - 0.2, 2 * light, 2.37)
  gate(0, 0.98, out - 0.09, 2 * light, 2.37)
  box(0, 0.85, out + 0.02, 2 * light + 0.3, 0.13, 0.2, pale)
  relief('ama-bay', bayRoof, 0, 0, 0, 1, 1, 1, 0xffffff)
}

export function appliedArts() {
  // The front stops at 7.1 m west; the chamfer carries the east side to 9.2.
  // The west side stands out as well about its gable, and a corner is cut from
  // the north-east. CNAM-II-8 and the air photograph agree on all of it within
  // 0.3 m.
  const half = 7.1,
    side = { west: 8.65, east: 9.2 },
    // The two side gables stand a hand's breadth before these walls.
    out = { west: 8.95, east: 9.5 },
    west: [number, number] = [-6.08, 3.72],
    notch: [number, number] = [7.24, -9.1],
    // Along the chamfer, at the 39 degrees of the front plate.
    fall = Math.tan((38.95 * Math.PI) / 180),
    corner = front - (side.east - 5.55) * fall
  const slice = (y: number, h: number, out: number, tone: number) => {
    const ring = [
      [5.55, front],
      [side.east, corner],
      [side.east, notch[1]],
      [notch[0], notch[1]],
      [notch[0], -back],
      [-half, -back],
      [-half, west[0]],
      [-side.west, west[0]],
      [-side.west, west[1]],
      [-half, west[1]],
      [-half, front],
    ]
    const shape = new T.Shape(
      ring.map(([x, z]) => new T.Vector2(x + Math.sign(x) * out, -z - Math.sign(z - mid) * out)),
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
  const post = (x: number, z: number) => {
    box(x, base, z, 0.27, 4.98, 0.3, pale)
    box(x, base + 4.98, z, 0.31, 0.06, 0.34, pale)
  }
  // The short returns carry the same flutes as the fronts.
  const ribbed = (x0: number, x1: number) => {
    plain(x0, x1)
    const n = Math.max(1, Math.round((x1 - x0) / 0.75)),
      step = (x1 - x0) / n
    for (let i = 0; i < n; i++) fluted(x0 + (i + 0.5) * step, base, 0.004, step - 0.1, 3.4)
  }
  // Plain wall with its cornice, face at z = 0.
  const plain = (x0: number, x1: number) => {
    box((x0 + x1) / 2, base, -0.12, x1 - x0, 3.45, 0.24, wall)
    box((x0 + x1) / 2, 3.78, 0.05, x1 - x0, 0.16, 0.24, pale)
  }
  group(0, 0, front, 0, () => {
    elevation(-half, -2.62, [-5.68, -3.35, 1.03, 3.27])
    elevation(2.62, 5.55, [3.14, 4.55, base + 0.06, 2.99])
    relief('ama-gable', gable, 0, 0, 0, 1, 1, 1, 0xffffff)
    bay()
    rail(-half, -2.65)
    rail(2.65, 5.38)
    for (const x of [-half, 5.5]) post(x, 0)
  })
  // Chamfered corner, with the return rail that recedes in the plate.
  group((5.55 + side.east) / 2, 0, (front + corner) / 2, -38.95, () => {
    const reach = Math.hypot(side.east - 5.55, front - corner) / 2
    plain(-reach, reach)
    rail(-reach + 0.03, reach - 0.03)
  })
  // North, from CNAM-II-8: a door on the right of the bay. The plate shows no
  // opening on the left as far as the bay hides it, so that part stays shut.
  group(0, 0, -back, 180, () => {
    elevation(-notch[0], -2.62, [-4.9, -3.6, 1.03, 3.17], true)
    elevation(2.62, half, [3.95, 5.08, base + 0.06, 3.19])
    relief('ama-gable-north', () => gable(false, true), 0, 0, 0, 1, 1, 1, 0xffffff)
    northBay()
    rail(-notch[0], -2.65)
    rail(2.65, half)
    for (const x of [-notch[0], half]) post(x, 0)
  })
  const foot = 2.62 * narrow
  // West, seen in A46722S and CNAM-II-8. Along the wall x runs south. The first
  // opening is closed by a white shutter.
  group(0, 0, 0, 90, () => {
    group(0, 0, side.west, 0, () => {
      group(mid, 0, 0, 0, () => {
        relief('ama-side-gable', () => gable(true), 0, 0, out.west - side.west, 1, 1, 1, 0xffffff)
        // Its two returns, and the flat roof behind the slates.
        for (const s of both)
          box(s * (foot - 0.12), base, out.west - side.west - 0.57, 0.24, 5.1, 1.1, wall)
        box(0, 0, (out.west - side.west) / 2, 2 * foot + 0.12, base, out.west - side.west + 0.16, shade)
      })
      elevation(west[0], mid - foot, [-5.27, -3.87, 1.1, 3.17], true)
      elevation(mid + foot, west[1], [1.62, 2.84, 0.97, 3.22])
      rail(west[0], mid - foot)
      rail(mid + foot, west[1])
      for (const x of west) post(x, -0.05)
    })
    group(0, 0, half, 0, () => {
      ribbed(west[1], front)
      elevation(-back, west[0], [-9.05, -6.8, 0.87, 3.17])
      rail(west[1] + 0.1, front - 0.1)
      rail(-back + 0.1, west[0] - 0.1)
    })
  })
  for (const [z, turn] of [
    [west[1], 0],
    [west[0], 180],
  ])
    group(-(half + side.west) / 2, 0, z, turn, () => {
      const reach = (side.west - half) / 2
      ribbed(-reach, reach)
      rail(-reach + 0.03, reach - 0.03)
    })
  // East, taken to be the same but in one plane. Along the wall x runs north.
  group(0, 0, 0, 270, () => {
    group(0, 0, side.east, 0, () => {
      group(-mid, 0, 0, 0, () => {
        relief('ama-side-gable', () => gable(true), 0, 0, out.east - side.east, 1, 1, 1, 0xffffff)
        // Its two returns, and the flat roof behind the slates.
        for (const s of both)
          box(s * (foot - 0.12), base, out.east - side.east - 0.57, 0.24, 5.1, 1.1, wall)
        box(0, 0, (out.east - side.east) / 2, 2 * foot + 0.12, base, out.east - side.east + 0.16, shade)
      })
      elevation(-corner, -mid - foot, [-3.9, -2, 1.03, 3.27])
      elevation(-mid + foot, -notch[1], [5.5, 7.6, 1.03, 3.27])
      rail(-corner, -mid - foot)
      rail(-mid + foot, -notch[1])
      for (const x of [-mid + foot, -notch[1]]) post(x, -0.05)
    })
    group(0, 0, notch[0], 0, () => plain(-notch[1], back))
  })
  group((notch[0] + side.east) / 2, 0, notch[1], 180, () => {
    const reach = (side.east - notch[0]) / 2
    ribbed(-reach, reach)
    rail(-reach + 0.03, reach - 0.03)
  })

  const south = front - mid - 0.3,
    north = back + mid - 0.3
  const across = [out.west - 0.3, out.east - 0.3] as const
  relief('ama-roof-south', () => arm(...across, [side.west, side.east]), 0, 0, mid, 1, 1, 1, 0xffffff, 0)
  relief(
    'ama-roof-north',
    () => arm(across[1], across[0], [side.east, side.west]),
    0,
    0,
    mid,
    1,
    1,
    1,
    0xffffff,
    180,
  )
  relief('ama-roof-west', () => arm(north, south), 0, 0, mid, 1, 1, 1, 0xffffff, 90)
  relief('ama-roof-east', () => arm(south, north), 0, 0, mid, 1, 1, 1, 0xffffff, 270)
  // Four dormers turn a third of the way toward the corners: A47971S sees the
  // southern pair aslant and A46722S sees the south-western one nearly square.
  // CNAM-II-8 faces the north-western one, which stands a little further out.
  for (const w of both)
    for (const s of both)
      group(
        w * (s < 0 ? 4.05 : 3.75),
        0,
        mid + s * (s < 0 ? 3.45 : 3.8),
        -w * (90 - s * (s < 0 ? 43 : 32)),
        () => relief('ama-dormer', dormer, 0, 5.3, 0, 1, 1, 1, 0xffffff),
      )
  box(1.5, 9.4, mid + 0.2, 0.1, 2.4, 0.1, pale)
  // A47971S and A45557S disagree by about 0.6 m here. This lies between them.
  relief('ama-rotunda', rotunda, 6.6, 0, 7.2, 1.08, 1.03, 1.08, 0xffffff)
  hedge(8.1, 0, 8.75, 2.6, 0.7, 0.6)
  // The clipped hedge along the north front and round the corner, with a gap for
  // the door. CNAM-II-8 gives its top edge.
  hedge(-2.7, 0, -12.1, 8, 0.95, 0.65)
  hedge(-8, 0, -11.7, 1.5, 0.95, 0.65)
  hedge(-8.55, 0, -10.6, 0.65, 0.95, 1.6)
  hedge(-8.2, 0, -6.6, 1.9, 0.95, 0.6)
  hedge(-9.2, 0, -5, 0.6, 0.95, 3.2)
  // The clipped lawn and wired hedge between the front and the garden path.
  relief(
    'ama-lawn',
    () =>
      sheet(
        60,
        30,
        (u, v) => [
          (u - 0.5) * 15.6,
          0.26 + 0.05 * v - 0.26 * ease(0.985, 1, 2 * Math.abs(u - 0.5)),
          16.4 - 7.4 * v,
        ],
        (x, _y, z) => mix(0x4f4a34, 0x615a42, noise(x * 4, z * 4)),
      ),
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  grassPlot(
    'ama-turf',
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
