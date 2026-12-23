// The built parts of Jacques Lambert's two gardens: striped shafts, trellis
// with shell rosettes, the stepped flower stand under its scalloped arch, and
// the figures on their plinths. Positions, and the u and v that these forms
// are drawn in, are explained in lambertSites.ts.
import * as T from 'three'
import { keepTiers, tierShapes } from './renderer/tiers.ts'
import { relief } from './kit.ts'
import { front, plinths, pots, potHeight, shelves, trellis, turf, type Garden } from './lambertSites.ts'
import { bar } from './life/seating.ts'
import { ball, blend, fuse, limb, model, painted, sheet, slab, type Field, type V3 } from './southKit.ts'

// The paint of June, terracotta and cream: A45499S, A45568S, A45547 and A45591S.
// By September, in A47096S, it had bleached to salmon and pink.
const orange = 0xb3755b,
  cream = 0xe8dfc8,
  blue = 0xa9b6d2
const terracotta = 0xb87c58,
  burnt = 0xa8694a
const rope = 0xb9ad92,
  umber = 0x6d5a47,
  gilt = 0xbcae90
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
// four tall shafts are tied round again beneath them. The bud is a pale core in
// a cage of twelve dark gilt ribs that part at the head, on a heavy ring of lobes.
export function beaconForm(h: number, tall: boolean) {
  const base = 0.82,
    top = 0.47,
    budWidth = 0.49
  const budHeight = tall ? 1.5 : 1.33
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
    parts.push(bar([spoke(a, foot, -0.004), spoke(a, neck, -0.004)], 0.011, blue, 0, 4))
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
      // A moulding of two beads, the lower one darker.
      parts.push(bar(path, 0.019, rope, 0, 6))
      parts.push(
        bar(
          path.map(([x, v, z]): V3 => [x, v - 0.029, z]),
          0.013,
          umber,
          0,
          3,
        ),
      )
      if (dip < 0.2 || phase === 0) continue
      const a = ((q + phase + 0.5) * turn) / 4
      parts.push(bar([spoke(a, y - dip, 0.035), spoke(a, y - dip - 0.3, 0.03)], 0.036, rope, 0, 6))
    }
  // Collar of eight pairs of lobes that roll out over a round moulding.
  parts.push(painted(new T.TorusGeometry(0.235, 0.05, 7, 24).rotateX(Math.PI / 2).translate(0, neck - 0.035, 0), umber))
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) * turn) / 16
    const lobe = new T.SphereGeometry(1, 9, 6).scale(0.062, 0.085, 0.075).translate(0, neck + 0.03, 0.272)
    parts.push(painted(lobe.rotateY(a), (_x, y) => (y > neck + 0.06 ? gilt : i % 2 ? umber : 0x83705a)))
  }
  const profile = [
    [0, 0.6],
    [0.07, 0.63],
    [0.13, 0.7],
    [0.2, 0.78],
    [0.27, 0.86],
    [0.34, 0.92],
    [0.41, 0.965],
    [0.48, 0.99],
    [0.55, 1],
    [0.62, 0.985],
    [0.68, 0.945],
    [0.74, 0.88],
    [0.79, 0.79],
    [0.84, 0.67],
    [0.875, 0.56],
    [0.9, 0.46],
  ]
  const lift = (y: number) => neck + (0.06 + y * 0.92) * (budHeight / 1.05)
  const reach = (y: number) => {
    const k = Math.max(1, profile.findIndex((q) => q[0] >= y))
    const [a, b] = [profile[k - 1], profile[k]]
    return (budWidth / 2) * (a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]))
  }
  parts.push(
    painted(
      new T.LatheGeometry(
        profile.map(([y, w]) => new T.Vector2((budWidth / 2) * w * 0.84, lift(y))),
        24,
      ),
      0xe9e1cf,
    ),
  )
  // Ribs: dark at the edges, worn bright along the ridge. Their points stand free.
  for (let i = 0; i < 12; i++) {
    const a = (i * turn) / 12,
      high = i % 2 ? 0.9 : 0.86
    const at = (u: number, v: number): V3 => {
      const y = v * high,
        side = 2 * u - 1
      const free = Math.max(0, v - 0.82) / 0.18
      const wide = 0.052 * (0.72 + 0.4 * Math.sin(Math.PI * Math.min(1, v * 1.15))) * (1 - free ** 1.7)
      const out = reach(y) + 0.012 + 0.032 * (1 - side * side) + 0.035 * free ** 2
      return [Math.sin(a) * out + Math.cos(a) * side * wide, lift(y), Math.cos(a) * out - Math.sin(a) * side * wide]
    }
    const colour = (x: number, _y: number, z: number) => {
      const off = Math.abs(x * Math.cos(a) - z * Math.sin(a))
      return off < 0.012 ? gilt : off < 0.034 ? 0x83705a : 0x574a3c
    }
    parts.push(sheet(4, 16, at, colour), sheet(4, 5, (u, v) => at(u, 0.7 + 0.3 * v), 0x574a3c, true))
  }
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

// Plaster medallions of overlapping domed scales in a warm grey, each with a white raised lip:
// a boss, two rings of eight, and a scalloped rim of sixteen.
// Read from the full scan of A47096S.
export function rosetteForm() {
  const full = medallion(1.5),
    size = new T.Vector3(0.98, 1, 1)
  const [, ...far] = tierShapes(medallion(0.6), size)
  keepTiers(full, size, [full, ...far])
  return full
}
// `fine` scales the number of sides of each scale.
function medallion(fine: number) {
  const at: number[] = [],
    lip: boolean[] = [],
    index: number[] = [],
    covers: { x: number; y: number; z: number; r: number; before: number }[] = []
  const reach = 0.405
  const scale = (ring: number, angle: number, size: number, z: number, sides: number, dome: number, lean = 0) => {
    const n = Math.max(6, Math.round(sides * fine))
    const x = Math.sin(angle) * ring * reach,
      y = Math.cos(angle) * ring * reach,
      r = size * reach
    const first = at.length / 3
    covers.push({ x, y, z, r: r * 0.9 * Math.cos(Math.PI / n), before: index.length })
    // A round white bead of about 1.5 cm stands proud all round, and the olive
    // ground swells only a little inside it. Seen along the fence the beads are
    // all that shows, like loops of cord (A45590, A45568S).
    const rim = 0.0075 / r
    const section = [
      [1, -0.012],
      [1, 0.012],
      [1 - 0.6 * rim, 0.0185],
      [1 - 1.5 * rim, 0.0185],
      [1 - 2.1 * rim, 0.012],
      [1 - 2.2 * rim, 0.001],
      [0.6, dome * 0.62],
      [0.3, dome * 0.93],
    ]
    for (const [k, h] of section)
      for (let i = 0; i < n; i++) {
        const a = angle + (i * turn) / n
        lip.push(k > 1 - 2.15 * rim)
        at.push(x + Math.sin(a) * r * k, y + Math.cos(a) * r * k, z + h + lean * r * k * Math.sin(a - angle))
      }
    const crown = at.length / 3
    at.push(x, y, z + dome)
    lip.push(false)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      for (let k = 0; k < section.length - 1; k++) {
        const a = first + k * n,
          b = a + n
        index.push(a + i, b + i, a + j, a + j, b + i, b + j)
      }
      const a = first + (section.length - 1) * n
      index.push(a + i, crown, a + j)
    }
  }
  // Each scale leans on its neighbour, so all of them overlap the same way
  // round, like the petals of a dahlia. A45499S.
  for (let i = 0; i < 16; i++) scale(0.79, ((i + 0.5) * turn) / 16, 0.2, 0, 11, 0.022, 0.14)
  for (let i = 0; i < 8; i++) {
    scale(0.555, (i * turn) / 8, 0.255, 0.024, 14, 0.028, 0.14)
    scale(0.305, ((i + 0.5) * turn) / 8, 0.185, 0.046, 12, 0.022, 0.16)
  }
  scale(0, 0, 0.2, 0.066, 16, 0.045)
  // Leave out what lies under a higher scale.
  const seen: number[] = []
  let own = 0
  for (let i = 0; i < index.length; i += 3) {
    if (covers[own + 1]?.before === i) own++
    const corners = index.slice(i, i + 3)
    const hidden = covers.some(
      (c) =>
        c.z > covers[own].z &&
        corners.every((k) => Math.hypot(at[k * 3] - c.x, at[k * 3 + 1] - c.y) < c.r),
    )
    if (!hidden) seen.push(...corners)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  g.setIndex(seen)
  // The back closes on one plain disc.
  return fuse(
    toned(g, (i) => (lip[i] ? 0xfdfaf2 : 0x8d8263)),
    painted(new T.CircleGeometry(0.33, 16).translate(0, 0, -0.004), 0x877c5e),
  )
}

// One run of open lattice, front +z. The openings are square. Darker posts carry a ball.
function lattice(length: number) {
  const parts: T.BufferGeometry[] = []
  const high = 1.37
  for (const s of [-1, 1]) {
    parts.push(slab((s * length) / 2, 0, 0, 0.15, high + 0.1, 0.15, burnt))
    parts.push(
      painted(new T.SphereGeometry(0.078, 10, 7).translate((s * length) / 2, high + 0.165, 0), 0x8d8472),
    )
  }
  parts.push(slab(0, high - 0.03, 0, length, 0.1, 0.09, terracotta))
  for (const y of [0.12, 0.43, 0.74, 1.05]) parts.push(slab(0, y, 0, length, 0.08, 0.05, terracotta))
  const n = Math.max(2, Math.round(length / 0.31))
  for (let i = 1; i < n; i++)
    parts.push(slab((i / n - 0.5) * length, 0.14, 0, 0.08, high - 0.15, 0.035, terracotta))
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

// One run of trellis from a to b with its rosettes. `foot` is the ground there.
export function trellisRun(
  a: readonly [number, number],
  b: readonly [number, number],
  blooms: readonly number[],
  foot: number,
) {
  // Local x follows the run and the front faces its left-hand side.
  const du = b[0] - a[0],
    dv = b[1] - a[1],
    length = Math.hypot(du, dv)
  const bearing = (Math.atan2(dv, du) * 180) / Math.PI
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
export function lambertStand(garden: Garden) {
  for (const { a, b, blooms } of trellis) {
    // In the west no fence turns the corner: CNAM-II-74 looks across it.
    if (garden.side < 0 && b[0] > 29.3 && b[1] < -24.5) continue
    trellisRun(a, b, blooms, turf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) - 0.03)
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
    if (name === 'draped') relief('lambert-draped', draped, u, top + 0.02, v, 1, 1, 1, 0xffffff, 20)
    if (name === 'bowl') relief('lambert-bowl', bowl, u, top + 0.02, v, 1, 1, 1, 0xffffff, 90)
  }
}
