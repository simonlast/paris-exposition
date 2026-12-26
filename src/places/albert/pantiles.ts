import { Vector3 as Vector } from 'three'
import type { Form, XYZ } from '../cours/form.ts'

// Round tiles of green glaze on the porch of Algeria, as A48006S shows them: rows
// 15 cm apart, 23 cm of each tile in view, the lowest mouths stopped with white
// mortar, and larger tiles over the hips with a dark lip where each covers the next.
// The plate shows them grey and dull, darkest in the hollows.
const greens = [0x68736f, 0x727a72, 0x5d6966, 0x7d837a, 0x646f6d, 0x70746c]
const glaze = (f: Form, k = 1) =>
  f.use('tile', greens[Math.floor(f.random() * greens.length)], 0.8 * k * f.vary(0.13))

// A triangle that faces the way its normals point.
export function facing(f: Form, p: readonly Vector[], n: readonly Vector[]) {
  const [a, b, c] = p
  const turned =
    new Vector().crossVectors(b.clone().sub(a), c.clone().sub(a)).dot(n[0].clone().add(n[1]).add(n[2])) <
    0
  const order = turned ? [0, 2, 1] : [0, 1, 2]
  const [x, y, z] = order.map((i) => p[i].toArray() as XYZ)
  f.tri(
    x,
    y,
    z,
    order.map((i) => n[i]),
  )
}

// One tile: a half round shell from its low mouth at `a` to its high end at `b`.
export function barrel(
  f: Form,
  a: Vector,
  b: Vector,
  up: Vector,
  low: number,
  high: number,
  arc = Math.PI,
  segments = 8,
  thick = 0.012,
  lip = 0,
) {
  const along = b.clone().sub(a).normalize(),
    side = new Vector().crossVectors(along, up).normalize(),
    out = new Vector().crossVectors(side, along).normalize()
  const angle = (k: number) => Math.PI / 2 - arc / 2 + (arc * k) / segments
  const normal = (k: number) =>
    side
      .clone()
      .multiplyScalar(Math.cos(angle(k)))
      .addScaledVector(out, Math.sin(angle(k)))
  const at = (c: Vector, r: number, k: number) => c.clone().addScaledVector(normal(k), r)
  const mouth = along.clone().negate()
  for (let k = 0; k < segments; k++) {
    const [n, m] = [normal(k), normal(k + 1)]
    const p = [at(a, low, k), at(a, low, k + 1), at(b, high, k + 1), at(b, high, k)]
    facing(f, [p[0], p[1], p[2]], [n, m, m])
    facing(f, [p[0], p[2], p[3]], [n, m, n])
  }
  if (lip) f.use('plaster', lip)
  for (let k = 0; k < segments; k++) {
    const p = [at(a, low, k), at(a, low, k + 1)]
    // The lip shows how thick the clay is. Its glaze is worn to pale clay.
    const q = [at(a, low - thick, k), at(a, low - thick, k + 1)]
    facing(f, [q[0], q[1], p[1]], [mouth, mouth, mouth])
    facing(f, [q[0], p[1], p[0]], [mouth, mouth, mouth])
  }
}

export interface Porch {
  left: number
  right: number
  eave: number
  ridge: number
  front: number
  wall: number
}
const pitch = 0.148,
  course = 0.23
export function pantiles(f: Form, { left: l, right: r, eave, ridge, front, wall }: Porch) {
  const run = front - wall,
    rise = ridge - eave
  const bed = (...p: XYZ[]) => {
    f.use('tile', 0x3d423c)
    p.length === 4 ? f.quad(p[0], p[1], p[2], p[3]) : f.tri(p[0], p[1], p[2])
  }
  bed([l, eave, front], [r, eave, front], [r - run, ridge, wall], [l + run, ridge, wall])
  bed([l, eave, wall], [l, eave, front], [l + run, ridge, wall])
  bed([r, eave, front], [r, eave, wall], [r - run, ridge, wall])

  // `foot` lies on the eave, `way` points up the slope with a level length of one.
  const row = (foot: Vector, way: Vector, level: number) => {
    const slope = new Vector(way.x, rise / run, way.z).normalize(),
      long = level * Math.hypot(1, rise / run),
      across = new Vector(way.z, 0, -way.x),
      up = new Vector().crossVectors(slope, across).normalize()
    if (up.y < 0) up.negate()
    const n = Math.max(1, Math.round(long / course))
    const jog = 0.01 * (f.random() - 0.5)
    const point = (s: number, high: number, side = 0) =>
      foot
        .clone()
        .addScaledVector(slope, s)
        .addScaledVector(up, high)
        .addScaledVector(across, side + jog)
    for (let i = 0; i < n; i++) {
      const s0 = i ? i * course + 0.012 * (f.random() - 0.5) : -0.03,
        s1 = Math.min(long, (i + 1) * course + 0.06)
      if (s1 - s0 < 0.05) continue
      const lean = 0.006 * (f.random() - 0.5)
      glaze(f)
      barrel(f, point(s0, 0.024, lean), point(s1, 0.006), up, 0.066, 0.051, Math.PI, 8, 0.014, 0x9c9d92)
    }
    // Hollow tiles between the rows carry the water over the edge.
    f.use('tile', 0x454d49, f.vary(0.12))
    const cup = [-0.04, -0.022, 0, 0.022, 0.04].map((u) => [u + pitch / 2, 0.004 + 9 * u * u] as const)
    for (let k = 1; k < cup.length; k++) {
      const [a, b] = [cup[k - 1], cup[k]]
      const p = [
        point(-0.05, a[1], a[0]),
        point(-0.05, b[1], b[0]),
        point(long - 0.05, b[1], b[0]),
        point(long - 0.05, a[1], a[0]),
      ]
      facing(f, [p[0], p[1], p[2]], [up, up, up])
      facing(f, [p[0], p[2], p[3]], [up, up, up])
    }
    // Mortar fills the lowest mouth and swells a little out of it.
    f.use('plaster', 0xc6c5bf, f.vary(0.07))
    const mouth = point(-0.036, 0.014),
      swell = point(-0.064, 0.012)
    const ring = (k: number, c: Vector, q: number) => {
      const a = Math.PI * (-0.2 + 1.4 * (k / 12))
      return c
        .clone()
        .addScaledVector(across, q * Math.cos(a))
        .addScaledVector(up, q * (a < 0 || a > Math.PI ? 1.35 : 1.02) * Math.sin(a))
    }
    const size = 0.077 * f.vary(0.07)
    const face = slope.clone().negate()
    for (let k = 0; k < 12; k++) {
      const [a, b, c, d] = [
        ring(k, mouth, size),
        ring(k + 1, mouth, size),
        ring(k + 1, swell, size * 0.62),
        ring(k, swell, size * 0.62),
      ]
      const lit = (p: Vector) => p.clone().sub(mouth).normalize().addScaledVector(face, 1).normalize()
      facing(f, [a, b, c], [lit(a), lit(b), face])
      facing(f, [a, c, d], [lit(a), face, face])
      facing(f, [d, c, swell], [face, face, face])
    }
  }
  const spread = (from: number, to: number) => {
    const n = Math.round((to - from) / pitch)
    return Array.from({ length: n }, (_, i) => from + ((i + 0.5) * (to - from)) / n)
  }
  for (const x of spread(l + 0.09, r - 0.09))
    row(new Vector(x, eave, front), new Vector(0, 0, -1), Math.min(run, x - l, r - x))
  for (const z of spread(wall, front - 0.09)) {
    row(new Vector(l, eave, z), new Vector(1, 0, 0), front - z)
    row(new Vector(r, eave, z), new Vector(-1, 0, 0), front - z)
  }

  // Large tiles over the hips and along the wall at the top.
  const cover = (a: Vector, b: Vector, wide: number, up: Vector) => {
    const n = Math.round(a.distanceTo(b) / 0.4),
      step = b.clone().sub(a).divideScalar(n)
    for (let i = 0; i < n; i++) {
      const low = a.clone().addScaledVector(step, i).addScaledVector(up, 0.028),
        high = a
          .clone()
          .addScaledVector(step, i + 1.1)
          .addScaledVector(up, 0.006)
      if (i === n - 1) high.copy(b)
      f.use('tile', 0x474f4b, f.vary(0.08))
      barrel(
        f,
        low,
        low.clone().addScaledVector(step, 0.055),
        up,
        wide * 1.06,
        wide * 1.055,
        Math.PI * 1.1,
        12,
        0.02,
      )
      glaze(f, 1.2)
      barrel(
        f,
        low.clone().addScaledVector(step, 0.055),
        high,
        up,
        wide * 1.045,
        wide * 0.93,
        Math.PI * 1.1,
        12,
      )
    }
    // The first one is open. Mortar holds it from inside.
    const inside = a.clone().addScaledVector(step, 0.5)
    f.use('plaster', 0xb9b4a6)
    barrel(
      f,
      inside,
      inside.clone().addScaledVector(step, 0.01),
      up,
      wide * 0.96,
      wide * 0.95,
      Math.PI,
      12,
      wide * 0.95,
    )
  }
  for (const e of [1, -1]) {
    const foot = new Vector(e > 0 ? l - 0.05 : r + 0.05, eave - 0.02, front + 0.05),
      head = new Vector(e > 0 ? l + run : r - run, ridge + 0.02, wall + 0.02)
    cover(foot, head, 0.098, new Vector(-e * 0.4, 1, 0.4).normalize())
  }
  cover(
    new Vector(l + run - 0.05, ridge + 0.02, wall + 0.05),
    new Vector(r - run + 0.05, ridge + 0.02, wall + 0.05),
    0.085,
    new Vector(0, 1, 0.5).normalize(),
  )
}
