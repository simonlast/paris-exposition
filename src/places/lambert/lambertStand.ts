// The built parts of Jacques Lambert's two gardens: striped shafts, trellis
// with shell rosettes, the stepped flower stand under its scalloped arch, and
// the figures on their plinths. Positions, and the u and v that these forms
// are drawn in, are explained in lambertSites.ts.
import * as T from 'three'
import { keepTiers, tierShapes } from '../../renderer/tiers.ts'
import { relief } from '../../kit/kit.ts'
import { front, plinths, pots, potHeight, shelves, trellis, turf, type Garden } from './lambertSites.ts'
import { bar } from '../../kit/furniture/seating.ts'
import {
  ball,
  blend,
  fuse,
  limb,
  model,
  painted,
  sheet,
  slab,
  type Field,
  type V3,
} from '../../kit/southKit.ts'

// The paint of June, terracotta and cream: A45499S, A45568S, A45547 and A45591S.
// By September, in A47096S, it had bleached to salmon and pink.
const orange = 0xb47c5d,
  cream = 0xe8dfc8,
  blue = 0xa9b6d2
const terracotta = 0xb87c58,
  burnt = 0xa8694a
const rope = 0xb3a37c,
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

// A gilded rope, thin at both ends and thick where it hangs lowest, with three rings of twine
// round that place (A45591S at 2,000 px).
function loop(path: V3[]) {
  const points = path.map((q) => new T.Vector3(...q)),
    n = path.length - 1
  const out = new T.Vector3(),
    side = new T.Vector3(),
    along = new T.Vector3()
  const tube = (from: number, to: number, round: number, rows: number, wide: (t: number) => number) =>
    sheet(
      round,
      rows,
      (u, v) => {
        const t = from + (to - from) * v,
          i = Math.min(n - 1, Math.floor(t * n))
        along.subVectors(points[Math.min(n, i + 2)], points[Math.max(0, i - 1)]).normalize()
        const c = points[i].clone().lerp(points[i + 1], t * n - i)
        out.set(c.x, 0, c.z).normalize()
        out.addScaledVector(along, -out.dot(along)).normalize()
        side.crossVectors(along, out)
        const a = (u - 0.5) * turn
        return c
          .addScaledVector(out, wide(t) * Math.cos(a))
          .addScaledVector(side, wide(t) * Math.sin(a))
          .toArray()
      },
      from === 0 ? rope : umber,
    )
  const thick = (t: number) => 0.011 + 0.014 * Math.sin(Math.PI * t) ** 1.6
  return [
    tube(0, 1, 5, 16, thick),
    ...[-1, 0, 1].map((k) =>
      tube(0.5 + 0.018 * k - 0.007, 0.5 + 0.018 * k + 0.007, 5, 2, (t) =>
        Math.abs(t - 0.5 - 0.018 * k) < 0.003 ? 0.032 : 0.022,
      ),
    ),
  ]
}

// A46336S and A45591S, from half as far as any other plate. Orange below, with a pale
// blue line on each arris. Above, every face has a cream panel with round lower corners,
// and a grey gutter between. Loops of thin rope hang from the collar, a second row
// ends in tassels, and the four tall shafts are tied round again beneath it. The bud is a pale core in a cage of six broad leaves and six narrow pale ones, on a heavy ring over a sloping shoulder.
export function beaconForm(h: number, tall: boolean) {
  const base = 0.82,
    top = 0.47,
    budWidth = tall ? 0.49 : 0.52
  const budHeight = tall ? 1.5 : 1.33
  const foot = 0.15,
    neck = h - budHeight,
    seam = neck - (tall ? 1.72 : 1.52)
  const across = (y: number) => base + ((top - base) * (y - foot)) / (neck - foot)
  const shoulder = neck - 0.13
  const parts = [
    octagon(foot, seam + 0.12, across(foot), across(seam + 0.12), orange),
    octagon(seam + 0.12, shoulder, across(seam + 0.12), across(shoulder), 0x9c9aa0),
    octagon(shoulder, neck, across(shoulder), 0.4, 0xb9b09d),
  ]
  const spoke = (a: number, y: number, out = 0): V3 => {
    // Distance to the flat side at this angle.
    const local = ((((a + Math.PI / 8) % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4)) - Math.PI / 8
    const r = across(y) / 2 / Math.cos(local) + out
    return [Math.sin(a) * r, y, Math.cos(a) * r]
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * turn) / 8
    parts.push(bar([spoke(a, foot, -0.004), spoke(a, neck, -0.004)], 0.021, blue, 0, 4))
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * turn) / 8
    // Up a narrowing face, with its lower corners rounded off.
    const g = sheet(
      6,
      7,
      (u, v) => {
        const y = seam + (shoulder - 0.015 - seam) * v ** 2.4
        const half = 0.5 * across(y) * Math.tan(Math.PI / 8) - 0.022,
          round = 0.05,
          low = Math.max(0, 1 - (y - seam) / round)
        const x = (2 * u - 1) * (half - round * (1 - Math.sqrt(1 - low * low)))
        const out = across(y) / 2 + 0.006
        return [Math.cos(a) * x + Math.sin(a) * out, y, -Math.sin(a) * x + Math.cos(a) * out]
      },
      cream,
    )
    parts.push(g)
  }
  // Height, drop, where it starts, how far round it goes in quarters of a turn, and
  // every how many of them has one. On the low shafts the loops hang side by side. On the
  // tall ones they cross, and the rows below hang from two opposite sides alone.
  const tiers: [number, number, number, number, number][] = tall
    ? [
        [neck - 0.06, 1.14, 0, 1.5, 1],
        [neck - 1.2, 1.3, 0, 1.5, 2],
        [neck - 2.6, 0.09, 1, 2, 2],
        [neck - 2.68, 0.95, 0, 1.5, 2],
      ]
    : [
        [neck - 0.06, 1.02, 0, 1, 1],
        [neck - 1.08, 0.86, 0.5, 1, 1],
      ]
  for (const [y, dip, phase, span, every] of tiers)
    for (let q = 0; q < 4; q += every) {
      const path: V3[] = []
      for (let i = 0; i <= 16; i++) {
        const t = i / 16,
          sink = Math.sqrt(4 * t * (1 - t))
        path.push(
          spoke(((q + phase + 0.5 + span * (t - 0.5)) * turn) / 4, y - dip * sink, 0.014 + 0.016 * sink),
        )
      }
      parts.push(...loop(path))
      if (y > neck - 0.1 || dip < 0.2) continue
      const a = ((q + phase + 0.5) * turn) / 4
      parts.push(bar([spoke(a, y - dip, 0.035), spoke(a, y - dip - 0.3, 0.03)], 0.026, rope, 0, 6))
    }
  // The heavy ring: four long dark rolls, and between them four pale ones with a rib on either
  // side, each over the ends of two ropes (A45591S).
  parts.push(
    painted(
      new T.TorusGeometry(0.235, 0.05, 5, 20).rotateX(Math.PI / 2).translate(0, neck - 0.035, 0),
      umber,
    ),
  )
  for (let i = 0; i < 4; i++) {
    const lobe = (a: number, wide: number, high: number, deep: number, tones: [number, number]) =>
      parts.push(
        painted(
          new T.SphereGeometry(1, wide > 0.09 ? 9 : 7, 6)
            .scale(wide, high, deep)
            .translate(0, neck + 0.03, 0.262)
            .rotateY((a * turn) / 4),
          (_x, y) => (y > neck + 0.01 ? tones[0] : tones[1]),
        ),
      )
    lobe(i, 0.047, 0.1, 0.092, [0xc9bc98, 0x9a8b69])
    for (const s of [-1, 1]) lobe(i + 0.17 * s, 0.022, 0.092, 0.083, [gilt, 0x7d6d52])
    for (const s of [-1, 1]) lobe(i + 0.5 + 0.14 * s, 0.1, 0.085, 0.078, [0x6b543c, 0x4a3a2a])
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
    const k = Math.max(
      1,
      profile.findIndex((q) => q[0] >= y),
    )
    const [a, b] = [profile[k - 1], profile[k]]
    return (budWidth / 2) * (a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]))
  }
  parts.push(
    painted(
      new T.LatheGeometry(
        profile.map(([y, w]) => new T.Vector2((budWidth / 2) * w * 0.84, lift(y))),
        18,
      ),
      0xe9e1cf,
    ),
  )
  // Six broad leaves in the paint of the shaft, pointed at the head. Between them stand
  // six narrow pale ones with fine dark lines. A45593S shows them in June, A47096S from 15 m.
  for (let i = 0; i < 12; i++) {
    const a = (i * turn) / 12,
      broad = i % 2 === 0,
      high = broad ? 0.92 : 0.85
    const at = (u: number, v: number): V3 => {
      const y = v * high,
        side = 2 * u - 1
      const free = Math.max(0, v - 0.62) / 0.38
      const wide =
        (broad ? 0.4 : 0.2) * reach(Math.min(y, 0.72)) * (1 - (broad ? 0.9 : 0.4) * free ** 1.8)
      // The heads lean in over the core, a little proud of it.
      const out =
        (y < 0.62 ? reach(y) : reach(0.62) * (1 - 0.34 * ((y - 0.62) / 0.3) ** 1.7)) +
        (broad ? 0.018 + 0.03 * (1 - side * side) : 0.012)
      return [
        Math.sin(a) * out + Math.cos(a) * side * wide,
        lift(y),
        Math.cos(a) * out - Math.sin(a) * side * wide,
      ]
    }
    // Columns of points across the leaf, by their share of its half width.
    const colour = (x: number, y: number, z: number) => {
      const off =
        Math.abs(x * Math.cos(a) - z * Math.sin(a)) /
        ((broad ? 0.4 : 0.2) * reach(Math.min(0.72, (y - lift(0)) / (lift(1) - lift(0)))))
      if (broad) return off > 0.8 ? 0x50402f : off > 0.45 ? 0x775237 : 0x835c3f
      return off < 0.15 || (off > 0.5 && off < 0.8) ? 0xd9d0b9 : 0x7d7264
    }
    parts.push(
      sheet(6, 13, at, colour),
      sheet(4, 4, (u, v) => at(u, 0.72 + 0.28 * v), 0x574a3c, true),
    )
    // A pale rib runs up the middle of each broad leaf, almost to its point.
    if (broad)
      parts.push(
        sheet(
          2,
          11,
          (u, v) => {
            const [x, y, z] = at(0.5, 0.97 * v),
              wide = 0.014 * (1 - 0.6 * v ** 3),
              s = 2 * u - 1,
              out = 0.018 * (1 - s * s) - 0.004
            return [
              x + Math.sin(a) * out + Math.cos(a) * s * wide,
              y,
              z + Math.cos(a) * out - Math.sin(a) * s * wide,
            ]
          },
          0xcdc09c,
        ),
      )
  }
  const tip = new T.LatheGeometry(
    [
      [0.46, 0.78],
      [0.44, 0.87],
      [0.24, 0.97],
      [0.001, 1.05],
    ].map(([r, y]) => new T.Vector2((budWidth / 2) * r * 1.25, neck + (y * budHeight) / 1.05)),
    10,
  )
  parts.push(painted(tip, 0xe6e0d2))
  return fuse(...parts)
}

// Plaster medallions in a warm grey under raised white cords. Eight great
// loops cross each other like the petals drawn with a pair of compasses, eight
// more show their tips between them at the rim, and a ringed boss sits in the
// middle. The ground swells in every space between the cords. Read from the
// full scans of A47096S, A45499S and A45568S.
export function rosetteForm() {
  const full = medallion(1.5),
    size = new T.Vector3(0.98, 1, 1)
  const [, ...far] = tierShapes(medallion(0.6), size)
  keepTiers(full, size, [full, ...far])
  return full
}
// `fine` scales the number of sides of each loop.
function medallion(fine: number) {
  const R = 0.405,
    // Loops two apart cross at 0.55 of the way out, neighbours at 0.9.
    away = 0.565 * R,
    r = 0.435 * R,
    boss = 0.255 * R,
    cord = 0.0108
  type Loop = { x: number; y: number; a: number }
  const loops = (offset: number): Loop[] =>
    Array.from({ length: 8 }, (_, i) => {
      const a = ((i + offset) * turn) / 8
      return { x: Math.sin(a) * away, y: Math.cos(a) * away, a }
    })
  const front = loops(0),
    behind = loops(0.5)
  const within = (x: number, y: number) => front.some((c) => Math.hypot(x - c.x, y - c.y) < r)
  const bead = new T.Color(0xbab7a5),
    shade = new T.Color(0x6e6a57),
    tint = new T.Color()
  // Distance to the nearest cord that shows.
  const gap = (x: number, y: number) => {
    const d = Math.abs(Math.hypot(x, y) - boss)
    if (Math.hypot(x, y) < boss) return d
    let least = d
    for (const c of front) least = Math.min(least, Math.abs(Math.hypot(x - c.x, y - c.y) - r))
    if (!within(x, y))
      for (const c of behind) least = Math.min(least, Math.abs(Math.hypot(x - c.x, y - c.y) - r))
    return least
  }
  const ground = (x: number, y: number) => {
    const out = Math.hypot(x, y)
    const high = out < boss ? 0.048 : 0.034 * (1 - out / R)
    // Every space holds a full round bead, as high as it is wide.
    const free = Math.max(0, gap(x, y) - 0.5 * cord)
    const k = Math.min(1, free / (out < boss ? 0.09 : 0.058))
    return high - 0.004 + (out < boss ? 0.05 : 0.043) * Math.sqrt(k * (2 - k))
  }
  const rings = Math.round(17 * fine),
    sides = 8 * Math.round(7 * fine)
  // The rim follows the outermost cords.
  const rim = (a: number) => {
    let far = 0
    for (const c of [...front, ...behind]) {
      const along = Math.cos(a - c.a) * away,
        off = Math.sin(a - c.a) * away
      if (Math.abs(off) < r) far = Math.max(far, along + Math.sqrt(r * r - off * off))
    }
    return far
  }
  const plate = sheet(
    sides,
    rings,
    (u, v) => {
      const a = -u * turn,
        k = Math.max(0.0001, 1 - v) * rim(a)
      const x = Math.sin(a) * k,
        y = Math.cos(a) * k
      return [x, y, v === 0 ? -0.012 : ground(x, y)]
    },
    // Dust and shade gather against the cords, so the middle of each bead is palest.
    (x, y) =>
      tint
        .copy(shade)
        .lerp(bead, Math.min(1, gap(x, y) / 0.034) ** 0.8)
        .getHex(),
  )
  // Each loop leans, so that it passes over one neighbour and under the other.
  const cords: T.BufferGeometry[] = []
  const steps = Math.round(34 * fine)
  const wind = (
    cx: number,
    cy: number,
    radius: number,
    start: number,
    lift: number,
    shown: (x: number, y: number) => boolean,
  ) => {
    const at = (i: number) => start + (i * turn) / steps
    const point = (a: number, k: number, h: number): V3 => {
      const x = cx + Math.sin(a) * (radius + k),
        y = cy + Math.cos(a) * (radius + k)
      return [
        x,
        y,
        0.034 * Math.max(0, 1 - Math.hypot(x, y) / R) + lift + h + 0.009 * Math.sin(a - start),
      ]
    }
    let from = -1
    for (let i = 0; i <= steps; i++) {
      const a = at(i + 0.5)
      const on = i < steps && shown(cx + Math.sin(a) * radius, cy + Math.cos(a) * radius)
      if (on && from < 0) from = i
      if (on || from < 0) continue
      const [first, last] = [from, i]
      const section: [number, number][] = [
        [-cord, -0.012],
        [-0.7 * cord, 0.009],
        [0.7 * cord, 0.009],
        [cord, -0.012],
      ]
      cords.push(
        sheet(
          3,
          last - first,
          (u, v) => point(at(first + v * (last - first)), ...section[Math.round(u * 3)]),
          0xfdfaf2,
          true,
        ),
      )
      from = -1
    }
  }
  for (const c of front) wind(c.x, c.y, r, c.a, 0.012, (x, y) => Math.hypot(x, y) > boss)
  for (const c of behind) wind(c.x, c.y, r, c.a, 0.002, (x, y) => !within(x, y))
  wind(0, 0, boss, 0, 0.03, () => true)
  // The back closes on one plain disc.
  return fuse(plate, ...cords, painted(new T.CircleGeometry(0.33, 16).translate(0, 0, -0.012), 0x877c5e))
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
  for (const { a, b, blooms, level } of trellis(garden)) {
    // In the west no fence turns the corner: CNAM-II-74 looks across it.
    if (garden.side < 0 && b[0] > 29.3 && b[1] < -24.5) continue
    // Nor does it run on along the shop: A45591S and A46194S show bare wall there.
    if (garden.side < 0 && b[1] < -25 && b[0] < 20.9) continue
    const foot = level ? turf(35.8, 2.63) + 0.04 : turf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) - 0.03
    trellisRun(a, b, blooms, foot)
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
      // A low block and a slab. Heights from A45591S, widths from A46194S too.
      relief('lambert-block', () => plinth(w, top - 0.16 - foot, d), u, foot, v, 1, 1, 1, 0xffffff)
      relief('lambert-slab', () => plinth(0.98, 0.16, 0.98), u, top - 0.16, v, 1, 1, 1, 0xffffff)
    }
    if (name === 'dancer') relief('lambert-dancer', dancer, u, top + 0.13, v, 1, 1, 1, 0xffffff)
    if (name === 'draped') relief('lambert-draped', draped, u, top + 0.02, v, 1, 1, 1, 0xffffff, 20)
    if (name === 'bowl') relief('lambert-bowl', bowl, u, top + 0.02, v, 1, 1, 1, 0xffffff, 90)
  }
}
