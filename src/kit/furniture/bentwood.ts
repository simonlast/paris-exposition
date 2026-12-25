// The furniture of the Halte-relais, read from the colour plates A45625S, A45626S and
// A45627S and from Cnum plate II-51: cane armless chairs with a hooped back, folding
// tables on crossed legs, wicker armchairs in blue and in cream, and laid tables.
import * as T from 'three'
import { fuse, painted, sheet, slab, type V3 } from '../southKit.ts'
import { curve, rod, tiered } from './chairs.ts'

const mix = (a: number, b: number, t: number) => {
  const c = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s
  return c(16) | c(8) | c(0)
}
const roll = (n: number) => {
  const v = Math.sin(n * 91.7) * 43758.5453
  return v - Math.floor(v)
}
// Peeled cane, honey where hands wear it and dark at the knots.
const cane = (seed: number) => (x: number, y: number, z: number) => {
  const n = roll(Math.round(x * 90) + 7 * Math.round(y * 60) + 13 * Math.round(z * 90) + seed)
  const knot = roll(Math.round(y * 26) + 3 * Math.round((x + z) * 22) + seed) > 0.9
  return mix(knot ? 0xb89a66 : 0xf0e4c4, 0xd6c094, 0.6 * n)
}
const both = [-1, 1]
const seatTop = 0.455

// One in four backs has canes that fan out from the seat. The others stand upright.
function caneForm(fan: boolean, seed: number, fine: boolean) {
  const paint = cane(seed)
  const parts: T.BufferGeometry[] = []
  const line = (points: V3[], r: number, n: number) =>
    parts.push(rod(curve(points, fine ? n : Math.ceil(n / 4)), r, paint, fine ? 8 : 4))
  // The hoop and the back legs are one bent cane.
  const lean = (y: number) => -0.185 - 0.2 * Math.max(0, y - seatTop) ** 1.15
  const half: V3[] = [
    [0.2, 0.012, -0.25],
    [0.19, 0.24, -0.205],
    [0.182, seatTop, lean(seatTop)],
    [0.196, 0.62, lean(0.62)],
    [0.203, 0.76, lean(0.76)],
    [0.19, 0.85, lean(0.85)],
    [0.14, 0.9, lean(0.9)],
    [0.06, 0.912, lean(0.912)],
  ]
  line([...half, ...[...half].reverse().map(([x, y, z]): V3 => [-x, y, z])], 0.0145, 64)
  const top = (x: number) => 0.905 - 0.9 * Math.max(0, Math.abs(x) - 0.08) ** 1.6
  const up = (x0: number, x1: number, bow = 0) => {
    const h = top(x1)
    line(
      [
        [x0, seatTop - 0.005, lean(seatTop)],
        [x0 + (x1 - x0) * 0.35 + bow, 0.6, lean(0.6)],
        [x0 + (x1 - x0) * 0.75 + bow, 0.76, lean(0.76)],
        [x1, h, lean(h)],
      ],
      0.009,
      12,
    )
  }
  if (fan) {
    up(0, 0)
    for (const s of both) {
      up(s * 0.025, s * 0.075)
      up(s * 0.05, s * 0.15, s * 0.012)
    }
  } else for (const x of [-0.105, -0.036, 0.036, 0.105]) up(x, x * 1.12)
  // Seat: a hoop of cane filled with a close weave.
  const plan = (a: number, k: number): V3 => {
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const r = k / (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (1 / 3)
    return [0.205 * r * c, seatTop, 0.2 * r * s - 0.005]
  }
  line(
    Array.from({ length: 17 }, (_, i) => plan((i / 16) * Math.PI * 2, 1)),
    0.015,
    48,
  )
  const n = fine ? 26 : 5
  for (const back of [false, true])
    parts.push(
      sheet(
        n,
        n,
        (u, v) => {
          // The square of the weave, drawn out to the hoop.
          const [p, q] = [2 * u - 1, 2 * v - 1]
          const m = Math.max(Math.abs(p), Math.abs(q)),
            [x, , z] = plan(Math.atan2(q, p), m)
          const weave = fine ? 0.0016 * ((Math.round(u * n) + Math.round(v * n)) % 2) : 0
          return [x, seatTop + 0.004 - 0.01 * (1 - m) + weave - (back ? 0.006 : 0), z]
        },
        (x, _y, z) =>
          mix(0xeee2c2, 0xcdb584, 0.7 * roll(Math.round(x * 70) * 5 + Math.round(z * 70) * 11 + seed)),
        !back,
      ),
    )
  // Front legs, the struts that spring from every leg to the rim, and a low hoop.
  for (const s of both) {
    line(
      [
        [s * 0.17, seatTop - 0.01, 0.165],
        [s * 0.185, 0.24, 0.185],
        [s * 0.2, 0.012, 0.205],
      ],
      0.0145,
      8,
    )
    for (const [x, z, a, b] of [
      [0.183, 0.182, 0.06, 0.19],
      [0.183, 0.182, 0.2, 0.05],
      [0.188, -0.21, 0.06, -0.195],
      [0.188, -0.21, 0.2, -0.06],
    ])
      line(
        [
          [s * x, 0.29, z],
          [s * (x * 0.62 + a * 0.38), 0.38, z * 0.62 + b * 0.38],
          [s * a, seatTop - 0.012, b],
        ],
        0.0085,
        8,
      )
  }
  line(
    Array.from({ length: 13 }, (_, i): V3 => {
      const a = (i / 12) * Math.PI * 2 + Math.PI / 4
      return [0.24 * Math.cos(a) * 0.98, 0.17, 0.245 * Math.sin(a) - 0.012]
    }),
    0.0095,
    32,
  )
  return fuse(...parts)
}
export const caneChair = (fan: boolean, seed = 1) => tiered((fine) => caneForm(fan, seed, fine))

// A folding table with a painted top. Its legs cross under the long sides.
function crossedForm(fine: boolean) {
  const wood = 0xe9e7d8,
    edge = 0xd2d0be,
    iron = 0x8f9a86
  const parts: T.BufferGeometry[] = []
  const [w, d, h] = [0.62, 0.54, 0.735]
  const boards = 5
  for (let i = 0; i < boards; i++)
    parts.push(
      slab(
        0,
        h - 0.012,
        ((i + 0.5) / boards - 0.5) * d,
        w,
        0.022,
        d / boards - (fine ? 0.004 : 0),
        mix(wood, edge, 0.5 * roll(i + 3)),
      ),
    )
  for (const s of both) {
    parts.push(slab(s * 0.22, h - 0.034, 0, 0.035, 0.022, d - 0.06, edge))
    const leg = (x0: number, x1: number, z: number) =>
      parts.push(
        rod(
          [
            new T.Vector3(x0, 0.01, z),
            new T.Vector3((x0 + x1) / 2, h / 2, z),
            new T.Vector3(x1, h - 0.03, z),
          ],
          0.013,
          (_x, y) => mix(y < 0.05 ? 0x9a9d8b : 0xe0decd, iron, 0.2),
          fine ? 8 : 4,
        ),
      )
    leg(-0.27, 0.23, s * 0.2)
    leg(0.27, -0.23, s * 0.172)
  }
  for (const x of both)
    parts.push(
      rod(
        [new T.Vector3(x * 0.2, 0.11, -0.2), new T.Vector3(x * 0.2, 0.11, 0.2)],
        0.009,
        () => 0xb5b5a2,
        fine ? 7 : 4,
      ),
    )
  return fuse(...parts)
}
export const crossedTable = () => tiered(crossedForm)

// Woven armchair. The arms run on into the back. Blue with a cream thread, or cream.
function wickerForm(blue: boolean, fine: boolean) {
  const [body, thread] = blue ? [0x46608f, 0xb9bdb8] : [0xe0d3b2, 0xa88b5c]
  const parts: T.BufferGeometry[] = []
  const [nu, nv] = fine ? [84, 34] : [16, 5]
  // From the front of one arm round the back to the other.
  const rim = (u: number) => {
    const a = Math.abs(2 * u - 1)
    return (
      0.9 -
      0.25 *
        Math.min(1, Math.max(0, (a - 0.34) / 0.3)) ** 2 *
        (3 - 2 * Math.min(1, Math.max(0, (a - 0.34) / 0.3)))
    )
  }
  const round = (u: number, y: number, out: number): V3 => {
    const a = (2 * u - 1) * 2.18,
      open = 1 + 0.16 * Math.max(0, y - 0.42)
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const r = (1 / (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (1 / 3)) * open
    return [
      (0.265 * r + out) * s,
      y,
      -(0.245 * r + out) * c - 0.12 * Math.max(0, y - 0.5) * Math.max(0, c),
    ]
  }
  const weave = (i: number, j: number) => (i + j) % 2
  for (const inner of [false, true])
    parts.push(
      sheet(
        nu,
        nv,
        (u, v) => {
          const y = 0.2 + (rim(u) - 0.2) * v
          const k = fine ? 0.0035 * weave(Math.round(u * nu), Math.round(v * nv)) : 0
          return round(u, y, inner ? k - 0.012 : k)
        },
        (x, y, z) => {
          const band = Math.abs(((y * 9) % 1) - 0.5) < 0.12
          return mix(
            body,
            thread,
            (band ? 0.55 : 0.1) +
              0.22 * roll(Math.round(x * 80) + 9 * Math.round(y * 60) + 5 * Math.round(z * 80)),
          )
        },
        inner,
      ),
    )
  const line = (points: V3[], r: number, n: number, colour = body) =>
    parts.push(rod(curve(points, fine ? n : Math.ceil(n / 4)), r, () => colour, fine ? 7 : 4))
  // Plaited rims, the seat and its feet.
  line(
    Array.from({ length: 25 }, (_, i) => round(i / 24, rim(i / 24) + 0.004, -0.004)),
    0.017,
    72,
    mix(body, thread, 0.3),
  )
  line(
    Array.from({ length: 17 }, (_, i) => round(i / 16, 0.2, -0.004)),
    0.012,
    48,
  )
  for (const u of [0, 1])
    line([round(u, 0.2, -0.004), round(u, 0.42, -0.004), round(u, 0.655, -0.004)], 0.015, 8)
  const m = fine ? 24 : 4
  parts.push(
    sheet(
      m,
      m,
      (u, v) => [
        (u - 0.5) * 0.49,
        0.425 +
          0.012 * Math.sin(Math.PI * u) +
          (fine ? 0.002 * weave(Math.round(u * m), Math.round(v * m)) : 0),
        (v - 0.5) * 0.46 - 0.0,
      ],
      (x, _y, z) => mix(body, thread, 0.15 + 0.3 * roll(Math.round(x * 60) + 7 * Math.round(z * 60))),
      true,
    ),
    // The apron at the front.
    sheet(
      m,
      4,
      (u, v) => [(u - 0.5) * 0.47, 0.42 - 0.12 * v, 0.226],
      (x, y) => mix(body, thread, 0.15 + 0.3 * roll(Math.round(x * 60) + 7 * Math.round(y * 60))),
      true,
    ),
  )
  for (const s of both) {
    line(
      [
        [s * 0.215, 0.42, 0.205],
        [s * 0.222, 0.2, 0.212],
        [s * 0.23, 0.01, 0.22],
      ],
      0.017,
      6,
    )
    line(
      [
        [s * 0.2, 0.42, -0.17],
        [s * 0.21, 0.2, -0.2],
        [s * 0.22, 0.01, -0.225],
      ],
      0.017,
      6,
    )
    line(
      [
        [s * 0.226, 0.1, 0.215],
        [s * 0.21, 0.1, -0.205],
      ],
      0.009,
      3,
    )
    line(
      [
        [s * 0.226, 0.05, 0.215],
        [-s * 0.215, 0.3, 0.215],
      ],
      0.007,
      3,
    )
  }
  return fuse(...parts)
}
export const wickerChair = (blue: boolean) => tiered((fine) => wickerForm(blue, fine))

// A small table under a white cloth laid cornerwise, with a napkin folded to a point.
function laidForm(places: number, fine: boolean) {
  const parts: T.BufferGeometry[] = []
  const [r, top] = [0.33, 0.74]
  for (const a of both)
    for (const b of both)
      parts.push(
        rod(
          [new T.Vector3(a * 0.27, 0.01, b * 0.27), new T.Vector3(a * 0.26, top - 0.02, b * 0.26)],
          0.017,
          () => 0x8b6f4b,
          fine ? 8 : 4,
        ),
      )
  for (const s of both)
    parts.push(
      rod(
        [new T.Vector3(-0.265, 0.2, s * 0.265), new T.Vector3(0.265, 0.2, s * 0.265)],
        0.01,
        () => 0x8b6f4b,
        6,
      ),
      rod(
        [new T.Vector3(s * 0.265, 0.2, -0.265), new T.Vector3(s * 0.265, 0.2, 0.265)],
        0.01,
        () => 0x8b6f4b,
        6,
      ),
    )
  parts.push(slab(0, top - 0.012, 0, 2 * r, 0.02, 2 * r, 0xa08863))
  // The cloth breaks at the edge of the table and falls in soft folds.
  const n = fine ? 44 : 14
  const cloth = (u: number, v: number): V3 => {
    const [p, q] = [(2 * u - 1) * 0.6, (2 * v - 1) * 0.6]
    const [x, z] = [(p + q) * 0.7071, (p - q) * 0.7071]
    const [ox, oz] = [Math.max(0, Math.abs(x) - r), Math.max(0, Math.abs(z) - r)]
    const fall = Math.hypot(ox, oz)
    const ripple =
      Math.min(1, fall / 0.12) * 0.014 * Math.sin(16 * (Math.abs(x) > Math.abs(z) ? z : x) + 2 * x)
    const flare = 0.006 + 0.1 * fall + ripple
    return [
      Math.sign(x) * Math.min(Math.abs(x), r) + (ox ? Math.sign(x) * flare : 0),
      top + 0.004 - fall * 0.985 - 0.004 * Math.min(1, fall * 60),
      Math.sign(z) * Math.min(Math.abs(z), r) + (oz ? Math.sign(z) * flare : 0),
    ]
  }
  const linen = (x: number, y: number, z: number) =>
    mix(0xf4f1e8, 0xd9d6cc, 0.5 * roll(Math.round((x + z) * 14)) * (y < top - 0.01 ? 1 : 0.35))
  parts.push(
    sheet(n, n, cloth, linen),
    sheet(
      n,
      n,
      (u, v) => {
        const [x, y, z] = cloth(u, v)
        return [x * 0.994, y - 0.003, z * 0.994]
      },
      () => 0xcfccc2,
      true,
    ),
  )
  // Napkins stand as slack cones beside a glass.
  for (let k = 0; k < places; k++) {
    const a = k * (6.283 / places) + 0.6,
      [x, z] = [0.17 * Math.sin(a), 0.17 * Math.cos(a)]
    const m = fine ? 18 : 6
    for (const inside of [false, true])
      parts.push(
        sheet(
          m,
          5,
          (u, v) => {
            const b = u * 6.283,
              q = 0.052 * (1 - v ** 1.1) * (1 + 0.16 * Math.sin(5 * b + k)) - (inside ? 0.002 : 0)
            return [x + q * Math.cos(b) + 0.012 * v, top + 0.005 + 0.19 * v, z + q * Math.sin(b)]
          },
          () => 0xf6f3ea,
          !inside,
        ),
      )
  }
  return painted(fuse(...parts))
}
export const laidTable = (places: number) => tiered((fine) => laidForm(places, fine))
