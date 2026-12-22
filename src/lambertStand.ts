// The built parts of Jacques Lambert's two gardens: striped shafts, trellis
// with shell rosettes, the stepped flower stand under its scalloped arch, and
// the figures on their plinths. Positions, and the u and v that these forms
// are drawn in, are explained in lambertSites.ts.
import * as T from 'three'
import { relief } from './kit.ts'
import { front, plinths, pots, potHeight, shelves, trellis, turf, type Garden } from './lambertSites.ts'
import { bar } from './life/seating.ts'
import { ball, blend, fuse, limb, model, painted, slab, type Field, type V3 } from './southKit.ts'

const orange = 0xba8468,
  shade = 0xa9745a,
  pink = 0xd2ab95,
  cream = 0xe8dfc8,
  blue = 0x9db1dc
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

// A46336S and A45591S, from half as far as any other plate. Orange below and
// cream above, with a pale blue line on each arris. A first rope falls almost
// to the seam. The next is caught up lower down and ends in tassels, and the
// four tall shafts are tied round again beneath them. The closed bud is
// striped along its folds and ends in a pale tip.
export function beaconForm(h: number, tall: boolean) {
  const base = 0.82,
    top = 0.53,
    budWidth = 0.62
  const budHeight = tall ? 1.43 : 1.2
  const foot = 0.15,
    neck = h - budHeight,
    seam = neck - (tall ? 1.7 : 1.4)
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
  const tiers: [number, number, number][] = [
    [neck - 0.06, 1, 0],
    [neck - (tall ? 1.05 : 0.8), 1.25, 0.5],
  ]
  if (tall) tiers.push([neck - 2.6, 0.04, 0], [neck - 2.66, 0.85, 0.5])
  for (const [y, dip, phase] of tiers)
    for (let q = 0; q < 4; q++) {
      const path: V3[] = []
      for (let i = 0; i <= 10; i++) {
        const t = i / 10,
          sink = Math.sqrt(4 * t * (1 - t))
        path.push(spoke(((q + phase + t) * turn) / 4, y - dip * sink, 0.018 + 0.02 * sink))
      }
      parts.push(bar(path, 0.02, 0xefe2c2, 0, 4))
      if (dip < 0.2 || phase === 0) continue
      const a = ((q + phase + 0.5) * turn) / 4
      parts.push(bar([spoke(a, y - dip, 0.035), spoke(a, y - dip - 0.22, 0.03)], 0.024, 0xe6dabd, 0, 5))
    }
  // Gathered collar, then the bud.
  for (let i = 0; i < 8; i++) {
    const a = (i * turn) / 8
    parts.push(
      painted(
        new T.SphereGeometry(0.092, 6, 5)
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
      xyz.push(Math.sin(a) * r, neck + (0.06 + y * 0.92) * (budHeight / 1.05), Math.cos(a) * r)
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
    ].map(([r, y]) => new T.Vector2((budWidth / 2) * r * 1.25, neck + (y * budHeight) / 1.05)),
    10,
  )
  parts.push(painted(tip, 0xe6e0d2))
  return fuse(...parts)
}

// Openwork flowers of plaster: rings of overlapping loops round a small eye,
// with the lattice and the garden showing through. A45568S and A45571X.
export function rosetteForm() {
  const at: number[] = [],
    index: number[] = []
  const loop = (r: number, long: number, wide: number, z: number, angle: number, band: number) => {
    const n = 12,
      c = Math.cos(angle),
      s = Math.sin(angle)
    const first = at.length / 3
    for (let i = 0; i < n; i++) {
      const a = (i * turn) / n
      // Four corners of the band: outer and inner, back and a raised front.
      for (const [k, h] of [
        [1, -0.012],
        [1 - 0.3 * band, 0.012],
        [1 - 0.7 * band, 0.012],
        [1 - band, -0.012],
      ]) {
        const x = wide * k * Math.sin(a),
          y = r + long * k * Math.cos(a)
        at.push(x * c + y * s, y * c - x * s, z + h)
      }
      const a0 = first + 4 * i,
        b0 = first + 4 * ((i + 1) % n)
      for (let k = 0; k < 4; k++) {
        const l = (k + 1) % 4
        index.push(a0 + k, a0 + l, b0 + k, b0 + k, a0 + l, b0 + l)
      }
    }
  }
  for (const [n, r, long, wide, z, band] of [
    [12, 0.3, 0.115, 0.092, 0.012, 0.24],
    [10, 0.19, 0.1, 0.072, 0.024, 0.28],
    [6, 0.085, 0.07, 0.05, 0.036, 0.36],
  ])
    for (let i = 0; i < n; i++)
      loop(r, long, wide, z + 0.006 * (i % 2), ((i + (n === 10 ? 0.5 : 0)) * turn) / n, band)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  const eye = new T.SphereGeometry(0.042, 10, 6).scale(1, 1, 0.5).translate(0, 0, 0.045)
  return fuse(painted(g, 0xf3eee2), painted(eye, 0xebe5d8))
}

// One run of open lattice, front +z. Posts of the darker orange carry a ball.
function lattice(length: number) {
  const parts: T.BufferGeometry[] = []
  const high = 1.37
  for (const s of [-1, 1]) {
    parts.push(slab((s * length) / 2, 0, 0, 0.13, high + 0.1, 0.13, orange))
    parts.push(
      painted(new T.SphereGeometry(0.078, 10, 7).translate((s * length) / 2, high + 0.165, 0), 0x8d8472),
    )
  }
  parts.push(slab(0, high - 0.03, 0, length, 0.11, 0.09, shade))
  for (const y of [0.12, 0.43, 0.74, 1.05]) parts.push(slab(0, y, 0, length, 0.075, 0.05, orange))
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

// One upright board from a to b in plan, its outer face to the avenue.
function board(a: Point, b: Point, y: number, h: number, deep: number, paint: number, out = 0) {
  const [[u0, v0], [u1, v1]] = a[1] < b[1] ? [a, b] : [b, a]
  const w = Math.hypot(u1 - u0, v1 - v0)
  const g = slab(0, 0, out, w, h, deep, paint)
  return g.rotateY(Math.atan2(u1 - u0, v1 - v0) - Math.PI / 2).translate((u0 + u1) / 2, y, (v0 + v1) / 2)
}
type Point = [number, number]

// Timber stand in the local metres of the garden. The panel stands back from
// the shelf that it carries, with a pale blue line down every joint.
function carcass() {
  const brown = 0xa8705a,
    pale = 0xb9bec2
  const parts: T.BufferGeometry[] = []
  for (const { y, line } of shelves)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]]
      parts.push(board(a, b, y - 0.03, 0.03, 0.25, pale))
      const floor = line === front || line[0][0] === 22.78 ? 0.3 : y - 0.38
      parts.push(
        board(
          a,
          b,
          floor,
          y - 0.03 - floor,
          0.05,
          line === front || floor === 0.3 ? brown : 0x65493f,
          -0.08,
        ),
      )
      if (floor !== 0.3) continue
      const w = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(w / 1.2))
      for (let k = 0; k <= n; k++) {
        const t = 0.02 / w + ((1 - 0.04 / w) * k) / n
        const at = (d: number): Point => [
          a[0] + (b[0] - a[0]) * (t + d / w),
          a[1] + (b[1] - a[1]) * (t + d / w),
        ]
        parts.push(board(at(-0.013), at(0.013), 0.3, 1.69, 0.014, blue, -0.05))
      }
    }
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

const chalk = (x: number, y: number, z: number) => {
  const k = 0.5 + 0.5 * Math.sin(11 * x + 4 * y + 2 * Math.sin(7 * z))
  return new T.Color(0xd6d2c8).lerp(new T.Color(0xeeebe2), 0.4 + 0.6 * k).getHex()
}
// Long folds, deeper towards the hem. They follow the angle about the figure.
const folded =
  (form: Field, depth: number, hem: number, waist: number): Field =>
  (x, y, z) => {
    const t = Math.min(1, Math.max(0, (waist - y) / (waist - hem)))
    return (
      form(x, y, z) +
      depth *
        t *
        (0.6 * Math.sin(9 * Math.atan2(x, z) + 2.2 * y) +
          0.4 * Math.sin(17 * Math.atan2(x, z) - 1.3 * y))
    )
  }

// A46336S. A woman wrapped to the feet, her arms crossed under the cloth, her
// weight on one leg. Placeholder until the statues thread carves the pair.
function draped() {
  const form = body(
    0.09,
    [
      [[-0.1, 0.08, 0], [-0.07, 0.95, 0.01], 0.13, 0.19],
      [[0.12, 0.08, 0.06], [0.08, 0.95, 0.04], 0.12, 0.18],
      [[0, 0.98, 0], [-0.02, 1.3, 0.01], 0.2, 0.15],
      [[-0.02, 1.3, 0.01], [-0.02, 1.62, 0], 0.16, 0.17],
      [[-0.19, 1.72, 0], [0.17, 1.7, 0], 0.085, 0.085],
      [[-0.2, 1.7, 0], [-0.25, 1.36, 0.06], 0.08, 0.07],
      [[-0.25, 1.36, 0.06], [0.06, 1.42, 0.19], 0.065, 0.05],
      [[0.18, 1.68, 0], [0.24, 1.36, 0.07], 0.08, 0.07],
      [[0.24, 1.36, 0.07], [-0.02, 1.52, 0.2], 0.065, 0.05],
      [[-0.01, 1.75, 0.01], [0, 1.86, 0.03], 0.062, 0.06],
    ],
    ball([0.01, 1.98, 0.05], 0.105, [0.86, 1.18, 1]),
    ball([0.01, 2.02, -0.02], 0.115),
  )
  return fuse(
    model(folded(form, 0.022, 0.1, 1.35), [-0.4, 0, -0.32], [0.4, 2.17, 0.36], 96, chalk),
    slab(0, -0.05, 0.03, 0.62, 0.09, 0.6, 0xd9d5ca),
  )
}

// A45591S. The other holds a shallow bowl before her in both hands.
function bowl() {
  const form = body(
    0.08,
    [
      [[-0.09, 0.08, 0], [-0.07, 0.95, 0], 0.11, 0.17],
      [[0.11, 0.08, 0.07], [0.08, 0.95, 0.03], 0.1, 0.16],
      [[0, 0.98, 0], [0, 1.28, 0], 0.18, 0.135],
      [[0, 1.28, 0], [0, 1.6, 0], 0.14, 0.155],
      [[-0.17, 1.7, 0], [0.17, 1.7, 0], 0.07, 0.07],
      [[-0.19, 1.7, 0], [-0.24, 1.42, 0.08], 0.06, 0.05],
      [[-0.24, 1.42, 0.08], [-0.1, 1.56, 0.36], 0.048, 0.034],
      [[0.19, 1.7, 0], [0.24, 1.42, 0.08], 0.06, 0.05],
      [[0.24, 1.42, 0.08], [0.1, 1.56, 0.36], 0.048, 0.034],
      [[0, 1.74, 0], [0, 1.87, 0.02], 0.052, 0.05],
    ],
    ball([0, 1.99, 0.04], 0.1, [0.86, 1.16, 1]),
    ball([0, 2.03, -0.03], 0.11),
  )
  const dish = new T.LatheGeometry(
    [
      [0.001, 0],
      [0.07, 0.01],
      [0.2, 0.09],
      [0.21, 0.12],
      [0.18, 0.1],
      [0.001, 0.05],
    ].map(([r, y]) => new T.Vector2(r, y)),
    18,
  ).translate(0, 1.56, 0.42)
  return fuse(
    model(folded(form, 0.02, 0.1, 1.2), [-0.38, 0, -0.3], [0.38, 2.18, 0.46], 96, chalk),
    painted(dish, 0xe6e2d8),
    slab(0, -0.05, 0.03, 0.6, 0.09, 0.58, 0xd9d5ca),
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

export function lambertStand(garden: Garden) {
  // Local x follows the run and the front faces its left-hand side.
  for (const { a, b, blooms } of trellis) {
    const du = b[0] - a[0],
      dv = b[1] - a[1],
      length = Math.hypot(du, dv)
    const bearing = (Math.atan2(dv, du) * 180) / Math.PI
    const foot = turf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) - 0.03
    relief(
      'lambert-lattice-' + length.toFixed(2),
      () => lattice(length),
      (a[0] + b[0]) / 2,
      foot,
      (a[1] + b[1]) / 2,
      1,
      1,
      1,
      0xffffff,
      bearing,
    )
    // Rosettes on both faces, so either side of the run reads.
    const nu = -dv / length,
      nv = du / length
    for (const t of blooms)
      for (const s of [1, -1])
        relief(
          'lambert-shell',
          rosetteForm,
          a[0] + (du * t) / length + nu * 0.05 * s,
          foot + 0.71,
          a[1] + (dv * t) / length + nv * 0.05 * s,
          0.98,
          1,
          1,
          0xffffff,
          bearing + (s > 0 ? 0 : 180),
        )
  }
  relief('lambert-carcass', carcass, 0, 0, 0, 1, 1, 1, 0xffffff)
  for (const { u, v, y, r } of pots)
    relief('lambert-pot', pot, u, y - potHeight * 0.86, v, r / 0.88, potHeight, r / 0.88, 0xe4dfd2)
  // Two boards, the rear one larger. Their joint sets the double outline.
  relief('lambert-scallop', () => scallops(1.98, 2.92, 0.07), 23.3, 1.95, 0, 1, 1, 1, 0xffffff, 90)
  relief('lambert-scallop-back', () => scallops(2.06, 3.06, 0.07), 23.42, 1.95, 0, 1, 1, 1, 0xe8dfd8, 90)
  for (const { u, v, w, d, top, name } of plinths.filter((p) => p.garden === garden.name)) {
    const foot = turf(u, v) - 0.05
    if (garden.name === 'east')
      relief('lambert-plinth-' + name, () => plinth(w, top - foot, d), u, foot, v, 1, 1, 1, 0xffffff)
    else {
      // A low block and a slab, as broad as they are high.
      relief('lambert-block', () => plinth(w, 0.2, d), u, foot, v, 1, 1, 1, 0xffffff)
      relief('lambert-slab', () => plinth(1.12, 0.22, 1.12), u, top - 0.22, v, 1, 1, 1, 0xffffff)
    }
    if (name === 'dancer') relief('lambert-dancer', dancer, u, top + 0.13, v, 1, 1, 1, 0xffffff)
    if (name === 'mother')
      relief('lambert-mother', motherAndChild, u + 0.18, top + 0.17, v - 0.35, 1, 1, 1, 0xffffff)
    if (name === 'draped') relief('lambert-draped', draped, u, top + 0.02, v, 1, 1, 1, 0xffffff, 20)
    if (name === 'bowl') relief('lambert-bowl', bowl, u, top + 0.02, v, 1, 1, 1, 0xffffff, 90)
  }
}
