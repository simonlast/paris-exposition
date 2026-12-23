// Pavilion of the diamond trade, by Lambert, Saacké and Bailly: an eight-sided
// glass dome cut like a stone, over a silvered frieze, hoods of amber wire glass
// and columns hung with paste jewels. A47961S and A47963 show the door side and
// A47092S the workshop windows. The frieze is traced from the plates, and the
// badges are drawn from A47963. The blinds and workshop are the photographed ones. Faces out
// of sight repeat the seen ones, and the north door is a guess: the south one
// is marked SORTIE.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Place } from '../model.ts'
import { both, group, relief, sized } from '../kit.ts'
import { exitPlate, plaque } from '../signs/diamond.ts'
import { solid } from '../signs/solid.ts'
import { taillerie } from '../signs/taillerie.ts'
import { clamp, fuse, painted, sheet, slab, turned, type V3 } from '../southKit.ts'
import { cloud, mix, shade } from './plumet.ts'
import { lift, lifted } from './lifts.ts'
import { surface } from './cathedralGlass.ts'
import { ironGates } from './ironGate.ts'
import { kiosks } from './kiosk.ts'
import { ground, heap } from './diamantaireFrieze.ts'
import { dome } from './diamantaireSites.ts'

const white = 0xe9e6dc,
  slate = 0x5c616a,
  brass = 0xc4b79c,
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
    painted(g, 0x93815a).setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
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
    parts.push(bar(nose, low, 0.052, white, 0.045), bar(ridge, low, 0.036, shade(white, 0.85)))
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
      return bar([x, y, wall + 0.03], [X, Y, wall + 0.03], 0.012, 0x8f8062, 0.05)
    }),
  )
}

const dado = (x: number, w: number) => [
  slab(x, y0, wall - 0.05, w, sill - y0 - 0.1, 0.1, slate),
  slab(x, y0, wall - 0.03, w, 0.1, 0.1, shade(slate, 0.8)),
]
// Dark returns behind each column. The walls stop short of its ornaments.
const corners = () =>
  both.map((i) => slab(i * 1.27, y0, wall - 0.14, 0.32, rail - y0, 0.04, shade(slate, 0.7)))
// A run of cut stone, each block a tone of its own with an open joint after it.
function blocks(at: V3, size: V3, count: number, upright: boolean, paint: number) {
  const [w, h, d] = size,
    gap = 0.005
  return Array.from({ length: count }, (_, k) => {
    const tone = mix(shade(paint, 0.9), paint, 0.2 + 0.8 * cloud(at[0] * 7 + k * 3.1, at[1] * 5 + k))
    const wear = (x: number, y: number, z: number) =>
      shade(tone, 0.94 + 0.1 * cloud(x * 9 + z * 7, y * 9))
    return upright
      ? slab(at[0], at[1] + (h * k) / count, at[2], w, h / count - gap, d, wear)
      : slab(at[0] + w * ((k + 0.5) / count - 0.5), at[1], at[2], w / count - gap, h, d, wear)
  })
}
// Workshop window: three lights, a transom and three more under the hood.
function windowFrame() {
  const z = wall - 0.02
  const parts = [
    ...dado(0, 2.34),
    ...corners(),
    slab(0, 0.42, wall + 0.005, 1.2, 0.26, 0.02, shade(slate, 1.12)),
    slab(0, 0.45, wall + 0.012, 1.12, 0.2, 0.02, shade(slate, 0.94)),
    ...blocks([0, sill - 0.12, wall + 0.05], [2.32, 0.12, 0.24], 3, false, 0xd8d3c6),
    slab(0, rail - 0.013, z, 2.3, 0.026, 0.06, brass),
    slab(0, lintel - 0.03, z + 0.02, 1.5, 0.06, 0.1, 0xb9b4a6),
    slab(0, sill, z, 2.3, 0.03, 0.06, brass),
  ]
  for (const i of both) {
    parts.push(
      slab(i * 0.57, sill, z, 0.024, lintel - sill, 0.055, brass),
      slab(i * 1.14, sill, z, 0.034, rail - sill, 0.07, brass),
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
    // Holland cloth in three widths, drawn taut on its rollers, so that it is flat
    // but for a slight pucker. The sun has yellowed it a little toward the foot.
    const fold = (x: number) =>
      0.5 * Math.sin(x * 17 + 1.3 * Math.sin(x * 5)) + 0.5 * Math.sin(x * 41 + 2)
    const cloth = (x: number, y: number) =>
      shade(
        mix(0xe6e0d0, 0xf3efe3, (y - sill) / 1.4 + 0.12 * (cloud(x * 1.2, y * 9) - 0.5)),
        (Math.abs(((x + 1.13) / 0.753) % 1) < 0.02 ? 0.86 : 1) * (0.992 + 0.008 * fold(x)),
      )
    return fuse(
      sheet(
        72,
        5,
        (u, v): V3 => {
          const x = (u - 0.5) * 2.26
          return [x, sill + (rail - sill) * v, wall - 0.075 + 0.0012 * fold(x) * (1.2 - v)]
        },
        cloth,
      ),
      slab(0, sill + 0.02, wall - 0.066, 2.2, 0.035, 0.014, 0xbdb39c),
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
    (x, y) => mix(0xe8e5da, 0xf6f4ea, cloud(x * 2, y * 2)),
  )
const workshop = (show: 'letters' | 'shown') =>
  lifted([lift(show, 0, sill, 2.28, rail - sill, wall - 0.07)])
// The painted words stand on the glass itself, a hand in front of the workshop. A47093S has
// traces of the same lines on the next window.
const words = () => painted(solid(taillerie(), 0, 0).translate(0, sill, wall - 0.033), 0xf1ecdc)
const windowPane = () => clear([pane(2.26, rail - sill, 0, sill, wall - 0.035)])

function doorFrame() {
  const parts: T.BufferGeometry[] = corners()
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const stone = 0xd3cec1,
    z = wall + 0.09
  for (const i of both) {
    add(...blocks([i * 0.6, y0, wall], [0.14, lintel - y0, 0.2], 5, true, stone))
    add(slab(i * 0.6, y0, wall, 0.12, lintel - y0, 0.18, shade(stone, 0.6)))
    add(...dado(i * 0.92, 0.5))
    // Post between the case and the column.
    add(slab(i * 1.2, sill, wall - 0.12, 0.08, rail - sill, 0.08, stone))
    add(...blocks([i * 0.92, sill - 0.12, wall + 0.09], [0.5, 0.12, 0.3], 1, false, 0xd8d3c6))
    // The back of the case closes it against the light of the room.
    add(slab(i * 1.0, sill - 0.04, wall - 0.17, 0.72, rail - sill + 0.12, 0.03, 0x5d5a50))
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
const notice = () =>
  fuse(
    slab(0, 1.09, wall + 0.12, 0.47, 0.78, 0.012, 0xe6e1d3),
    exitPlate().translate(1.43, 1.685, wall + 0.09),
  )

// Column at each corner, read from A47963: a round slate shaft in drums, two
// strings of ten upright ovals that follow its curve, a ring of beads and a
// pale bulb that carries the paste stone.
const shaft = 0.16
function column() {
  const joint = (y: number): [number, number][] => [
    [shaft, y - 0.004],
    [shaft - 0.005, y - 0.002],
    [shaft - 0.005, y + 0.002],
    [shaft, y + 0.004],
  ]
  const parts: T.BufferGeometry[] = [
    turned(
      [
        [0.205, y0],
        [0.205, 0.2],
        [0.19, 0.225],
        [0.176, 0.23],
        [0.176, 0.27],
        [shaft, 0.28],
        ...joint(0.95),
        ...joint(1.72),
        ...joint(2.4),
        ...joint(2.66),
        [shaft, 2.93],
        [0.172, 2.935],
        [0.172, 2.955],
        [0.158, 2.96],
        [0.158, 3.0],
        [0.14, 3.045],
        [0.105, 3.08],
        [0.075, 3.105],
        [0.062, 3.14],
        [0.07, 3.2],
        [0, 3.2],
      ],
      28,
      (x, y, z) =>
        y > 0.275 && y < 2.93
          ? shade(slate, 0.9 + 0.2 * cloud(x * 9 + z * 5, y * 2.3))
          : mix(0xc9c4b6, 0xdedace, cloud(x * 12 + z * 9, y * 9)),
    ),
  ]
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * Math.PI * 2
    parts.push(
      painted(
        new T.SphereGeometry(0.0165, 7, 5).translate(0.17 * Math.cos(a), 2.976, 0.17 * Math.sin(a)),
        white,
      ),
    )
  }
  // Section of an oval from its middle to its edge: share of the radius, and
  // height above the shaft. Three grooves leave four raised bands.
  const section: [number, number][] = [[0, 0.022]]
  for (const q of [0.29, 0.54, 0.79])
    section.push([q - 0.035, 0.022], [q - 0.02, 0.011], [q + 0.02, 0.011], [q + 0.035, 0.022])
  section.push([0.96, 0.022], [1, 0.016], [1, -0.004])
  const pitch = 0.262,
    a = 0.084,
    b = pitch / 2 - 0.001
  // Each was pressed and set by hand, so none quite repeats its neighbour.
  const oval = (side: number, k: number) => {
    const n = 7 * k + 3 * side,
      lean = 0.05 * Math.sin(n * 1.9),
      fat = 1 + 0.05 * Math.sin(n * 2.7)
    return sheet(
      36,
      section.length - 1,
      (u, v): V3 => {
        const [q, h] = section[Math.round(v * (section.length - 1))]
        const t = -u * 2 * Math.PI,
          c = Math.cos(t),
          s = Math.sin(t),
          cut = 1 + (v > 0 && v < 1 ? 0.03 * Math.sin(3 * t + n) + 0.015 * Math.sin(9 * t + 2 * n) : 0)
        const e = q / (Math.abs(c) ** 2.5 + Math.abs(s) ** 2.5) ** 0.4
        const turn = side + (a * fat * cut * e * c + lean * b * e * s) / shaft
        return [
          (shaft + h) * Math.sin(turn),
          0.291 + pitch * (k + 0.5) + b * cut * e * s,
          (shaft + h) * Math.cos(turn),
        ]
      },
      (x, y, z) =>
        shade(
          Math.hypot(x, z) < shaft + 0.013 ? 0x9d988b : 0xeeeae0,
          (0.84 + 0.2 * cloud(x * 20 + z * 9, y * 14)) *
            (cloud(x * 61 + z * 47, y * 58) > 0.78 ? 0.78 : 1),
        ),
    )
  }
  for (const i of both) for (let k = 0; k < 10; k++) parts.push(oval(i * 0.99, k))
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

// Rings of the dome: corner radius and height, from A47963 and A45560S together.
const rings = [
  [3.564, 5.131],
  [3.28, 6.579],
  [2.608, 8.106],
  [1.209, 9.636],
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
const glassTone = [0xd9dbd6, 0xcfd2ce, 0xe0e1dc, 0xd3d6d2, 0xdcddd7, 0xc9cdca]
function domeGlass(side: number, shaded: boolean) {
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
    parts.push(facet(inner, [0xc2c7c4, 0xb8bebc, 0xc9cdc9][(k + side) % 3]))
    // The sun behind the dome comes through frosted glass, so the sides turned
    // away from it stay nearly as pale as the rest. They take the light of the
    // open sky over them in place of what comes through.
    if (shaded)
      for (const g of parts.slice(-5)) {
        // Matt and a shade under white, each pane still a little its own.
        const tint = g.attributes.color.array
        for (let i = 0; i < tint.length; i += 4)
          for (let c = 0; c < 3; c++) tint[i + c] = 118 + 0.6 * tint[i + c]
        const n = g.attributes.normal
        const v = new T.Vector3()
        for (let i = 0; i < n.count; i++) {
          v.fromBufferAttribute(n, i)
            .normalize()
            .lerp(new T.Vector3(0, 1, 0), 0.5)
            .normalize()
          n.setXYZ(i, v.x, v.y, v.z)
        }
      }
  }
  return fuse(...parts)
}
// Slim glazing bars with a line of grey putty on either side. Seen against the
// sky, on the sides away from the sun, they draw the facets in grey, as in A47963.
function domeRibs(shaded: boolean) {
  const parts: T.BufferGeometry[] = []
  const rib = (a: V3, b: V3, w: number, d: number) =>
    parts.push(
      bar(a, b, w + 0.012, shaded ? 0x66685f : 0x7b7c74, 0.02),
      bar(a, b, w * 0.9, shaded ? 0x898b83 : 0xe9e7df, d * 0.6),
    )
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
  // Behind the light they are seen against the open sky, like the panes there.
  if (shaded)
    for (const g of parts) {
      const n = g.attributes.normal,
        v = new T.Vector3()
      for (let i = 0; i < n.count; i++) {
        v.fromBufferAttribute(n, i)
          .normalize()
          .lerp(new T.Vector3(0, 1, 0), 0.6)
          .normalize()
        n.setXYZ(i, v.x, v.y, v.z)
      }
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
// Low sheet roof that closes the top, with a lid over each of its eight sides to
// let the warm air out. A47092S has the eastern one propped open, and A47963 and
// A45560S the edges of the others.
function crown() {
  const [r, y] = rings[3],
    apex = 10.24,
    reach = r * Math.cos(eighth / 2)
  const slope = Math.atan2(apex - y, reach)
  const lead = (x: number, h: number, z: number) =>
    mix(0x9fa19d, 0xc6c7c1, cloud(x * 6 + 3, z * 6 + h * 4))
  const parts = [
    painted(
      new T.ConeGeometry(r, apex - y, 8, 1, true).rotateY(eighth / 2).translate(0, (apex + y) / 2, 0),
      lead,
    ),
  ]
  for (let k = 0; k < 8; k++) {
    const open = k === 2 ? 1 : 0
    const board = [
      // The board, wider at its foot, and the stay that holds it.
      painted(
        new T.CylinderGeometry(0.3 / Math.SQRT2, 0.56 / Math.SQRT2, 0.5, 4, 1)
          .rotateY(Math.PI / 4)
          .scale(1, 1, 0.045)
          .rotateX(slope - Math.PI / 2 + 0.02 + 0.3 * open)
          .translate(0, y + (apex - y) * 0.46 + 0.055 + 0.1 * open, reach * 0.58),
        lead,
      ),
      ...(open ? [bar([0, y + 0.12, reach * 0.8], [0, y + 0.3, reach * 0.74], 0.02, 0x6a6963)] : []),
    ]
    for (const g of board) parts.push(g.rotateY(k * eighth))
  }
  parts.push(
    turned(
      [
        [0.05, apex - 0.05],
        [0.05, apex + 0.12],
        [0, apex + 0.2],
      ],
      8,
      0x5b5a55,
    ),
  )
  return fuse(...parts)
}
// Octagon of cut slabs with open joints, on a darker bed.
function terrace() {
  const r = dome.terrace
  const parts = [
    painted(
      new T.CylinderGeometry(r, r, y0 - 0.014, 8, 1)
        .rotateY(eighth / 2)
        .translate(0, (y0 - 0.014) / 2, 0),
      0xd2ccbe,
    ),
  ]
  const reach = r * Math.cos(eighth / 2)
  const long = 1.12,
    deep = 0.74,
    gap = 0.004
  for (let j = -7; j < 7; j++)
    for (let i = -6; i < 6; i++) {
      const x = (i + (j % 2 ? 0.5 : 0)) * long,
        z = j * deep
      let shape: [number, number][] = [
        [x + gap, z + gap],
        [x + long - gap, z + gap],
        [x + long - gap, z + deep - gap],
        [x + gap, z + deep - gap],
      ]
      // Trim to each side of the octagon.
      for (let k = 0; k < 8 && shape.length; k++) {
        const c = Math.cos(k * eighth),
          s = Math.sin(k * eighth)
        const over = ([p, q]: [number, number]) => p * c + q * s - reach
        shape = shape.flatMap((p, n) => {
          const next = shape[(n + 1) % shape.length],
            a = over(p),
            b = over(next)
          const cut: [number, number][] =
            a < 0 !== b < 0
              ? [[p[0] + ((next[0] - p[0]) * a) / (a - b), p[1] + ((next[1] - p[1]) * a) / (a - b)]]
              : []
          return a < 0 ? [p, ...cut] : cut
        })
      }
      if (shape.length < 3) continue
      const g = new T.ExtrudeGeometry(new T.Shape(shape.map(([p, q]) => new T.Vector2(p, -q))), {
        depth: 0.014,
        bevelEnabled: false,
      })
        .rotateX(-Math.PI / 2)
        .translate(0, y0 - 0.014, 0)
      g.deleteAttribute('uv')
      const tone = mix(0xd2ccbe, 0xe6e1d6, cloud(i * 2.7 + 9, j * 3.3))
      parts.push(painted(g, (p, _y, q) => shade(tone, 0.95 + 0.08 * cloud(p * 3, q * 3))))
    }
  return fuse(...parts)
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

// Canvas blinds hung out over the windows toward the avenue (A45560S; A47963
// has the edge of one on the south-east side).
const blindTop = 2.84,
  blindFoot = 2.04,
  blindOut = 0.98
function awning() {
  const half = 1.13,
    from = wall + 0.1
  const cloth = (side: number) =>
    sheet(
      26,
      8,
      (u, v): V3 => {
        const x = (u - 0.5) * 2 * half,
          slack = 0.035 * Math.sin(Math.PI * v) * (1 + 0.35 * Math.cos(u * 19))
        return [
          x,
          blindTop + (blindFoot - blindTop) * v - slack - side * 0.004,
          from + (blindOut - 0.1) * v,
        ]
      },
      (x, y) => {
        const seam = Math.abs((((x + 5) / 0.38) % 1) - 0.5) > 0.47 ? 0.86 : 1
        const v = (blindTop - y) / (blindTop - blindFoot)
        return shade(mix(0xb0774e, 0xd2a678, clamp(0.25 + v + 0.25 * cloud(x * 2, y * 3))), seam)
      },
      side > 0,
    )
  const parts: T.BufferGeometry[] = [cloth(0), cloth(1)]
  parts.push(
    // Hem with its lath, and the roller box under the lintel.
    slab(0, blindFoot - 0.055, wall + blindOut, 2 * half, 0.06, 0.018, 0xb77f49),
    slab(0, blindTop - 0.03, wall + 0.07, 2 * half + 0.06, 0.1, 0.1, 0x8d8779),
  )
  for (const i of both)
    parts.push(
      bar(
        [i * (half + 0.02), 1.98, wall + 0.08],
        [i * (half + 0.02), blindFoot - 0.02, wall + blindOut],
        0.022,
        0x2f2d2b,
      ),
    )
  return fuse(...parts)
}

export function diamantaires(_p: Place) {
  sized(dome.scale, pavilion, dome.rise)
  group(-dome.x, 0, -dome.z, 0, () => {
    ironGates()
    kiosks()
  })
  return true
}
function pavilion() {
  const whole = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, w = 1, bearing = 0) =>
    relief('diamond-' + key, make, x, y, z, w, 1, 1, 0xffffff, bearing)
  whole('terrace', terrace)
  whole('crown', crown)
  for (let k = 0; k < 8; k++)
    group(0, 0, 0, k * 45, () => {
      const shaded = k > 0 && k < 5
      whole('glass' + (k % 2) + shaded, () => domeGlass(k % 2, shaded))
      whole('ribs' + shaded, () => domeRibs(shaded))
      whole('hood', hoodFrame)
      whole('hood-glass', hoodGlass)
      whole('ground', () => ground(outline).translate(0, 0, wall))
      whole('heap', () => heap().translate(0, 0, wall))
      const mark = k % 2 ? 'year' : 'monogram'
      whole(mark, () => plaque(mark, wall + 0.034))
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
        if (show !== 'blind') {
          whole('workshop-' + show, () => workshop(show))
          whole('words', words)
        }
        whole('window-pane', windowPane)
        if (k > 4) whole('awning', awning)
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
      for (const i of [-1, 0, 1]) {
        const chain = k > 5 || i < 1
        whole('post' + chain, () => post(chain), i * 1.3 - 0.65, 0, reach)
      }
    })
}
