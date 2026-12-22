// Pavilion of the diamond trade, by Lambert, Saacké and Bailly: an eight-sided
// glass dome cut like a stone, over a silvered frieze, gilt hoods and columns
// hung with paste jewels. A47961S and A47963 show the door side and A47092S the
// workshop windows. The frieze and badges are the photographed ones. Faces out
// of sight repeat the seen ones, and the north door is a guess: the south one
// is marked SORTIE.
import * as T from 'three'
import type { Place } from '../model.ts'
import { both, group, relief } from '../kit.ts'
import { fuse, painted, sheet, slab, turned, type V3 } from '../southKit.ts'
import { cloud, mix, shade } from './plumet.ts'
import { polished, tile, type Panel } from './galleryWall.ts'
import { words } from './gardenPavilions.ts'
import { dome } from './diamantaireSites.ts'

const white = 0xe9e6dc,
  slate = 0x34373b,
  brass = 0x9b8a68,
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

// Hood of gilt wire glass over each face: a ridge standing out from the wall
// and two leaves running down to the columns.
const ridge: V3 = [0, 4.98, wall + 0.03],
  nose: V3 = [0, 5.02, 4.2]
function hood() {
  const parts: T.BufferGeometry[] = []
  const amber = (x: number, y: number) => mix(0xa87c34, 0xd8b066, cloud(x * 5 + 3, y * 5))
  for (const i of both) {
    const low: V3 = [i * 1.27, 2.62, wall + 0.1]
    const out = new T.Vector3(...nose),
      top = new T.Vector3(...ridge),
      end = new T.Vector3(...low)
    const e1 = end.clone().sub(top).normalize(),
      n = e1.clone().cross(out.clone().sub(top)).normalize(),
      e2 = n.clone().cross(e1)
    for (const face of both) {
      const o = (p: T.Vector3) =>
        p
          .clone()
          .addScaledVector(n, face * 0.004)
          .toArray() as V3
      // Split the leaf so that the mottle has somewhere to vary.
      const cut = 12
      for (let k = 0; k < cut; k++) {
        const a = k / cut,
          b = (k + 1) / cut
        const p = [
          top.clone().lerp(end, a),
          top.clone().lerp(end, b),
          out.clone().lerp(end, b),
          out.clone().lerp(end, a),
        ]
        parts.push(facet((face > 0 ? p : p.reverse()).map(o), amber))
      }
    }
    // Wire mesh of 155 mm hexagons, clipped to the leaf.
    const flat = (p: T.Vector3) => {
      const v = p.clone().sub(top)
      return [v.dot(e1), v.dot(e2)]
    }
    const corners = [flat(top), flat(end), flat(out)]
    const area = corners[1][0] * corners[2][1] - corners[1][1] * corners[2][0]
    const clip = (a: number[], b: number[]) => {
      let t0 = 0,
        t1 = 1
      for (let k = 0; k < 3; k++) {
        const [p, q] = [corners[k], corners[(k + 1) % 3]]
        const side = (v: number[]) =>
          Math.sign(area) * ((q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0]))
        const s = side(a),
          e = side(b)
        if (s < 0 && e < 0) return
        if (s < 0) t0 = Math.max(t0, s / (s - e))
        else if (e < 0) t1 = Math.min(t1, s / (s - e))
      }
      if (t1 - t0 < 0.02) return
      return [t0, t1].map((t) => {
        const u = a[0] + (b[0] - a[0]) * t,
          v = a[1] + (b[1] - a[1]) * t
        return top.clone().addScaledVector(e1, u).addScaledVector(e2, v).toArray() as V3
      })
    }
    const m = 0.155,
      r = m / Math.sqrt(3)
    for (let c = 0; c < 22; c++)
      for (let w = -1; w < 7; w++) {
        const u = c * 1.5 * r,
          v = Math.sign(corners[2][1]) * (w + 0.5 * (c % 2)) * m
        // Three edges a cell draw every wire once.
        for (let k = 0; k < 3; k++) {
          const a = (k * Math.PI) / 3,
            b = a + Math.PI / 3
          const s = clip(
            [u + r * Math.cos(a), v + r * Math.sin(a)],
            [u + r * Math.cos(b), v + r * Math.sin(b)],
          )
          if (s) parts.push(bar(s[0], s[1], 0.009, 0xe0d9c4, 0.016))
        }
      }
    parts.push(bar(nose, low, 0.075, white, 0.05), bar(ridge, low, 0.05, shade(white, 0.85)))
    const mid = 0.62
    parts.push(
      bar(
        out.clone().lerp(end, mid).toArray() as V3,
        top.clone().lerp(end, mid).toArray() as V3,
        0.035,
        white,
      ),
    )
  }
  parts.push(bar(ridge, nose, 0.05, white))
  return fuse(...parts)
}

function cast(badge: Panel) {
  // The frieze keeps to the outside of the hood and to the head of the window.
  const q = new T.Shape()
  const outline: [number, number][] = [
    [-1.39, 4.98],
    [-1.39, 2.62],
    [-1.27, 2.62],
    [-0.71, lintel],
    [0.71, lintel],
    [1.27, 2.62],
    [1.39, 2.62],
    [1.39, 4.98],
  ]
  outline.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)))
  const g = new T.ShapeGeometry(q)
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
  const plaque = new T.Shape()
  const edge: [number, number][] = [
    [-0.09, 4.52],
    [-0.18, 4.34],
    [-0.18, 4.04],
    [-0.09, 3.84],
    [0.09, 3.84],
    [0.18, 4.04],
    [0.18, 4.34],
    [0.09, 4.52],
  ]
  edge.forEach(([x, y], i) => (i ? plaque.lineTo(x, y) : plaque.moveTo(x, y)))
  return polished([
    place(g.toNonIndexed(), 'silver', -1.39, 2.62, 2.78, 2.36, wall).scale(1.0095, 1, 1),
    place(new T.ShapeGeometry(plaque).toNonIndexed(), badge, -0.24, 3.74, 0.48, 0.86, wall + 0.045),
  ])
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
  // Benches of the cutters, seen in September: vices, scales and small wheels.
  for (let k = 0; k < 9; k++) {
    const x = -1 + k * 0.25,
      h = 0.05 + 0.05 * ((k * 7) % 3)
    parts.push(
      turned(
        [
          [0.05, sill + 0.05],
          [0.05, sill + 0.05 + h],
          [0.02, sill + 0.07 + h],
          [0, sill + 0.07 + h],
        ],
        8,
        k % 3 ? 0x5d5a52 : 0xc7b88c,
      ).translate(x, 0, wall - 0.13),
    )
  }
  return fuse(...parts)
}
function windowGlass(lettered: boolean) {
  const room = (x: number, y: number) => {
    const t = (y - sill) / (lintel - sill)
    // White nets hang at the sides, and the room is dim behind.
    const net = Math.abs(x) > 0.72 ? 0.55 + 0.25 * Math.sin(x * 60) : 0
    return y > rail
      ? mix(0xbdbab0, 0xd6d2c6, cloud(x * 2, y * 2))
      : mix(mix(0x2b2d2c, 0x77756c, t * 0.9 + 0.2 * cloud(x * 3, y * 3)), 0xbcb9ae, net)
  }
  const parts = [
    sheet(28, 10, (u, v): V3 => [(u - 0.5) * 2.26, sill + (rail - sill) * v, wall - 0.05], room),
    sheet(
      8,
      4,
      (u, v): V3 => [(u - 0.5) * 2 * (1.2 - 0.46 * v), rail + (lintel - rail) * v, wall - 0.05],
      room,
    ),
  ]
  if (lettered) {
    const say = (t: string, x: number, y: number, w: number, h: number) =>
      parts.push(...words(t, x, y, w, h, h * 0.16, 0xf3f0e6).map((g) => g.translate(0, 0, wall - 0.04)))
    say('PIERRES PRÉCIEUSES', 0, 2.42, 0.86, 0.075)
    say('ET DES LAPIDAIRES', 0, 2.31, 0.76, 0.075)
    say('TAILLERIE DE DIAMANTS', 0, 2.05, 0.94, 0.07)
    for (const [t, x, w] of [
      ['SERTISSAGE', -0.85, 0.32],
      ['CLIVAGE', -0.35, 0.24],
      ['DEBRUTAGE', 0.27, 0.32],
      ['SCIAGE', 0.82, 0.24],
    ] as const)
      say(t, x, 1.56, w, 0.055)
  }
  const g = fuse(...parts)
  g.name = 'glazed diamond window'
  return g
}

function doorFrame() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const stone = 0xc6c1b4,
    z = wall + 0.09
  for (const i of both) {
    add(slab(i * 0.6, y0, wall, 0.14, lintel - y0, 0.2, stone))
    add(...dado(i * 0.97, 0.6))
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
    slab(0, 2.79, wall - 0.03, 1.08, 0.86, 0.06, 0xd9d5ca),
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
  const parts = [slab(0, y0, wall - 0.04, 1.08, 2.6, 0.05, (_x, y) => mix(0x1d1f20, 0x3d3f3e, y / 3))]
  for (const i of both) {
    parts.push(
      slab(i * 0.93, sill, wall + 0.05, 0.46, 1.74, 0.02, (x, y) =>
        mix(0x4f524f, 0xa9a89f, 0.35 * y - 0.3 + 0.3 * cloud(x * 5, y * 4)),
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
  const g = fuse(...parts)
  g.name = 'glazed diamond door'
  return g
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
  const cartouche = () => {
    const g = [painted(new T.SphereGeometry(1, 12, 6).scale(0.088, 0.106, 0.035), 0xd4d2c9)]
    for (const r of [0.8, 0.45])
      g.push(
        painted(
          new T.TorusGeometry(r, 0.12, 4, 14)
            .scale(0.088, 0.106, 0.09)
            .translate(0, 0, 0.024 + (1 - r) * 0.016),
          white,
        ),
      )
    return g
  }
  for (const i of both)
    for (let k = 0; k < 12; k++)
      for (const g of cartouche()) parts.push(g.translate(0, 0.33 + k * 0.221, 0.135).rotateY(i * 1.02))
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
        i % 2 ? 0x232d47 : 0x2c3856,
      ),
    )
  }
  parts.push(facet(core, 0x1b2338))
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
function domeGlass() {
  const parts: T.BufferGeometry[] = []
  for (let k = 0; k < 3; k++) {
    const { outer, inner } = cut(k)
    const tone = [0xd6d9d6, 0xc9cdcb, 0xdfe1dc, 0xcdd1cf]
    for (let i = 0; i < 4; i++)
      parts.push(facet([outer[i], outer[(i + 1) % 4], inner[(i + 1) % 4], inner[i]], tone[i]))
    // Hammered glass in the table.
    const [a, b, c, d] = inner
    parts.push(
      sheet(
        10,
        6,
        (u, v): V3 =>
          [0, 1, 2].map(
            (j) => (a[j] * (1 - u) + b[j] * u) * (1 - v) + (d[j] * (1 - u) + c[j] * u) * v,
          ) as V3,
        (x, y) => mix(0xaeb5b4, 0xd3d7d4, cloud(x * 17, y * 17)),
      ),
    )
  }
  const g = fuse(...parts)
  g.name = 'glazed diamond dome'
  return g
}
function domeRibs() {
  const parts: T.BufferGeometry[] = []
  for (let k = 0; k < 3; k++) {
    const { outer, inner, foot } = cut(k)
    const at = (i: number) => outer[i % 4]
    parts.push(bar(at(1), at(2), 0.065, white), bar(at(2), at(3), 0.05, white))
    for (let i = 0; i < 4; i++)
      parts.push(
        bar(inner[i], inner[(i + 1) % 4], 0.034, 0xc9c8c0, 0.05),
        bar(at(i), inner[i], 0.034, white, 0.05),
      )
    if (!k) parts.push(bar(foot[0], foot[1], 0.03, white))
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
function post() {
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
  for (let i = 0; i <= 12; i++) {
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
      whole('glass', domeGlass)
      whole('ribs', domeRibs)
      whole('hood', hood)
      const badge = k % 2 ? 'badge1925' : 'badgeSD'
      whole(badge, () => cast(badge))
      if (k % 4 === 0) {
        whole('door', doorFrame)
        whole('door-glass', doorGlass)
      } else {
        whole('window', windowFrame)
        const lettered = k % 2 === 0
        whole('window-glass' + lettered, () => windowGlass(lettered))
      }
      group(0, 0, 0, 22.5, () => {
        whole('column', column, 0, 0, dome.corner)
        whole('setting', jewelSetting, 0, 0, dome.corner)
        whole('jewel', jewel, 0, 0, dome.corner)
      })
    })
  // Along the terrace edge on the avenue side, from north-east to south-east.
  const reach = dome.terrace * Math.cos(eighth / 2) - 0.22
  for (const k of [5, 6, 7])
    group(0, 0, 0, k * 45, () => {
      for (const i of [-1, 0, 1]) whole('post', post, i * 1.3 - 0.65, 0, reach)
    })
  return true
}
