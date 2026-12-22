// Pavilion of the diamond trade, by Lambert, Saacké and Bailly: an eight-sided
// glass dome cut like a stone, over a silvered frieze, hoods of amber wire glass
// and columns hung with paste jewels. A47961S and A47963 show the door side and
// A47092S the workshop windows. The frieze is traced from the plates, and the
// badges, blinds and workshop are the photographed ones. Faces out
// of sight repeat the seen ones, and the north door is a guess: the south one
// is marked SORTIE.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Place } from '../model.ts'
import { both, group, relief } from '../kit.ts'
import { fuse, painted, sheet, slab, turned, type V3 } from '../southKit.ts'
import { cloud, mix, shade } from './plumet.ts'
import { polished, tile, type Panel } from './galleryWall.ts'
import { words } from './gardenPavilions.ts'
import { lift, lifted } from './lifts.ts'
import { surface } from './cathedralGlass.ts'
import { ironGates } from './ironGate.ts'
import { ground, heap } from './diamantaireFrieze.ts'
import { dome } from './diamantaireSites.ts'

const white = 0xe9e6dc,
  slate = 0x43464a,
  brass = 0x978b78,
  wall = dome.wall,
  y0 = dome.step,
  sill = 1.05,
  rail = 2.8,
  lintel = 3.66,
  head = 4.98
const eighth = Math.PI / 4

// A square bar between two points.
export function bar(a: V3, b: V3, w: number, paint: number, d = w) {
  const p = new T.Vector3(...a),
    q = new T.Vector3(...b)
  const g = new T.BoxGeometry(w, d, p.distanceTo(q))
  const m = new T.Matrix4()
    .lookAt(q, p, new T.Vector3(0, 1, 0.001))
    .setPosition(p.clone().add(q).multiplyScalar(0.5))
  return painted(g.applyMatrix4(m), paint)
}
// Flat polygon, wound to face the eye that sees its corners anticlockwise.
export function facet(points: V3[], paint: number | ((x: number, y: number, z: number) => number)) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
  g.setIndex(points.slice(2).flatMap((_, i) => [0, i + 1, i + 2]))
  g.computeVertexNormals()
  return painted(g, paint)
}

// Hood over each face: a ridge standing out from the wall and two leaves of
// amber glass running down to the columns.
const ridge: V3 = [0, 4.98, wall + 0.03],
  nose: V3 = [0, 5.02, 4.2]
const foot = (i: number): V3 => [i * 1.27, 2.62, wall + 0.1]
function hoodGlass() {
  const parts: T.BufferGeometry[] = []
  for (const i of both) {
    const out = new T.Vector3(...nose),
      top = new T.Vector3(...ridge),
      end = new T.Vector3(...foot(i))
    const long = end.clone().sub(top).normalize()
    const n = long.clone().cross(out.clone().sub(top)).normalize(),
      wide = n.clone().cross(long)
    const g = new T.BufferGeometry().setFromPoints(i > 0 ? [top, end, out] : [top, out, end])
    const uv = (i > 0 ? [top, end, out] : [top, out, end]).flatMap((p) => {
      const v = p.clone().sub(top)
      return [v.dot(long), v.dot(wide)]
    })
    g.computeVertexNormals()
    painted(g, 0x9a8145).setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    parts.push(g)
  }
  return clear(parts)
}
// Panes for the glass finish. fuse() drops the chart.
export function clear(parts: T.BufferGeometry[]) {
  const g = mergeGeometries(parts)
  g.name = surface
  return g
}
export function pane(w: number, h: number, x: number, y: number, z: number) {
  const g = new T.PlaneGeometry(w, h).toNonIndexed().translate(x, y + h / 2, z)
  painted(g, white)
  const far = Array.from({ length: 2 * g.attributes.position.count }, (_, i) => (i % 2 ? -99 : 0))
  g.setAttribute('uv', new T.Float32BufferAttribute(far, 2))
  return g
}
function hoodFrame() {
  const parts: T.BufferGeometry[] = []
  for (const i of both) {
    const low = foot(i)
    parts.push(bar(nose, low, 0.075, white, 0.05), bar(ridge, low, 0.05, shade(white, 0.85)))
    const at = (p: V3, t: number) => p.map((v, k) => v + (low[k] - v) * t) as V3
    // Four rods carry each leaf, the third a flat bar.
    for (const [t, w] of [
      [0.16, 0.014],
      [0.33, 0.014],
      [0.52, 0.035],
      [0.71, 0.014],
    ])
      parts.push(bar(at(nose, t), at(ridge, t), w, white))
  }
  parts.push(bar(ridge, nose, 0.05, white))
  return fuse(...parts)
}

const outline: [number, number][] = [
  [-1.412, 4.98],
  [-1.412, 2.62],
  [-1.27, 2.62],
  [-0.71, lintel],
  [0.71, lintel],
  [1.27, 2.62],
  [1.412, 2.62],
  [1.412, 4.98],
]
function cast(badge: Panel) {
  const place = (
    shape: T.BufferGeometry,
    name: Panel,
    x: number,
    y: number,
    w: number,
    h: number,
    z: number,
  ) => {
    // A whole rectangle gives the corners of the panel in the sheet.
    const from = tile(name, 0, 0, 1, 1).attributes.uv
    const u = from.getX(0),
      U = from.getX(1) - u,
      v = from.getY(2),
      V = from.getY(0) - v
    const p = shape.attributes.position,
      uv = shape.attributes.uv
    for (let i = 0; i < p.count; i++)
      uv.setXY(i, u + (U * (p.getX(i) - x)) / w, v + (V * (p.getY(i) - y)) / h)
    return shape.translate(0, 0, z)
  }
  const plaque = new T.Shape(badgeEdge.map(([x, y]) => new T.Vector2(x, y)))
  return polished([
    place(new T.ShapeGeometry(plaque).toNonIndexed(), badge, -0.24, 3.74, 0.48, 0.86, wall + 0.052),
  ])
}
const badgeEdge: [number, number][] = [
  [0.09, 4.52],
  [-0.09, 4.52],
  [-0.18, 4.34],
  [-0.18, 4.04],
  [-0.09, 3.84],
  [0.09, 3.84],
  [0.18, 4.04],
  [0.18, 4.34],
]
// Thickness of the badge, and a fillet round it.
function badgeRim() {
  return fuse(
    ...badgeEdge.map(([x, y], i) => {
      const [X, Y] = badgeEdge[(i + 1) % 8]
      return bar([x, y, wall + 0.03], [X, Y, wall + 0.03], 0.018, 0x5a4522, 0.05)
    }),
  )
}

const dado = (x: number, w: number) => [
  slab(x, y0, wall - 0.05, w, sill - y0 - 0.1, 0.1, slate),
  slab(x, y0, wall - 0.03, w, 0.1, 0.1, shade(slate, 0.8)),
]
// Workshop window: three lights, a transom and three more under the hood.
function windowFrame() {
  const z = wall - 0.02
  const parts = [
    ...dado(0, 2.5),
    slab(0, 0.42, wall + 0.005, 1.2, 0.26, 0.02, shade(slate, 1.12)),
    slab(0, 0.45, wall + 0.012, 1.12, 0.2, 0.02, shade(slate, 0.94)),
    slab(0, sill - 0.12, wall + 0.05, 2.42, 0.12, 0.24, 0xcfcabd),
    slab(0, rail - 0.03, z, 2.3, 0.06, 0.1, brass),
    slab(0, lintel - 0.03, z + 0.02, 1.5, 0.06, 0.1, 0xb9b4a6),
    slab(0, sill, z, 2.3, 0.04, 0.08, brass),
  ]
  for (const i of both) {
    parts.push(
      slab(i * 0.57, sill, z, 0.05, lintel - sill, 0.08, brass),
      slab(i * 1.14, sill, z, 0.06, rail - sill, 0.1, brass),
    )
    parts.push(bar([i * 1.2, rail, z], [i * 0.74, lintel, z], 0.05, 0xb9b4a6))
  }
  return fuse(...parts)
}
// The workshop and its lettering as A47092S shows them, or drawn blinds as in
// A47963, behind clear glass.
type Show = 'letters' | 'shown' | 'blind'
function windowBack(show: Show) {
  if (show === 'blind') {
    const cloth = (x: number, y: number) =>
      mix(0xcdcabe, 0xe0ddd1, 0.5 * cloud(x * 2, y * 2) + 0.25 * y - 0.35)
    return fuse(
      sheet(8, 6, (u, v): V3 => [(u - 0.5) * 2.26, sill + (rail - sill) * v, wall - 0.07], cloth),
      upperBlind(),
    )
  }
  return upperBlind()
}
const upperBlind = () =>
  sheet(
    6,
    2,
    (u, v): V3 => [(u - 0.5) * 2 * (1.2 - 0.46 * v), rail + (lintel - rail) * v, wall - 0.07],
    (x, y) => mix(0xc4c1b5, 0xd9d5c9, cloud(x * 2, y * 2)),
  )
const workshop = (show: 'letters' | 'shown') =>
  lifted([lift(show, 0, sill, 2.28, rail - sill, wall - 0.07)])
const windowPane = () => clear([pane(2.26, rail - sill, 0, sill, wall - 0.035)])

function doorFrame() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const stone = 0xc6c1b4,
    z = wall + 0.09
  for (const i of both) {
    add(slab(i * 0.6, y0, wall, 0.14, lintel - y0, 0.2, stone))
    add(...dado(i * 0.97, 0.6))
    // Post between the case and the column.
    add(slab(i * 1.29, sill, wall - 0.03, 0.26, rail - sill, 0.08, stone))
    add(slab(i * 0.95, sill - 0.12, wall + 0.09, 0.56, 0.12, 0.3, 0xcfcabd))
    // Narrow cases stand forward on either side of the door.
    for (const x of [0.7, 0.86, 1.16]) add(slab(i * x, sill, wall + 0.14, 0.03, 1.75, 0.03, white))
    for (const y of [sill, 2.77]) add(slab(i * 0.93, y, wall + 0.14, 0.48, 0.035, 0.04, white))
    for (let k = 1; k < 4; k++)
      add(slab(i * 0.93, sill + 0.17 * k, wall + 0.1, 0.44, 0.012, 0.12, 0xdedbd0))
    add(bar([i * 1.2, rail, wall], [i * 0.74, lintel, wall], 0.05, stone))
  }
  add(
    slab(0, lintel - 0.06, wall, 1.34, 0.08, 0.2, stone),
    slab(0, 2.7, wall - 0.03, 1.08, 0.95, 0.06, 0xd9d5ca),
  )
  add(slab(0, y0, wall + 0.04, 1.1, 0.1, 0.24, 0xb9b3a5))
  // Wrought grille, read from A47961S.
  const line = (x: number, y: number, X: number, Y: number, w = 0.02) =>
    add(bar([x, y, z], [X, Y, z], w, white, 0.025))
  for (const y of [2.74, 2.63, 0.4, 0.31]) line(-0.51, y, 0.51, y)
  line(-0.51, 0.24, 0.51, 0.24, 0.035)
  for (const i of both) {
    line(i * 0.5, 0.24, i * 0.5, 2.74, 0.03)
    line(i * 0.42, 0.24, i * 0.42, 2.74)
    line(i * 0.13, 0.24, i * 0.13, 2.74)
    line(i * 0.27, 2.63, i * 0.27, 2.74)
    line(i * 0.13, 2.63, -i * 0.13, 1.8)
    line(i * 0.13, 1.45, -i * 0.13, 0.4)
    line(i * 0.13, 1.8, i * 0.42, 1.45)
    line(i * 0.42, 1.8, i * 0.13, 1.45)
    for (const y of [1.8, 1.45, 1.05, 0.9, 0.75, 0.6]) line(i * 0.13, y, i * 0.5, y, 0.014)
  }
  // Small cast rose low on the right.
  add(
    painted(
      new T.TorusGeometry(0.055, 0.012, 5, 16).translate(0.89, 0.37, wall + 0.01),
      shade(slate, 1.4),
    ),
  )
  return fuse(...parts)
}
function doorGlass() {
  const parts = [slab(0, y0, wall - 0.5, 1.08, 2.95, 0.05, (_x, y) => mix(0x33332f, 0x4a4943, y / 3))]
  for (const i of both) {
    parts.push(slab(i * 0.55, y0, wall - 0.25, 0.05, 2.95, 0.5, 0x3a3935))
    parts.push(
      slab(i * 0.93, sill, wall + 0.05, 0.46, 1.74, 0.02, (x, y) =>
        mix(0x8c8b82, 0xc3c0b5, 0.35 * y - 0.3 + 0.3 * cloud(x * 5, y * 4)),
      ),
    )
    parts.push(
      facet(
        i > 0
          ? [
              [0.7, rail, wall - 0.03],
              [1.2, rail, wall - 0.03],
              [0.7, lintel, wall - 0.03],
            ]
          : [
              [-0.7, rail, wall - 0.03],
              [-0.7, lintel, wall - 0.03],
              [-1.2, rail, wall - 0.03],
            ],
        0xc9c5b9,
      ),
    )
  }
  // Slatted chairs stacked in the passage, seen through the grille.
  const wood = 0xcfc8b5
  for (const [x, z, h] of [
    [-0.24, wall - 0.3, 1.25],
    [0.18, wall - 0.36, 1.05],
  ]) {
    for (const i of both)
      parts.push(bar([x + i * 0.17, y0, z + 0.08], [x + i * 0.15, y0 + h, z - 0.06], 0.026, wood))
    for (let y = y0 + 0.3; y < y0 + h; y += 0.13) parts.push(slab(x, y, z, 0.32, 0.035, 0.02, wood))
  }
  return fuse(...parts)
}
const doorPane = () =>
  clear([
    pane(1.0, 2.4, 0, 0.26, wall + 0.07),
    ...both.map((i) => pane(0.44, 1.7, i * 0.93, sill + 0.03, wall + 0.13)),
  ])
// The south door was the way out.
function notice() {
  return fuse(
    slab(0, 1.24, wall + 0.12, 0.42, 0.68, 0.012, 0xe6e1d3),
    slab(1.4, 1.62, wall + 0.09, 0.27, 0.13, 0.015, 0xe6e1d3),
    ...words('SORTIE', 1.4, 1.65, 0.21, 0.065, 0.013, 0x3a3833).map((g) =>
      g.translate(0, 0, wall + 0.107),
    ),
  )
}

// Column at each corner: a dark shaft between two strings of oval cartouches,
// a beaded neck and an oval paste stone in a white setting.
function column() {
  const parts: T.BufferGeometry[] = [
    turned(
      [
        [0.2, y0],
        [0.2, 0.22],
        [0.16, 0.28],
        [0.13, 0.3],
        [0.13, 2.9],
        [0.15, 2.93],
        [0.15, 3.0],
        [0.11, 3.06],
        [0.09, 3.14],
        [0, 3.14],
      ],
      14,
      (_x, y) => (y < 2.92 ? slate : 0xd9d5c8),
    ),
  ]
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2
    parts.push(
      painted(
        new T.SphereGeometry(0.02, 6, 4).translate(0.155 * Math.cos(a), 3.02, 0.155 * Math.sin(a)),
        white,
      ),
    )
  }
  // A tall flat oval of closed rings, each touching the next.
  const [a, b] = [0.086, 0.1125]
  const cartouche = () => [
    turned(
      [
        [1, 0],
        [1, 0.55],
        [1, 0.55],
        [0.95, 0.75],
        [0.95, 0.75],
        [0, 0.75],
      ],
      26,
      0xb9b5a8,
    )
      .rotateX(Math.PI / 2)
      .scale(a, b, 0.03),
    ...[0.87, 0.58, 0.28].map((q) =>
      sheet(
        30,
        3,
        (u, v): V3 => {
          const t = u * 2 * Math.PI,
            r = q + 0.19 * (v - 0.5)
          return [r * a * Math.cos(t), r * b * Math.sin(t), v > 0.1 && v < 0.9 ? 0.034 : 0.022]
        },
        0xf4f1e8,
        true,
      ),
    ),
  ]
  for (const i of both)
    for (let k = 0; k < 12; k++)
      for (const g of cartouche()) parts.push(g.translate(0, 0.42 + k * 0.2215, 0.122).rotateY(i * 0.98))
  return fuse(...parts)
}
const stoneAt = 3.54
const oval = (i: number, a: number, b: number, z: number): V3 => {
  const t = ((i + 0.5) / 12) * Math.PI * 2
  // Corners of the setting, squarer than an ellipse.
  const k = 1 / Math.max(Math.abs(Math.cos(t)) ** 2.4 + Math.abs(Math.sin(t)) ** 2.4, 0.01) ** (1 / 2.4)
  return [a * k * Math.cos(t), stoneAt + b * k * Math.sin(t), z]
}
function jewelSetting() {
  const parts: T.BufferGeometry[] = []
  for (let i = 0; i < 12; i++) {
    const a = oval(i, 0.29, 0.42, 0.13),
      b = oval(i + 1, 0.29, 0.42, 0.13),
      c = oval(i, 0.165, 0.28, 0.2),
      d = oval(i + 1, 0.165, 0.28, 0.2)
    parts.push(bar(a, b, 0.028, white), bar(c, d, 0.022, white), bar(a, c, 0.018, white))
    const e = oval(i, 0.22, 0.33, 0),
      f = oval(i + 1, 0.22, 0.33, 0)
    parts.push(bar(a, e, 0.02, white), facet([e, f, b, a], 0x2b3446))
  }
  return fuse(...parts)
}
function jewel() {
  const parts: T.BufferGeometry[] = []
  const core: V3[] = []
  for (let i = 0; i < 12; i++) {
    core.push(oval(i, 0.165, 0.28, 0.2))
    parts.push(
      facet(
        [
          oval(i, 0.29, 0.42, 0.13),
          oval(i + 1, 0.29, 0.42, 0.13),
          oval(i + 1, 0.165, 0.28, 0.2),
          oval(i, 0.165, 0.28, 0.2),
        ],
        [0x171d2e, 0x262f47, 0x1c2338, 0x303b55][i % 4],
      ),
    )
  }
  parts.push(facet(core, 0x141927))
  const g = fuse(...parts)
  g.name = 'glazed jewel'
  return g
}

// Rings of the dome: corner radius and height.
const rings = [
  [3.512, 5.13],
  [3.355, 6.46],
  [2.678, 7.9],
  [1.216, 9.315],
]
// One of the eight sides, cut into a table and four bevels like a stone.
function cut(k: number) {
  const [r, y] = rings[k],
    [R, Y] = rings[k + 1]
  const s = Math.sin(eighth / 2),
    c = Math.cos(eighth / 2)
  const at = (u: number, v: number, out = 0): V3 => {
    const q = r + (R - r) * v
    return [(2 * u - 1) * q * s, y + (Y - y) * v + out * 0.3, q * c + out]
  }
  const low = k === 0 ? 0.24 : 0.2,
    high = 0.68
  return {
    outer: [at(0, 0), at(1, 0), at(1, 1), at(0, 1)],
    inner: [at(0.24, low, 0.05), at(0.76, low, 0.05), at(0.76, high, 0.05), at(0.24, high, 0.05)],
    foot: [at(0.5, 0), at(0.5, low, 0.05)],
  }
}
// Frosted panes, each a shade of its own, and hammered glass in the tables.
const glassTone = [0xebece6, 0xe3e5e0, 0xf0f0ea, 0xe6e8e3, 0xedeee7, 0xdee1dd]
function domeGlass(side: number) {
  const parts: T.BufferGeometry[] = []
  for (let k = 0; k < 3; k++) {
    const { outer, inner } = cut(k)
    for (let i = 0; i < 4; i++)
      parts.push(
        facet(
          [outer[i], outer[(i + 1) % 4], inner[(i + 1) % 4], inner[i]],
          glassTone[(i * 2 + k * 5 + side * 3) % 6],
        ),
      )
    parts.push(facet(inner, [0xd3d7d3, 0xcbd0cd, 0xd9dcd7][(k + side) % 3]))
  }
  return fuse(...parts)
}
// White glazing bars with a dark line of putty and shade on either side.
function domeRibs() {
  const parts: T.BufferGeometry[] = []
  const rib = (a: V3, b: V3, w: number, d: number) =>
    parts.push(bar(a, b, w + 0.014, 0x7b7c75, 0.024), bar(a, b, w, 0xf0eee6, d))
  for (let k = 0; k < 3; k++) {
    const { outer, inner, foot } = cut(k)
    rib(outer[1], outer[2], 0.05, 0.1)
    rib(outer[2], outer[3], 0.034, 0.07)
    for (let i = 0; i < 4; i++) {
      rib(inner[i], inner[(i + 1) % 4], 0.022, 0.06)
      rib(outer[i], inner[i], 0.022, 0.05)
    }
    if (!k) rib(foot[0], foot[1], 0.022, 0.05)
  }
  // Cornice under the glass.
  const s = Math.tan(eighth / 2)
  for (const [r, y, h] of [
    [3.44, 4.96, 0.05],
    [3.5, 5.01, 0.07],
    [3.42, 5.08, 0.06],
  ])
    parts.push(slab(0, y, r - 0.14, 2 * r * s, h, 0.28, 0xd3cfc3))
  return fuse(...parts)
}
function crown() {
  // Sheet cap and the boards of two vents left standing open.
  const r = 1.24
  const parts = [
    painted(new T.ConeGeometry(r, 0.1, 8, 1).rotateY(eighth / 2).translate(0, 9.36, 0), 0xb9bab5),
  ]
  for (const i of both)
    parts.push(
      painted(
        new T.BoxGeometry(0.75, 0.03, 0.3)
          .rotateZ(i * 0.16)
          .rotateY(0.5)
          .translate(i * 0.6, 9.5, 0.2 * i),
        0x8f8a7e,
      ),
    )
  parts.push(
    turned(
      [
        [0.05, 9.4],
        [0.05, 9.55],
        [0, 9.6],
      ],
      8,
      0x5b5a55,
    ),
  )
  return fuse(...parts)
}
function terrace() {
  const top = new T.CylinderGeometry(dome.terrace, dome.terrace, y0, 8, 1)
    .rotateY(eighth / 2)
    .translate(0, y0 / 2, 0)
  return fuse(
    painted(top.toNonIndexed(), (x, y, z) => mix(0xd3cdbf, 0xbeb7a8, cloud(x * 1.3, z * 1.3 + y))),
  )
}
// White posts and chains kept visitors off the workshop side.
function post(chain: boolean) {
  const parts: T.BufferGeometry[] = [
    turned(
      [
        [0.13, y0],
        [0.13, 0.2],
        [0.05, 0.24],
        [0.03, 0.3],
        [0.028, 0.98],
        [0.05, 1.0],
        [0.055, 1.05],
        [0.03, 1.1],
        [0, 1.1],
      ],
      10,
      0xdad6ca,
    ),
  ]
  let last: V3 | undefined
  for (let i = 0; chain && i <= 12; i++) {
    const t = i / 12,
      p: V3 = [t * 1.3, 0.97 - 0.17 * 4 * t * (1 - t), 0]
    if (last) parts.push(bar(last, p, 0.016, 0xc9c5b8))
    last = p
  }
  return fuse(...parts)
}

export function diamantaires(_p: Place) {
  const whole = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, w = 1, bearing = 0) =>
    relief('diamond-' + key, make, x, y, z, w, 1, 1, 0xffffff, bearing)
  whole('terrace', terrace)
  whole('crown', crown)
  for (let k = 0; k < 8; k++)
    group(0, 0, 0, k * 45, () => {
      whole('glass' + (k % 2), () => domeGlass(k % 2))
      whole('ribs', domeRibs)
      whole('hood', hoodFrame)
      whole('hood-glass', hoodGlass)
      whole('ground', () => ground(outline).translate(0, 0, wall))
      whole('heap', () => heap().translate(0, 0, wall))
      const badge = k % 2 ? 'badge1925' : 'badgeSD'
      whole(badge, () => cast(badge))
      whole('badge-rim', badgeRim)
      if (k % 4 === 0) {
        whole('door', doorFrame)
        whole('door-glass', doorGlass)
        whole('door-pane', doorPane)
        if (!k) whole('notice', notice)
      } else {
        // The workshop faced the avenue. Blinds are down on the west.
        const show: Show = k < 4 ? 'blind' : k % 2 ? 'shown' : 'letters'
        whole('window', windowFrame)
        whole('window-back' + (show === 'blind'), () => windowBack(show))
        if (show !== 'blind') whole('workshop-' + show, () => workshop(show))
        whole('window-pane', windowPane)
      }
      group(0, 0, 0, 22.5, () => {
        whole('column', column, 0, 0, dome.corner)
        whole('setting', jewelSetting, 0, 0, dome.corner)
        whole('jewel', jewel, 0, 0, dome.corner)
      })
    })
  group(-dome.x, 0, -dome.z, 0, ironGates)
  // Along the terrace edge on the avenue side, from north-east to south-east.
  const reach = dome.terrace * Math.cos(eighth / 2) - 0.22
  for (const k of [5, 6, 7])
    group(0, 0, 0, k * 45, () => {
      for (const i of [-1, 0, 1]) {
        const chain = k > 5 || i < 1
        whole('post' + chain, () => post(chain), i * 1.3 - 0.65, 0, reach)
      }
    })
  return true
}
