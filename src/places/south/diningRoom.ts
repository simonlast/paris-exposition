// Dining room of the Hôtel du Collectionneur, north-west corner. Solved from plate
// 20 of Ruhlmann's album (camera to about 2 px) and checked against the frontal view
// in La Construction moderne of 3 January 1926, plate 54, and the plan there. That
// article names the stuffs: walls faced in red-brown Lap, a mantel of black marble,
// bands of silver-flecked grey under the ceiling, furniture of American walnut with
// silver rings, seats in grey velvet. Colours beyond its words are inferred.
// x runs east from the window wall, z south from the tapestry, y up from the floor.
import * as T from 'three'
import { both, group } from '../../kit/kit.ts'
import { paintedForm, painting } from '../../kit/paintings.ts'
import { clamp, ease, fuse, painted, sheet, slab, turned, type V3 } from '../../kit/southKit.ts'
import { named, put } from './grandSalon.ts'
import { dining } from './hotelSites.ts'
import panel from './janniotPanel.json' with { type: 'json' }
import { cloud, mix, shade } from './plumet.ts'
import { cloth, leg, pad, plank, polished } from './salonFurniture.ts'

const { w: W, d: D, window: light, piers, head } = dining
const silver = 0xb9b7ae
type Paint = (x: number, y: number, z: number) => number
// Lap, a polished cement: deep red-brown, clouded, with darker runs.
const lap: Paint = (x, y, z) =>
  mix(
    0x1a0e0a,
    0x40251a,
    clamp(0.42 + 0.5 * cloud((x + z) * 3.2, y * 1.7) + 0.35 * cloud((x - z) * 13, y * 9 + x)),
  )
// American walnut, dark, its burr in small swirls.
const walnut: Paint = (x, y, z) =>
  mix(
    0x120a06,
    0x352014,
    clamp(
      0.4 + 0.5 * cloud((x + z) * 14, y * 9 + (x - z) * 5) + 0.35 * cloud((x - z) * 55, (y + x) * 48),
    ),
  )
const faced = (...parts: T.BufferGeometry[]) => named('glazed lap', fuse(...parts))

// A flat piece of wall between two corners of its rectangle, cut fine for its tone.
type Face = 'east' | 'west' | 'north' | 'south'
function face(way: Face, at: number, a: number, A: number, y: number, Y: number, paint: Paint) {
  const cut = (l: number) => Math.max(1, Math.round(l / 0.05))
  return sheet(
    cut(A - a),
    cut(Y - y),
    (u, v) => {
      const q = a + (A - a) * u,
        h = y + (Y - y) * v
      return way === 'east' || way === 'west' ? [at, h, q] : [q, h, at]
    },
    paint,
    // Named after the side it looks to.
    way === 'east' || way === 'north',
  )
}
const wallTop = 3.4
// Over the tapestry the two lower bands of the cornice stop, and the wall runs higher.
const bay = { x: 0.45, X: 3.52 }
const hearth = { z: 3.15, wide: 1.55, leg: 0.25, high: 0.95 }
const breast = { x: W - 0.12, z: 2.24, Z: 3.88 }
function walls() {
  const parts: T.BufferGeometry[] = []
  // Tall slabs of Lap side by side, each a little before or behind the next.
  const slabs = (way: Face, at: number, out: number, cuts: number[], y = 0, Y = wallTop) => {
    // A dark back closes the joints between them.
    const [q, Q] = [cuts[0], cuts.at(-1)!]
    parts.push(
      way === 'east' || way === 'west'
        ? sheet(1, 1, (u, v) => [at, y + (Y - y) * v, q + (Q - q) * u], 0x0c0705, way === 'east')
        : sheet(1, 1, (u, v) => [q + (Q - q) * u, y + (Y - y) * v, at], 0x0c0705, way === 'north'),
    )
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [a, A] = [cuts[i], cuts[i + 1]]
      const lift = out * (i % 2 ? 0.012 : 0.002)
      parts.push(
        face(way, at + lift, a + 0.004, A - 0.004, y, Y, (p, q, r) => lap(p + i * 7.3, q + i * 1.7, r)),
      )
    }
  }
  const b = breast
  slabs('west', W, -1, [0, 0.36, 0.98, 1.5, 1.86, b.z])
  slabs('west', W, -1, [b.Z, 4.44, 4.8, 5.32, 5.94, D])
  // The breast, open at the hearth.
  const mouth = hearth.wide / 2 - hearth.leg - 0.03
  parts.push(
    face('west', b.x, b.z, hearth.z - mouth, 0, 0.7, lap),
    face('west', b.x, hearth.z + mouth, b.Z, 0, 0.7, lap),
    face('west', b.x, b.z, b.Z, 0.7, wallTop, lap),
  )
  parts.push(face('north', b.z, b.x, W, 0, wallTop, lap), face('south', b.Z, b.x, W, 0, wallTop, lap))
  slabs('south', 0, 1, [0, 0.27, 0.56, 3.42, 3.7, W])
  parts.push(face('south', 0.004, bay.x, bay.X, wallTop, 3.62, lap))
  const { from, to, sill, top } = light
  slabs('east', 0, 1, [0, 0.3, from])
  slabs('east', 0, 1, [to, 5.7, 6.35, D])
  slabs('east', 0, 1, [from, (from + to) / 2, to], 0, sill)
  slabs('east', 0, 1, [from, (from + to) / 2, to], top)
  // Reveals of the broad window.
  const r = light.deep
  parts.push(
    face('south', from + 0.006, -r, 0, sill, top, lap),
    face('north', to - 0.006, -r, 0, sill, top, lap),
    slab(-r / 2, sill - 0.03, (from + to) / 2, r + 0.05, 0.03, to - from, 0x3a1d14),
    slab(-r / 2, top, (from + to) / 2, r, 0.01, to - from, 0x3a1d14),
  )
  // Four piers toward the gallery and the beam they carry.
  for (const [x, X] of piers) {
    parts.push(
      face('north', D, x, X, 0, head, lap),
      face('east', X, D, D + 0.3, 0, head, lap),
      face('west', x, D, D + 0.3, 0, head, lap),
    )
  }
  parts.push(face('north', D, 0, W, head, wallTop, lap))
  return faced(...parts)
}
// Three stepped bands of grey flecked with silver, then the paler ceiling with a
// thin frame.
function cornice() {
  const parts: T.BufferGeometry[] = []
  const fleck: Paint = (x, y, z) => {
    const n = Math.sin((x * 41 + z * 57) * 12.9 + y * 947) * 43758.5
    return shade(0x8f8d86, 0.72 + 0.5 * (n - Math.floor(n)) ** 2)
  }
  const ring = (out: number, y: number, Y: number, tone: Paint | number, open = false) => {
    const m = out
    const long = (n: number) => Math.round(n / 0.03)
    const run = (from: V3, to: V3) =>
      sheet(
        long(Math.hypot(to[0] - from[0], to[2] - from[2])),
        4,
        (u, v) => [from[0] + (to[0] - from[0]) * u, y + (Y - y) * v, from[2] + (to[2] - from[2]) * u],
        tone,
      )
    parts.push(
      ...(open
        ? [run([m, 0, m], [bay.x, 0, m]), run([bay.X, 0, m], [W - m, 0, m])]
        : [run([m, 0, m], [W - m, 0, m])]),
      run([W - m, 0, m], [W - m, 0, D - m]),
      run([W - m, 0, D - m], [m, 0, D - m]),
      run([m, 0, D - m], [m, 0, m]),
    )
  }
  const under = (a: number, b: number, y: number, tone: number, open = false) => {
    for (const [x, X, z, Z] of [
      ...(open
        ? [
            [a, bay.x, a, b],
            [bay.X, W - a, a, b],
          ]
        : [[a, W - a, a, b]]),
      [a, W - a, D - b, D - a],
      [a, b, b, D - b],
      [W - b, W - a, b, D - b],
    ])
      parts.push(sheet(1, 1, (u, v) => [x + (X - x) * u, y, z + (Z - z) * v], tone, false))
  }
  const steps = [
    [0.1, 3.38, 3.49],
    [0.22, 3.5, 3.6],
    [0.38, 3.61, 3.7],
  ]
  let from = 0
  for (const [i, [out, y, Y]] of steps.entries()) {
    const open = i < 2
    under(from, out, y, 0xb9b6ab, open)
    if (i === 2) parts.push(sheet(1, 1, (u, v) => [bay.x + (bay.X - bay.x) * u, y, out * v], 0xb9b6ab))
    ring(out, y, y + 0.018, 0xc9c6ba, open)
    ring(out, y + 0.018, Y, fleck, open)
    ring(out, Y, Y + 0.012, 0xc9c6ba, open)
    // The ends beside the tapestry.
    if (open)
      parts.push(
        slab(bay.x - 0.012, y, out / 2, 0.024, Y + 0.012 - y, out, 0xb9b6ab),
        slab(bay.X + 0.012, y, out / 2, 0.024, Y + 0.012 - y, out, 0xb9b6ab),
      )
    from = out
  }
  under(from, 0.6, 3.712, 0xb7b4aa)
  ring(0.6, 3.712, 3.75, 0xc6c3b8)
  parts.push(
    sheet(
      20,
      30,
      (u, v) => [0.6 + (W - 1.2) * u, 3.75, 0.6 + (D - 1.2) * v],
      (x, _y, z) => shade(0xc4c1b6, 0.98 + 0.03 * cloud(x * 1.3, z * 1.3)),
    ),
  )
  return named('indoors ceiling', fuse(...parts))
}
// Broad window of three lights with a transom, dark iron, and a pale net behind.
function sash() {
  const { from, to, sill, top, transom } = light
  const iron = 0x1f2022
  const n = 3
  const wide = (to - from) / n
  const x = -light.deep + 0.03
  return fuse(
    ...Array.from({ length: n + 1 }, (_, i) =>
      slab(x, sill, from + i * wide, 0.06, top - sill, i % n ? 0.13 : 0.08, iron),
    ),
    ...[sill, transom, top - 0.05].map((y) => slab(x, y, (from + to) / 2, 0.05, 0.05, to - from, iron)),
  )
}
const net = () =>
  named(
    'lit high net',
    sheet(
      160,
      2,
      (u, v) => [
        -light.deep + 0.1 + 0.018 * Math.sin(u * 150),
        light.sill + (light.top - light.sill) * v,
        light.to + (light.from - light.to) * u,
      ],
      (_x, y, z) =>
        shade(0xaaa69b, 0.8 + 0.12 * Math.sin(z * 34 + Math.sin(z * 11)) + 0.08 * cloud(z * 6, y)),
    ),
  )

// Portor marble, taken from its picture at 0.6 m to a repeat.
function portor(x: number, y: number, z: number, w: number, h: number, d: number) {
  const g = new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z)
  const p = g.attributes.position,
    n = g.attributes.normal,
    uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const [a, b] =
      Math.abs(n.getX(i)) > 0.5
        ? [p.getZ(i), p.getY(i)]
        : [p.getX(i), Math.abs(n.getY(i)) > 0.5 ? p.getZ(i) : p.getY(i)]
    uv.setXY(i, a / 0.6 + x * 1.7 + 9, b / 0.6 + z * 2.3 + 9)
  }
  paintedForm('house-portor', g, 0x1a1919, 0.16)
}
function mantel() {
  const { z, wide, leg: thick, high } = hearth
  const x = breast.x
  portor(x - 0.12, high - 0.055, z, 0.28, 0.055, wide + 0.06)
  portor(x - 0.09, 0.7, z, 0.18, high - 0.755, wide - 0.06)
  for (const s of both) {
    portor(x - 0.1, 0, z + s * (wide / 2 - thick / 2 - 0.03), 0.2, 0.7, thick)
    portor(x - 0.125, 0, z + s * (wide / 2 - thick / 2 - 0.03), 0.2, 0.09, thick + 0.05)
  }
  portor(x - 0.32, 0, z, 0.66, 0.02, wide + 0.1)
  put('dining hearth', () => {
    const open = wide / 2 - thick - 0.03
    const brick: Paint = (_x, y, q) => {
      const row = Math.floor(y / 0.05)
      const n = Math.sin(row * 12.9 + Math.floor(q * 9) * 78.2) * 43758.5
      return shade((y / 0.05) % 1 < 0.12 ? 0x5b544b : 0x6e5445, 0.7 + 0.4 * (n - Math.floor(n)))
    }
    return named(
      'indoors',
      fuse(
        sheet(
          40,
          70,
          (u, v) => [x + 0.2, 0.7 * v, z - open + 0.12 + 2 * (open - 0.12) * u],
          0x2a2725,
          false,
        ),
        ...both.map((s) =>
          sheet(20, 70, (u, v) => [x + 0.2 * u, 0.7 * v, z + s * (open - 0.12 * u)], brick, s > 0),
        ),
        // The iron plate at its back; the words cast on it can't be read in the plate.
        slab(x + 0.17, 0.03, z, 0.03, 0.54, 2 * open - 0.34, 0x4a4540),
        slab(x + 0.15, 0.05, z, 0.012, 0.5, 2 * open - 0.4, 0x55504a),
        sheet(1, 1, (u, v) => [x + 0.2 * u, 0.7, z - open + 2 * open * v], 0x1c1917, false),
      ),
    )
  })
}
// Janniot's panel in pale stone. The plate is read as shallow depth, and the shadows of
// its folds are laid on the stone: how deep it was cut behind them is not known.
function relief() {
  const { columns, rows, depths } = panel
  const bytes = Uint8Array.from(atob(depths), (c) => c.charCodeAt(0))
  const [w, h] = [1.35, 1.4]
  put('dining relief block', () => named('indoors', slab(0, -h / 2, 0.019, w, h, 0.038, 0xcfc8b8)))
  const g = new T.PlaneGeometry(w, h, columns - 1, rows - 1)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = (p.getX(i) + w / 2) / w,
      v = (p.getY(i) + h / 2) / h
    const rim = Math.min(u * w, (1 - u) * w, v * h, (1 - v) * h)
    const deep = (bytes[i] / 255) * ease(0, 0.05, rim)
    p.setZ(i, 0.0395 + 0.02 * deep)
  }
  g.computeVertexNormals()
  paintedForm('house-relief', g, 0xd0c9ba, 0.95)
}
// Wall light: a shallow alabaster bowl on a tapering silver stem.
const bowl = () =>
  named(
    'lit alabaster',
    turned(
      [
        [0.004, -0.075],
        [0.035, -0.072],
        [0.065, -0.064],
        [0.095, -0.05],
        [0.12, -0.032],
        [0.137, -0.013],
        [0.15, 0.004],
        [0.158, 0.01],
        [0.158, 0.014],
        [0.14, 0.012],
        [0.1, -0.02],
        [0, -0.04],
      ],
      48,
      (x, y, z) =>
        shade(
          0xc4b994,
          0.72 + 0.24 * ease(0.01, -0.05, y) + 0.12 * (cloud(x * 14, z * 14 + y * 9) - 0.5),
        ),
    ),
  )
const stem = () =>
  named(
    'cast silver',
    fuse(
      painted(
        new T.CylinderGeometry(0.034, 0.014, 0.44, 5)
          .rotateY(0.3)
          .scale(1, 1, 0.6)
          .translate(0, -0.21, -0.135),
        silver,
      ),
      painted(
        new T.CylinderGeometry(0.01, 0.01, 0.17, 8).rotateX(Math.PI / 2).translate(0, 0.02, -0.08),
        silver,
      ),
      painted(new T.SphereGeometry(0.022, 14, 10).translate(0, 0.045, 0), silver),
      painted(new T.CylinderGeometry(0.008, 0.008, 0.05, 8).translate(0, 0.02, 0), silver),
    ),
  )

// Table for eight on two trestles shaped like a U, each on its own block, with
// silver at the joints.
const table = { x: 1.94, z: 3.57, w: 1.26, d: 1.96, h: 0.745 }
function tableForm() {
  const { w, d, h } = table
  const parts = [
    plank(0, h - 0.022, 0, w, 0.022, d, walnut),
    plank(0, h - 0.052, 0, w - 0.018, 0.03, d - 0.018, walnut),
    plank(0, h - 0.078, 0, w - 0.05, 0.026, d - 0.05, walnut),
    plank(0, 0.03, 0, 0.12, 0.07, d - 0.7, walnut),
  ]
  for (const s of both) {
    const z = s * (d / 2 - 0.27),
      thick = 0.24
    // The U in section: half width against height, outside and inside.
    const [out, into] = [
      (y: number) => 0.2 + 0.235 * clamp((y - 0.09) / 0.42) ** 0.5,
      (y: number) => (y < 0.2 ? 0 : 0.29 * clamp((y - 0.2) / 0.38) ** 0.5),
    ]
    const shape = new T.Shape()
    const rows = Array.from({ length: 25 }, (_, i) => 0.09 + (0.58 * i) / 24)
    rows.forEach((y, i) => (i ? shape.lineTo(out(y), y) : shape.moveTo(out(y), y)))
    ;[...rows].reverse().forEach((y) => y >= 0.2 && shape.lineTo(into(y), y))
    rows.forEach((y) => y >= 0.2 && shape.lineTo(-into(y), y))
    ;[...rows].reverse().forEach((y) => shape.lineTo(-out(y), y))
    const g = new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 1 })
    g.deleteAttribute('uv')
    parts.push(painted(g.translate(0, 0, z - thick / 2), walnut))
    parts.push(plank(0, 0, z, 0.72, 0.085, 0.3, walnut))
  }
  return polished(...parts)
}
function tableSilver() {
  const { d } = table
  const parts: T.BufferGeometry[] = []
  for (const s of both) {
    const z = s * (d / 2 - 0.27)
    parts.push(slab(0, 0.085, z, 0.42, 0.014, 0.25, silver))
    for (const q of both) parts.push(slab(q * 0.362, 0.575, z, 0.15, 0.014, 0.248, silver))
  }
  return named('cast silver', fuse(...parts))
}
// Puiforcat's silver, polished to a mirror like the lacquer: a mirror tray cut to eight sides under three boxes.
function surtout() {
  const parts: T.BufferGeometry[] = []
  const eight = (w: number, d: number, y: number, h: number, cut: number, z: number, tone = silver) => {
    const [a, b] = [w / 2, d / 2]
    const s = new T.Shape(
      [
        [-a + cut, -b],
        [a - cut, -b],
        [a, -b + cut],
        [a, b - cut],
        [a - cut, b],
        [-a + cut, b],
        [-a, b - cut],
        [-a, -b + cut],
      ].map(([p, q]) => new T.Vector2(p, q)),
    )
    const g = new T.ExtrudeGeometry(s, {
      depth: h - 0.004,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 1,
    })
      .rotateX(-Math.PI / 2)
      .translate(0, y + 0.002, z)
    g.deleteAttribute('uv')
    parts.push(painted(g, tone))
  }
  eight(0.42, 0.72, 0, 0.014, 0.1, -0.12)
  eight(0.34, 0.6, 0.014, 0.008, 0.08, -0.12, 0xd6d5cd)
  for (const [z, k] of [
    [-0.42, 0.85],
    [-0.1, 1],
    [0.52, 1],
  ]) {
    const y = z > 0.4 ? 0 : 0.022
    eight(0.27 * k, 0.27 * k, y, 0.01, 0.06, z)
    eight(0.24 * k, 0.24 * k, y + 0.01, 0.012, 0.055, z)
    eight(0.175 * k, 0.175 * k, y + 0.022, 0.085 * k, 0.04, z)
    eight(0.215 * k, 0.215 * k, y + 0.022 + 0.085 * k, 0.016, 0.05, z)
    eight(0.18 * k, 0.18 * k, y + 0.038 + 0.085 * k, 0.012, 0.042, z)
    eight(0.07 * k, 0.03, y + 0.05 + 0.085 * k, 0.012, 0.008, z)
  }
  return named('glazed lacquer', fuse(...parts))
}

// Chair in walnut: a flat hoop runs from one side of the seat over the back to the
// other, and a reeded splat with a scalloped head stands free inside it. Measured on
// plate 20: 0.41 m wide, 0.92 high. Local +z is forward.
function diningChair() {
  put('dining chair', () => {
    const R = 0.205
    // A point of the back, unrolled: s runs round the seat from the middle of the back.
    const at = (s: number, y: number, off = 0): V3 => {
      const g = Math.min(Math.abs(s) / R, Math.PI / 2)
      const on = Math.max(0, Math.abs(s) - (R * Math.PI) / 2)
      const lean = 0.085 * clamp((y - 0.42) / 0.5) ** 1.2 * Math.cos(g)
      const r = 1 + off / R
      return [Math.sign(s) * R * r * Math.sin(g) ** 0.85, y, -0.185 * r * Math.cos(g) ** 0.8 - lean + on]
    }
    const end = 0.4
    const hoop = (t: number): [number, number] => [t * end, 0.405 + 0.51 * (1 - Math.abs(t) ** 2.2)]
    const inner = (t: number, w: number): [number, number] => {
      const [s, y] = hoop(t),
        [a, b] = hoop(t - 0.01),
        [c, d] = hoop(t + 0.01)
      const l = Math.hypot(c - a, d - b)
      return [s + ((d - b) / l) * w, y - ((c - a) / l) * w]
    }
    const thick = 0.017
    const n = 72
    const parts: T.BufferGeometry[] = []
    // The four faces of the hoop, its edges a little rounded.
    const band = (t: number, k: number): V3 => {
      const wide = 0.036 + 0.012 * (1 - t * t)
      const [w, o] = [
        [0.003, -thick / 2],
        [wide - 0.003, -thick / 2],
        [wide, 0],
        [wide - 0.003, thick / 2],
        [0.003, thick / 2],
        [0, 0],
      ][k % 6]
      return at(...inner(t, w), o)
    }
    for (let k = 0; k < 6; k++) parts.push(sheet(n, 1, (u, v) => band(2 * u - 1, v ? k + 1 : k), walnut))
    // Splat of five reeds.
    const top = (s: number) => {
      const t = s / end
      return 0.405 + 0.51 * (1 - Math.abs(t) ** 2.2) - 0.03
    }
    const half = (v: number) => 0.088 + 0.042 * v ** 1.3
    for (const inside of [true, false])
      parts.push(
        sheet(
          60,
          16,
          (u, v) => {
            const q = 2 * u - 1
            const s = q * half(v)
            const round = Math.abs(Math.sin(u * 5 * Math.PI))
            const y = 0.4 + (top(q * half(1)) - 0.4) * v
            return at(s, y, inside ? -0.004 - 0.008 * round * ease(0, 0.06, 1 - v) : 0.006)
          },
          walnut,
          !inside,
        ),
      )
    // The scallops the reeds end in, under the hoop.
    parts.push(
      sheet(
        60,
        3,
        (u, v) => {
          const s = (2 * u - 1) * half(1)
          const y = top(s) + 0.012 - v * (0.03 - 0.016 * Math.abs(Math.sin(u * 5 * Math.PI)))
          return at(s, y, -0.013 + 0.002 * v)
        },
        walnut,
        true,
      ),
    )
    // Seat rail, straight in front and round behind.
    const s = new T.Shape()
    s.moveTo(-0.2, -0.21).lineTo(0.2, -0.21)
    for (let i = 0; i <= 32; i++) {
      const g = (i / 32) * Math.PI
      s.lineTo(
        0.212 * Math.sign(Math.cos(g)) * Math.abs(Math.cos(g)) ** 0.75,
        0.195 * Math.sin(g) ** 0.8,
      )
    }
    s.closePath()
    const rail = new T.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false, curveSegments: 1 })
      .rotateX(-Math.PI / 2)
      .translate(0, 0.327, 0)
    rail.deleteAttribute('uv')
    parts.push(painted(rail, walnut))
    for (const k of both)
      parts.push(
        ...leg(k * 0.18, 0.187, 0.34, 0.048, 0.024, walnut, [0, 0], 0.045),
        ...leg(k * 0.13, -0.13, 0.35, 0.05, 0.026, walnut, [k * 0.045, -0.075], 0),
      )
    return polished(...parts)
  })
  put('dining chair seat', () =>
    cloth(
      pad([0, 0.425, 0.035], [0.385, 0.075, 0.34], 0.03, [0.003, 0.018, 0.01], (p) => {
        // Round behind, inside the hoop.
        const back = clamp((0.02 - p.z) / 0.16)
        p.x *= 1 - 0.28 * back ** 2
      }),
    ),
  )
}

// Sideboard with a bowed, reeded front, its top of the same black marble.
const board = { x: 1.97, half: 1.07, foot: 0.13, high: 1.075 }
function sideboard() {
  const { half, foot, high } = board
  const front = (t: number, out = 0) =>
    0.27 + out + 0.29 * (1 - Math.abs(t) ** 2.8) + 0.03 * Math.abs(Math.cos(t * Math.PI * 3.5))
  put('sideboard', () =>
    polished(
      sheet(
        150,
        16,
        (u, v) => {
          const t = u * 2 - 1
          return [t * half, foot + 0.22 + (high - 0.045 - foot - 0.22) * v, front(t)]
        },
        walnut,
      ),
      sheet(
        60,
        1,
        (u, v) => [(1 - 2 * u) * half, foot + 0.22, v ? 0.03 : front(1 - 2 * u)],
        0x120b08,
        false,
      ),
      ...both.map((s) =>
        slab(s * (half - 0.01), foot + 0.22, 0.15, 0.02, high - 0.265 - foot, 0.25, walnut),
      ),
      // It stands back on a dark block over a low plinth.
      plank(0, 0.06, 0.2, 2 * half - 0.2, foot + 0.17, 0.3, walnut),
      slab(0, 0, 0.21, 2 * half - 0.12, 0.06, 0.36, 0x8a8478),
    ),
  )
  const top = new T.Shape()
  top.moveTo(-half - 0.02, 0.02)
  for (let i = 0; i <= 120; i++) {
    const t = (i / 120) * 2 - 1
    top.lineTo(t * (half + 0.02), front(t, 0.02))
  }
  top.lineTo(half + 0.02, 0.02).closePath()
  const g = new T.ExtrudeGeometry(top, { depth: 0.045, bevelEnabled: false, curveSegments: 1 })
    .rotateX(Math.PI / 2)
    .translate(0, high, 0)
  const uv = g.attributes.uv,
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.6 + 4, (p.getZ(i) + p.getY(i)) / 0.6 + 4)
  g.setIndex([...Array(p.count).keys()])
  paintedForm('house-portor', g, 0x1a1919, 0.16)
  put('sideboard silver', () =>
    named(
      'cast silver',
      fuse(
        ...[0.83, 0.5].map((y) =>
          painted(
            new T.CylinderGeometry(0.07, 0.07, 0.012, 40)
              .rotateX(Math.PI / 2)
              .translate(0.04, y, front(0.04) + 0.004),
            (x, q) => shade(silver, 0.75 + 0.35 * cloud((x - 0.04) * 90 + 3, (q - y) * 90)),
          ),
        ),
        ...both.map((s) =>
          painted(
            new T.SphereGeometry(0.02, 14, 10).translate(s * 0.85, 0.84, front(s * 0.8) + 0.006),
            0xd9d3c2,
          ),
        ),
      ),
    ),
  )
}

const floor = () =>
  named(
    'indoors',
    sheet(
      80,
      140,
      (u, v) => [W * u, 0.001, (D + 0.4) * v],
      (x, _y, z) => {
        const joint = Math.min(Math.abs(((x + 0.3) % 1) - 0.5), Math.abs(((z + 0.1) % 1) - 0.5))
        return shade(0xa79f90, (joint < 0.02 ? 0.9 : 0.97) + 0.06 * cloud(x * 3, z * 3))
      },
      true,
    ),
  )

export function diningRoom() {
  put('dining walls', walls)
  put('dining cornice', cornice)
  put('dining floor', floor)
  put('dining sash', sash)
  put('dining net', net)
  painting(
    'house-tapestry',
    [
      [0.66, 0.385],
      [3.35, 0.385],
      [3.35, 3.245],
      [0.66, 3.245],
    ],
    0,
    0,
    0.035,
    { tone: 0x5d6a60 },
  )
  // The carpet leaves a hand's breadth of floor all round.
  const c = { x: 0.52, z: 0.89, w: 2.9, d: 4.7 }
  const rug = new T.BufferGeometry()
  rug.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [c.x, 0.012, c.z + c.d, c.x + c.w, 0.012, c.z + c.d, c.x + c.w, 0.012, c.z, c.x, 0.012, c.z],
      3,
    ),
  )
  rug.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  rug.setIndex([0, 1, 2, 0, 2, 3])
  rug.computeVertexNormals()
  paintedForm('house-dining-carpet', rug, 0x66656a, 0.95)
  mantel()
  group(breast.x, 1.865, hearth.z, 90, relief)
  for (const z of [2.08, 4.06])
    group(W - 0.16, 1.98, z, 90, () => {
      put('alabaster bowl', bowl)
      put('bowl stem', stem)
    })
  group(table.x, 0.012, table.z, 0, () => {
    put('dining table', tableForm)
    put('dining table silver', tableSilver)
    group(0, table.h, 0, 0, () => put('surtout', surtout))
  })
  for (const z of [2.38, 3.13, 3.87]) group(1.3, 0.012, z, -90, diningChair)
  for (const z of [2.62, 3.29, 3.94]) group(2.75, 0.012, z, 90, diningChair)
  // One waits by the tapestry, turned to the room.
  group(3.2, 0.012, 1.35, 40, diningChair)
  group(board.x, 0, 0.04, 0, sideboard)
}
