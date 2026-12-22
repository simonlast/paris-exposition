// The built parts of Jacques Lambert's garden that A45593S shows at its right
// edge: striped shafts, trellis with shell rosettes, the stepped flower stand
// and its scalloped panel, and two bronzes. Positions are in lambertSites.ts.
import * as T from 'three'
import { relief } from './kit.ts'
import { bronzes, footPots, shelves, stand, standPots, trellis } from './lambertSites.ts'
import { bar } from './life/seating.ts'
import { ball, blend, fuse, limb, model, painted, slab, type Field, type V3 } from './southKit.ts'

const orange = 0xba8468,
  shade = 0xa9745a,
  pink = 0xd2ab95,
  cream = 0xe8dfc8,
  blue = 0x9db1dc,
  turf = 0.137
const turn = Math.PI * 2

// Vertex paint in the same packed layout as painted().
function toned(g: T.BufferGeometry, colour: (i: number) => number) {
  const n = g.attributes.position.count,
    c = new Uint8Array(n * 4),
    tone = new T.Color()
  for (let i = 0; i < n; i++) {
    tone.setHex(colour(i))
    c.set([tone.r * 255 + 0.5, tone.g * 255 + 0.5, tone.b * 255 + 0.5, 255], i * 4)
  }
  g.setAttribute('color', new T.BufferAttribute(c, 4, true))
  return painted(g)
}

// Eight flat sides that taper upwards. across is measured between flats.
function octagon(y0: number, y1: number, a0: number, a1: number, colour: number) {
  const k = 0.5 / Math.cos(Math.PI / 8)
  const g = new T.CylinderGeometry(a1 * k, a0 * k, y1 - y0, 8, 1, true).toNonIndexed()
  g.computeVertexNormals()
  return painted(g.rotateY(Math.PI / 8).translate(0, (y0 + y1) / 2, 0), colour)
}

// A45593S at full size, and A47096S for the solitary shaft. Orange below and
// cream above, with a pale blue line on each arris. Cream ropes hang in
// tiers. The closed bud is striped along its folds and ends in a pale tip.
export function beaconForm(h: number, base: number, top: number, budWidth: number) {
  const foot = 0.43,
    neck = h - 1.05,
    seam = neck - 1.04
  const across = (y: number) => base + ((top - base) * (y - foot)) / (neck - foot)
  const parts = [
    octagon(foot, seam, across(foot), across(seam), orange),
    octagon(seam, neck, across(seam), across(neck), cream),
  ]
  const spoke = (a: number, y: number, out = 0): V3 => {
    // Distance to the flat side at this angle.
    const local = ((((a + Math.PI / 8) % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4)) - Math.PI / 8
    const r = across(y) / 2 / Math.cos(local) + out
    return [Math.sin(a) * r, y, Math.cos(a) * r]
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * turn) / 8
    parts.push(bar([spoke(a, foot, -0.004), spoke(a, neck, -0.004)], 0.017, blue, 0, 4))
  }
  // Orange points climb into the cream on alternate sides.
  for (let i = 0; i < 4; i++) {
    const a = (i * turn) / 4 + Math.PI / 4
    const g = new T.PlaneGeometry(across(seam) * 0.36, 0.2).translate(
      0,
      0.1,
      across(seam + 0.1) / 2 + 0.004,
    )
    parts.push(painted(g.rotateY(a).translate(0, seam, 0), orange))
  }
  // Tiers of rope. Each falls over a quarter turn, half a bay from the last.
  const tiers: [number, number, number][] = [
    [neck - 0.05, 0.46, 0],
    [neck - 0.34, 0.52, 0.5],
    [neck - 1.16, 0.12, 0],
    [neck - 1.18, 0.74, 0.5],
  ]
  for (const [y, dip, phase] of tiers)
    for (let q = 0; q < 4; q++) {
      const path: V3[] = []
      for (let i = 0; i <= 10; i++) {
        const t = i / 10,
          sink = Math.sqrt(4 * t * (1 - t))
        path.push(spoke(((q + phase + t) * turn) / 4, y - dip * sink, 0.018 + 0.02 * sink))
      }
      parts.push(bar(path, 0.015, 0xf2e8d0, 0, 4))
      if (dip < 0.2) continue
      const a = ((q + phase + 0.5) * turn) / 4
      parts.push(bar([spoke(a, y - dip, 0.035), spoke(a, y - dip - 0.13, 0.03)], 0.018, 0xe6dabd, 0, 5))
    }
  // Gathered collar, then the bud.
  for (let i = 0; i < 8; i++) {
    const a = (i * turn) / 8
    parts.push(
      painted(
        new T.SphereGeometry(0.075, 6, 5)
          .scale(1, 0.95, 1)
          .translate(Math.sin(a) * top * 0.44, neck + 0.045, Math.cos(a) * top * 0.44),
        i % 2 ? 0x9a7a5c : 0xb79673,
      ),
    )
  }
  const n = 32
  const profile = [
    [0, 0.5],
    [0.09, 0.56],
    [0.28, 0.82],
    [0.47, 0.98],
    [0.6, 1],
    [0.72, 0.92],
    [0.83, 0.68],
    [0.88, 0.42],
  ]
  const xyz: number[] = [],
    idx: number[] = []
  for (const [y, w] of profile)
    for (let j = 0; j < n; j++) {
      const a = (j * turn) / n
      const r = (budWidth / 2) * w * (1 - 0.13 * (j % 4 === 0 ? 1 : j % 4 === 2 ? 0 : 0.25))
      xyz.push(Math.sin(a) * r, neck + 0.06 + y * 0.92, Math.cos(a) * r)
    }
  for (let i = 1; i < profile.length; i++)
    for (let j = 0; j < n; j++) {
      const j1 = (j + 1) % n,
        p = (i - 1) * n,
        q = i * n
      idx.push(p + j, p + j1, q + j, q + j, p + j1, q + j1)
    }
  const bud = new T.BufferGeometry()
  bud.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  bud.setIndex(idx)
  const flat = bud.toNonIndexed()
  flat.computeVertexNormals()
  // One petal in two is orange, with a crisp edge at each fold.
  parts.push(toned(flat, (i) => (Math.floor((Math.floor(i / 6) % n) / 4) % 2 ? 0xe8dfca : 0xb27f69)))
  const tip = new T.LatheGeometry(
    [
      [0.32, 0.78],
      [0.36, 0.86],
      [0.2, 0.96],
      [0.001, 1.05],
    ].map(([r, y]) => new T.Vector2((budWidth / 2) * r * 1.25, neck + y)),
    10,
  )
  parts.push(painted(tip, 0xe6e0d2))
  return fuse(...parts)
}

// Overlapping shells about a domed boss, white with grey joints. A47096S.
// Fourteen show round the rim of each rosette.
export function rosetteForm() {
  const parts = [painted(new T.CylinderGeometry(0.33, 0.33, 0.03, 24).rotateX(Math.PI / 2), 0xb9b3a5)]
  const petal = (r: number, long: number, wide: number, z: number, a: number) => {
    // Half a flattened dome, highest near its outer lip.
    const g = new T.SphereGeometry(1, 9, 5, 0, turn, 0, Math.PI / 2)
    g.rotateX(Math.PI / 2).scale(wide, long, 0.03)
    // The raised lip of each shell is whiter than its hollow.
    return painted(g, (_x, _y, w) => (w < 0.016 ? 0xf6f2e8 : w < 0.026 ? 0xc9c3b5 : 0xd6d0c2))
      .translate(0, r, z)
      .rotateZ(-a)
  }
  for (const [n, r, long, wide, z] of [
    [14, 0.3, 0.115, 0.098, 0.012],
    [11, 0.215, 0.115, 0.092, 0.036],
    [7, 0.125, 0.105, 0.085, 0.062],
  ])
    for (let i = 0; i < n; i++) parts.push(petal(r, long, wide, z, ((i + (n % 2) / 2) * turn) / n))
  parts.push(
    painted(
      new T.SphereGeometry(0.08, 12, 6, 0, turn, 0, Math.PI / 2)
        .rotateX(Math.PI / 2)
        .translate(0, 0, 0.104),
      0xf0ebdf,
    ),
  )
  return fuse(...parts)
}

// One run of open lattice, front +z. Posts of the darker orange carry a ball.
function lattice(length: number) {
  const parts: T.BufferGeometry[] = []
  const high = 1.7
  for (const s of [-1, 1]) {
    parts.push(slab((s * length) / 2, 0, 0, 0.13, high + 0.1, 0.13, orange))
    parts.push(
      painted(new T.SphereGeometry(0.078, 10, 7).translate((s * length) / 2, high + 0.165, 0), 0x8d8472),
    )
  }
  parts.push(slab(0, high - 0.03, 0, length, 0.11, 0.09, shade))
  for (const y of [0.16, 0.54, 0.92, 1.3]) parts.push(slab(0, y, 0, length, 0.075, 0.05, orange))
  const n = Math.round(length / 0.24)
  for (let i = 1; i < n; i++)
    parts.push(slab((i / n - 0.5) * length, 0.14, 0, 0.06, high - 0.15, 0.04, pink))
  return fuse(...parts)
}

// Raised clay lip, tapering to a flat foot, with dark soil inside.
function pot() {
  const wall = new T.LatheGeometry(
    [
      [0.62, 0],
      [0.86, 0.72],
      [0.98, 0.73],
      [1, 1],
      [0.88, 1],
      [0.86, 0.86],
    ].map(([r, y]) => new T.Vector2(r, y)),
    12,
  )
  return fuse(
    painted(wall, 0xffffff),
    painted(new T.CircleGeometry(0.87, 12).rotateX(-Math.PI / 2).translate(0, 0.86, 0), 0x3a2e20),
  )
}

// A board cut to nine scallops on a tall arch. The outer lobes are smaller.
function scallops(half: number, height: number, thick: number) {
  const s = new T.Shape()
  const lobes = 9
  s.moveTo(-half, 0)
  const at = (t: number) => {
    const a = Math.PI * (1 - t)
    return [Math.cos(a) * half, height * (0.36 + 0.64 * Math.sin(a) ** 0.8)]
  }
  let [px, py] = at(0)
  s.lineTo(px, py)
  for (let i = 1; i <= lobes; i++) {
    const [x, y] = at(i / lobes)
    const l = Math.hypot(x - px, y - py)
    const nx = -(y - py) / l,
      ny = (x - px) / l
    const bulge = l * 0.52
    s.bezierCurveTo(px + nx * bulge, py + ny * bulge, x + nx * bulge, y + ny * bulge, x, y)
    ;[px, py] = [x, y]
  }
  s.lineTo(half, 0)
  s.closePath()
  const g = new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 6 })
  const n = g.attributes.normal
  return fuse(toned(g, (i) => (Math.abs(n.getZ(i)) > 0.6 ? 0xb68169 : 0x63493c)))
}

// Timber stand. Written along +x and turned to face west by the caller, so
// local x runs from north to south and local z towards the lawn.
function carcass() {
  const { front, back, north, south, shelf, step } = stand
  const mid = (north + south) / 2,
    length = south - north
  const brown = 0x7d6056,
    board = 0xb9bec2
  const X = (z: number) => z - mid
  const Z = (x: number) => back - x
  const parts = [
    // The panel stands back from the shelf that it carries.
    slab(0, 0, Z(front + 0.13), length - 0.1, shelf - 0.03, 0.05, brown),
    slab(0, 0, 0.03, length - 0.1, shelf - 0.03, 0.05, brown),
  ]
  for (const s of [-1, 1])
    parts.push(
      slab((s * (length - 0.1)) / 2, 0, Z(front + 0.13) / 2, 0.05, shelf - 0.03, Z(front + 0.13), brown),
    )
  for (let i = 0; i <= 4; i++)
    parts.push(
      slab(
        (i / 4 - 0.5) * (length - 0.16),
        0,
        Z(front + 0.13) + 0.032,
        0.026,
        shelf - 0.03,
        0.014,
        blue,
      ),
    )
  for (const row of shelves) {
    const deep = 0.23
    const x = X((row.north + row.south) / 2),
      w = row.south - row.north + 0.24
    parts.push(slab(x, row.y - 0.03, Z(row.x), w, 0.03, deep, board))
    // A riser closes the gap down to the next shelf.
    if (row.y > shelf) parts.push(slab(x, row.y - 0.36, Z(row.x) - 0.02, w - 0.04, 0.33, 0.05, 0x65493f))
  }
  // The low step at the foot, for the buff pots.
  const [a, b] = [162.92, south]
  parts.push(slab(X((a + b) / 2), 0, Z(19.63), b - a, step, 0.4, brown))
  parts.push(slab(X((a + b) / 2), step - 0.03, Z(19.62), b - a + 0.04, 0.03, 0.44, board))
  return fuse(...parts)
}

const verdigris = (x: number, y: number, z: number) => {
  // Rain leaves paler streaks on the tops, and the folds stay dark.
  const k = 0.5 + 0.5 * Math.sin(17 * x + 3 * Math.sin(9 * y) + 13 * z)
  return new T.Color(0x7a8f88).lerp(new T.Color(0xb0beb4), 0.65 * k).getHex()
}
type Tube = [a: V3, b: V3, r: number, R?: number]
const body = (k: number, tubes: Tube[], ...rest: Field[]) =>
  blend(k, ...tubes.map(([a, b, r, R]) => limb(a, b, r, R)), ...rest)

// A45593S. She stands with her weight on her left leg and looks down at a
// child, who reaches up with both hands. She holds one hand and rests her
// other hand by the child's head. Heights are read against the plinth.
function motherAndChild() {
  const hips = 1.22
  const mother = body(
    0.075,
    [
      // Supporting leg, and the other foot set forward to the side.
      [[0.09, 0.1, -0.05], [0.1, 0.64, -0.03], 0.055, 0.085],
      [[0.1, 0.64, -0.03], [0.09, hips, 0], 0.085, 0.135],
      [[0.09, 0.05, -0.07], [0.1, 0.035, 0.12], 0.05, 0.035],
      [[-0.16, 0.12, 0.02], [-0.1, 0.65, 0.09], 0.05, 0.08],
      [[-0.1, 0.65, 0.09], [-0.08, hips, 0.01], 0.085, 0.13],
      [[-0.17, 0.06, 0], [-0.24, 0.035, 0.17], 0.048, 0.034],
      // Pelvis, waist and ribs lean a little over the child.
      [[-0.06, hips + 0.04, 0], [0.08, hips + 0.06, 0], 0.15, 0.15],
      [[0, hips + 0.1, 0], [-0.01, 1.52, 0.02], 0.145, 0.115],
      [[-0.01, 1.52, 0.02], [-0.02, 1.78, 0.03], 0.12, 0.15],
      [[-0.17, 1.93, 0.02], [0.15, 1.93, 0.02], 0.075, 0.075],
      [[-0.02, 1.95, 0.02], [-0.03, 2.1, 0.09], 0.062, 0.055],
      // Her right arm falls across to the child's hand, her left stays wide.
      [[-0.2, 1.93, 0.03], [-0.25, 1.55, 0.09], 0.065, 0.052],
      [[-0.25, 1.55, 0.09], [-0.06, 1.22, 0.3], 0.05, 0.034],
      [[-0.06, 1.22, 0.3], [-0.01, 1.14, 0.35], 0.036, 0.024],
      [[0.18, 1.93, 0.03], [0.29, 1.56, 0.06], 0.065, 0.052],
      [[0.29, 1.56, 0.06], [0.33, 1.2, 0.2], 0.05, 0.034],
      [[0.33, 1.2, 0.2], [0.34, 1.1, 0.24], 0.036, 0.024],
    ],
    ball([-0.1, 1.76, 0.15], 0.075),
    ball([0.06, 1.76, 0.15], 0.075),
    ball([0.03, hips - 0.02, -0.11], 0.13),
    ball([-0.07, hips - 0.02, -0.1], 0.13),
    // Bowed head with the hair gathered behind.
    ball([-0.04, 2.2, 0.13], 0.115, [0.88, 1.15, 1]),
    ball([-0.03, 2.27, 0.05], 0.115),
  )
  const child = body(
    0.05,
    [
      [[0.06, 0.08, 0.27], [0.08, 0.34, 0.29], 0.036, 0.052],
      [[0.08, 0.34, 0.29], [0.1, 0.58, 0.27], 0.054, 0.082],
      [[0.06, 0.03, 0.26], [0.05, 0.03, 0.37], 0.032, 0.026],
      [[0.22, 0.08, 0.27], [0.21, 0.34, 0.31], 0.036, 0.052],
      [[0.21, 0.34, 0.31], [0.18, 0.58, 0.28], 0.054, 0.082],
      [[0.22, 0.03, 0.26], [0.24, 0.03, 0.37], 0.032, 0.026],
      [[0.14, 0.64, 0.27], [0.13, 0.86, 0.28], 0.1, 0.09],
      [[0.05, 0.93, 0.28], [0.22, 0.93, 0.28], 0.05, 0.05],
      [[0.03, 0.94, 0.28], [-0.04, 1.08, 0.31], 0.04, 0.03],
      [[0.24, 0.94, 0.28], [0.34, 1.09, 0.26], 0.04, 0.03],
    ],
    ball([0.12, 1.1, 0.29], 0.105, [0.94, 1.08, 1]),
  )
  return fuse(
    model(mother, [-0.42, 0, -0.3], [0.44, 2.43, 0.46], 104, verdigris),
    model(child, [-0.12, 0, 0.14], [0.42, 1.24, 0.46], 58, verdigris),
    slab(0.03, -0.17, 0.08, 0.66, 0.175, 0.72, 0x9aa29a),
  )
}

// The far bronze is only 60 pixels wide on the plate. A slight figure turns
// to its left with both forearms held out, one leg crossing the other.
function dancer() {
  const form = body(
    0.065,
    [
      [[-0.05, 0.1, 0], [-0.04, 0.52, 0.02], 0.045, 0.07],
      [[-0.04, 0.52, 0.02], [-0.05, 0.98, 0], 0.07, 0.11],
      [[-0.05, 0.05, -0.02], [-0.07, 0.035, 0.13], 0.042, 0.03],
      [[0.2, 0.1, -0.03], [0.1, 0.52, 0.06], 0.045, 0.07],
      [[0.1, 0.52, 0.06], [0.03, 0.98, 0.01], 0.07, 0.11],
      [[0.21, 0.05, -0.05], [0.25, 0.035, 0.1], 0.042, 0.03],
      [[-0.01, 1.05, 0], [-0.03, 1.28, 0.01], 0.125, 0.1],
      [[-0.03, 1.28, 0.01], [-0.04, 1.48, 0.01], 0.1, 0.12],
      [[-0.15, 1.6, 0], [0.08, 1.6, 0], 0.058, 0.058],
      [[-0.04, 1.6, 0.01], [-0.07, 1.74, 0.03], 0.05, 0.045],
      [[-0.17, 1.6, 0], [-0.12, 1.34, 0.12], 0.05, 0.04],
      [[-0.12, 1.34, 0.12], [0.16, 1.4, 0.24], 0.04, 0.028],
      [[0.1, 1.6, 0], [0.26, 1.38, 0.04], 0.05, 0.04],
      [[0.26, 1.38, 0.04], [0.46, 1.46, 0.16], 0.04, 0.028],
    ],
    ball([-0.09, 1.86, 0.05], 0.098, [0.88, 1.14, 1]),
    ball([-0.08, 1.9, -0.01], 0.09),
  )
  // The cloth or creature at its feet is not legible, so it stays a mass.
  const mass = blend(
    0.09,
    ball([-0.12, 0.2, -0.1], 0.13, [0.8, 1.5, 0.8]),
    ball([-0.1, 0.46, -0.11], 0.08),
  )
  return fuse(
    model(blend(0.05, form, mass), [-0.32, 0, -0.28], [0.52, 2.04, 0.34], 84, verdigris),
    slab(0.04, -0.13, 0.02, 0.62, 0.135, 0.5, 0x9aa29a),
  )
}

// Pale stone with a weathered top, bevelled on every edge.
function plinth(w: number, h: number, d: number) {
  const bevel = 0.1,
    lip = 0.045
  const g = new T.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1, true).rotateY(Math.PI / 4)
  const cap = new T.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4)
  const p = cap.attributes.position
  for (let i = 0; i < p.count; i++)
    if (p.getY(i) > 0)
      p.setXYZ(i, p.getX(i) * (1 - (2 * bevel) / w), p.getY(i), p.getZ(i) * (1 - (2 * bevel) / d))
  const lower = g
    .scale(w, h - lip, d)
    .translate(0, (h - lip) / 2, 0)
    .toNonIndexed()
  const upper = cap
    .scale(w, lip, d)
    .translate(0, h - lip / 2, 0)
    .toNonIndexed()
  lower.computeVertexNormals()
  upper.computeVertexNormals()
  return fuse(painted(lower, 0xbdb8ac), painted(upper, 0xd9d5ca))
}

export function lambertStand() {
  // Local x follows the run and the front faces its left-hand side.
  for (const { a, b, blooms } of trellis) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      length = Math.hypot(dx, dz)
    const bearing = (Math.atan2(dz, dx) * 180) / Math.PI
    const id = 'lambert-lattice-' + length.toFixed(2)
    relief(
      id,
      () => lattice(length),
      (a[0] + b[0]) / 2,
      turf - 0.01,
      (a[1] + b[1]) / 2,
      1,
      1,
      1,
      0xffffff,
      bearing,
    )
    // Rosettes on both faces, so either side of the run reads.
    const nx = -dz / length,
      nz = dx / length
    for (const t of blooms)
      for (const s of [1, -1])
        relief(
          'lambert-shell',
          rosetteForm,
          a[0] + (dx * t) / length + nx * 0.05 * s,
          turf + 0.93,
          a[1] + (dz * t) / length + nz * 0.05 * s,
          0.98,
          1,
          1,
          0xffffff,
          bearing + (s > 0 ? 0 : 180),
        )
  }
  relief(
    'lambert-carcass',
    carcass,
    stand.back,
    0,
    (stand.north + stand.south) / 2,
    1,
    1,
    1,
    0xffffff,
    90,
  )
  for (const { x, y, z, r } of standPots)
    relief('lambert-pot', pot, x, y - 0.172, z, r / 0.88, 0.2, r / 0.88, 0xdcd8cc)
  for (const { x, y, z, r } of footPots)
    relief('lambert-pot', pot, x, y - 0.215, z, r / 0.88, 0.25, r / 0.88, 0xc9b27c)
  // Two boards, the rear one larger. Their joint sets the double outline.
  relief('lambert-scallop', () => scallops(0.94, 1.84, 0.07), 20.52, 1.95, 163.28, 1, 1, 1, 0xffffff, 90)
  relief(
    'lambert-scallop-back',
    () => scallops(0.97, 1.93, 0.07),
    20.67,
    1.95,
    163.22,
    1,
    1,
    1,
    0xe8dfd8,
    90,
  )
  for (const [i, { x, z, w, d, foot, top }] of bronzes.entries()) {
    relief(
      'lambert-plinth' + i,
      () => plinth(w, top - foot + 0.02, d),
      x,
      foot - 0.02,
      z,
      1,
      1,
      1,
      0xffffff,
    )
    if (i) relief('lambert-dancer', dancer, x, top + 0.13, z, 1, 1, 1, 0xffffff)
    else relief('lambert-mother', motherAndChild, x + 0.18, top + 0.17, z - 0.35, 1, 1, 1, 0xffffff)
  }
}
