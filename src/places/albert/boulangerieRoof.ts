import type { Form, XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { hall, oven, roof, roofAt } from './boulangeriePlan.ts'
import { tiles } from './pharmacieRoof.ts'
import { deck } from './tousShell.ts'

// The roofs of the bakery: red interlocking tiles between broad hips of white cement (A47999,
// notice 00159582), and the same tiles low over the oven (A45440).
// Measured against the white walls beside them in A45440 and A45620S: a dull rose.
// A45436X and A45619S have them redder and darker than that in the sun.
const reds = [0x806a5a, 0x897261, 0x766153, 0x8f7766, 0x7d6758, 0x725f50]
const tiling = {
  wide: 0.215,
  long: 0.34,
  colours: reds,
  finish: 'tile' as const,
  shade: 0.45,
  wave: true,
}
export const cement = 0xa7a5a0

// A slope over a level eave from a to b, left to right for someone who looks at it. The edges
// lean from the eave to l and r at its top.
function slope(f: Form, a: XYZ, b: XYZ, l: XYZ, r: XYZ) {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2])
  const [ex, ez] = [(b[0] - a[0]) / long, (b[2] - a[2]) / long]
  const along = (p: XYZ) => (p[0] - a[0]) * ex + (p[2] - a[2]) * ez
  // Level and square to the eave, into the roof.
  const [ix, iz] = [ez, -ex]
  const deep = (l[0] - a[0]) * ix + (l[2] - a[2]) * iz
  const rise = l[1] - a[1]
  const steep = Math.hypot(deep, rise)
  const [c, s] = [deep / steep, rise / steep]
  const at = (u: number, v: number, lift: number): XYZ => [
    a[0] + u * ex + ix * (v * c - lift * s),
    a[1] + v * s + lift * c,
    a[2] + u * ez + iz * (v * c - lift * s),
  ]
  const [p, q] = [along(l), along(r)]
  tiles(
    f,
    at,
    (v) => (p * v) / steep,
    (v) => long + ((q - long) * v) / steep,
    steep,
    tiling,
  )
}
// Cement laid by hand along a hip or a ridge: a broad band with a rounded back.
function band(f: Form, a: XYZ, b: XYZ, wide = 0.25) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.5))
  const at = (t: number): XYZ => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]
  // Trowelled nearly flat, with a crooked edge.
  f.use('stucco', 0xa8a49b, 0.94)
  for (let i = 0; i < n; i++) {
    f.bar(at(i / n), at((i + 1.02) / n), wide * f.vary(0.07), 0.17 * f.vary(0.06))
  }
}

export function roofs(f: Form) {
  const { east, west, north, south, slab, top, wing } = roof
  const [under, y] = slab
  // The slab, cut back where the lower wing begins.
  const line: P[] = [
    [east, north],
    [east, south],
    [hall.west, south],
    [hall.west, wing.z],
    [-39.0, wing.z],
    [west, north],
  ]
  f.use('gypsum', cement)
  deck(f, line, under, y)
  const eave = y + 0.01
  const inset = 0.05
  const [E, W, N, S] = [east - inset, west + inset, north + inset, south - inset]
  const peak: XYZ = [top.x, top.y, top.z]
  const corner = (x: number, z: number): XYZ => [x, eave, z]
  slope(f, corner(E, N), corner(W, N), peak, peak)
  slope(f, corner(W, N), corner(W, S), peak, peak)
  slope(f, corner(W, S), corner(E, S), peak, peak)
  slope(f, corner(E, S), corner(E, N), peak, peak)
  for (const [x, z] of [
    [E, N],
    [W, N],
    [W, S],
    [E, S],
  ]) {
    // Its foot stops on the corner of the slab, bedded in mortar.
    f.use('stucco', 0xa8a49b, 0.94)
    f.box(
      x - 0.045 * Math.sign(x - top.x),
      eave - 0.02,
      z - 0.045 * Math.sign(z - top.z),
      0.16,
      0.09,
      0.16,
      0.02,
    )
    band(f, [x - 0.02 * (x - top.x), eave + 0.045, z - 0.02 * (z - top.z)], [top.x, top.y + 0.04, top.z])
  }
  f.use('gypsum', cement)
  f.lathe(
    top.x,
    top.z,
    [
      [top.y - 0.12, 0.2],
      [top.y + 0.05, 0.13],
      [top.y + 0.1, 0.06],
      [top.y + 0.11, 0],
    ],
    14,
  )
  // The wing dies into the west slope of the tall roof.
  const meet = (h: number) => W + ((top.x - W) * (h - eave)) / (top.y - eave)
  const { ridge } = wing
  const far = hall.west - 0.03
  const head: XYZ = [meet(ridge.y), ridge.y, ridge.z]
  const end: XYZ = [far, ridge.y, ridge.z]
  slope(f, [W, eave, wing.z + inset], [far, eave, wing.z + inset], head, end)
  slope(f, [far, eave, S], [W, eave, S], end, head)
  band(f, [head[0] - 0.05, ridge.y + 0.02, ridge.z], [far, ridge.y + 0.02, ridge.z], 0.22)
  // Lead lies in the valley between the two.
  f.use('zinc', 0x77756f)
  f.tube([[W, eave + 0.01, wing.z + 0.02], head], 0.03, 6)
  behind(f)
}
// The low roof over the oven, on both sides of the stack.
function behind(f: Form) {
  const { stack, steps, west, east, roof: r } = oven
  const over = 0.14
  const parts: readonly (readonly [l: number, r: number, foot: number])[] = [
    [west.x - 0.02, steps[1].x[0], west.z + over],
    [steps[1].x[0], stack.x[1], stack.z[0] + 0.02],
    [stack.x[1], east.x, east.z + over],
  ]
  for (const [a, b, foot] of parts) {
    const y = roofAt(foot)
    slope(f, [a, y, foot], [b, y, foot], [a, r.top.y, r.top.z], [b, r.top.y, r.top.z])
    f.use('plaster', 0xa3a09a)
    f.quad(
      [a, r.top.y - 0.03, r.top.z],
      [b, r.top.y - 0.03, r.top.z],
      [b, y - 0.03, foot],
      [a, y - 0.03, foot],
    )
  }
  band(f, [west.x, r.top.y + 0.03, r.top.z], [east.x, r.top.y + 0.03, r.top.z], 0.2)
  // A white cement edge closes the tiles over the wall to the west.
  f.use('gypsum', cement)
  f.bar(
    [west.x - 0.02, r.top.y, r.top.z],
    [west.x - 0.02, roofAt(west.z + over), west.z + over],
    0.1,
    0.09,
  )
  // Gutters of pale zinc. Bulbs sit along the one beside the door.
  f.use('zinc', 0xb5b3aa)
  for (const [a, b, foot] of [parts[0], parts[2]]) {
    const y = roofAt(foot) - 0.03
    f.tube(
      [
        [a - 0.05, y, foot + 0.05],
        [b + (a < -36 ? 0.12 : 0), y, foot + 0.05],
      ],
      0.042,
      12,
    )
  }
  const [a, b, foot] = parts[2]
  globes(
    f,
    [a + 0.05, roofAt(foot) + 0.06, foot + 0.07],
    [b - 0.05, roofAt(foot) + 0.06, foot + 0.07],
    0.034,
  )
}
// Round bulbs of clear glass side by side, each in a small holder.
export function globes(
  f: Form,
  a: XYZ,
  b: XYZ,
  r: number,
  pitch = 0.105,
  finish: 'glaze' | 'pane' = 'glaze',
) {
  const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / pitch)
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = a.map((v, k) => v + ((b[k] - v) * i) / n)
    f.use('metal', 0x6f6a5c)
    f.lathe(
      x,
      z,
      [
        [y - r * 1.7, r * 0.42],
        [y - r * 0.85, r * 0.42],
      ],
      8,
    )
    f.use(finish, 0xd9d8d0, f.vary(0.05))
    f.lathe(
      x,
      z,
      Array.from({ length: 9 }, (_, k) => {
        const t = -Math.PI / 2 + (k * Math.PI) / 8
        return [y + r * Math.sin(t), r * Math.cos(t)]
      }),
      12,
    )
  }
}
