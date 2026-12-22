import { Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { tiles } from './pharmacieRoof.ts'
import { deck } from './tousShell.ts'
import { along, corner, heights, house, oblique, roof } from './sabotierPlan.ts'
import { balk, onNorth, onOblique } from './sabotier.ts'

// Roofs of the clog-maker's house. The east slope, its eaves, gutter and the grey wall towards
// the pharmacy are in A45700S, A45652XS and A45698S. The pale slope over the oblique front and
// the flat roof behind it follow an air photograph. The article praises the "vivid and gay"
// tiles from Chagny without naming their colour; the warm red is inferred.
const clay = [0x9a4e33, 0xa5583a, 0x8d4630, 0xae6342, 0x94503a, 0x7f4332]
const grey = 0x80858c
const soffit = 0x332a26
const { ridge, out, top, flat, tail, west } = roof
const at = (a: number, b: number, y: number): XYZ => [corner.x - a, y, corner.z + b]
const south = house.south

const foot = along(tail.s, tail.out)
const A = at(ridge, -out.north, top),
  B = at(ridge, south - 0.02, top),
  W = at(west.a, -out.north, west.y),
  T = at(...foot, tail.y)

export function roofs(f: Form) {
  const eave = roof.east(-out.east)
  const crown = roof.east(ridge)
  const east = [
    at(-out.east, south - 0.15, eave),
    at(-out.east, -out.north, eave),
    at(ridge, -out.north, crown),
    at(ridge, south - 0.15, crown),
  ]
  for (const plane of [east, [A, W, T], [A, T, B]]) {
    slope(f, plane)
    underside(f, plane)
  }
  // Round tiles on the ridge.
  f.use('glaze', clay[2], 0.9)
  for (let b = -out.north; b < south - 0.2; b += 0.4) {
    const e = Math.min(b + 0.43, south - 0.15)
    f.tube([at(ridge, b, top - 0.02), at(ridge, e, top - 0.035)], (t) => 0.105 - 0.014 * t, 12)
  }
  verges(f, eave)
  gutter(f, eave)
  greyWall(f)
  behind(f)
}
// Flat tiles with a roll on any plane.
function slope(f: Form, points: XYZ[]) {
  const [o, p, q] = points.map((v) => new Vector3(...v))
  const n = p.clone().sub(o).cross(q.clone().sub(o)).normalize()
  if (n.y < 0) n.negate()
  const u = new Vector3(0, 1, 0).cross(n).normalize(),
    v = n.clone().cross(u)
  const line = points.map((c): P => {
    const d = new Vector3(...c).sub(o)
    return [d.dot(u), d.dot(v)]
  })
  const low = Math.min(...line.map((c) => c[1])),
    high = Math.max(...line.map((c) => c[1]))
  const cross = (s: number) => {
    const h = Math.min(high - 1e-4, Math.max(low + 1e-4, s + low))
    return line.flatMap(([a, b], i) => {
      const [c, d] = line[(i + 1) % line.length]
      return b > h !== d > h ? [a + ((c - a) * (h - b)) / (d - b)] : []
    })
  }
  tiles(
    f,
    (a, s, lift) => {
      const w = o
        .clone()
        .addScaledVector(u, a)
        .addScaledVector(v, s + low)
        .addScaledVector(n, lift)
      return [w.x, w.y, w.z]
    },
    (s) => Math.min(...cross(s)),
    (s) => Math.max(...cross(s)),
    high - low,
    { wide: 0.215, long: 0.33, colours: clay },
  )
}
// Dark boards beneath, seen under every overhang.
function underside(f: Form, points: XYZ[]) {
  f.use('oak', soffit)
  const down = points.map(([x, y, z]): XYZ => [x, y - 0.12, z])
  const c = down.reduce(
    (s, p) => [s[0] + p[0] / down.length, s[1] + p[1] / down.length, s[2] + p[2] / down.length],
    [0, 0, 0] as XYZ,
  )
  for (let i = 0; i < down.length; i++) {
    const [p, q] = [down[i], down[(i + 1) % down.length]]
    const turned = (p[0] - c[0]) * (q[2] - c[2]) - (p[2] - c[2]) * (q[0] - c[0])
    if (turned > 0) f.tri(c, p, q)
    else f.tri(c, q, p)
  }
}
const fascia = (f: Form, a: XYZ, b: XYZ, wide = 0.17) => {
  f.use('oak', 0x3a302b)
  const drop = (p: XYZ): XYZ => [p[0], p[1] - 0.065, p[2]]
  f.board([b[0] - a[0], b[1] - a[1], b[2] - a[2]], () => f.bar(drop(a), drop(b), 0.035, wide))
}
function verges(f: Form, eave: number) {
  fascia(f, at(-out.east, -out.north, eave), A)
  fascia(f, A, W)
  fascia(f, W, T, 0.13)
  fascia(f, at(-out.east, -out.north, eave), at(-out.east, south, eave), 0.12)
  // Heads of the purlins, pale short boards under the north overhang.
  for (const a of [0.35, 1.25, 2.2, 3.15, 4.1]) {
    f.use('oak', 0xa49a86)
    const y = roof.east(a) - 0.15
    f.board([0, 0, 1], () => f.box(corner.x - a, y - 0.06, corner.z - 0.32, 0.075, 0.06, 0.5, 0.005))
  }
  // Rafters under the east eaves.
  f.use('oak', soffit, 1.1)
  for (let b = -0.3; b < south - 0.2; b += 0.62) {
    const a = at(-out.east + 0.04, b, eave - 0.16),
      c = at(0.05, b, roof.east(0.05) - 0.16)
    f.board([1, 0.4, 0], () => f.bar(a, c, 0.07, 0.09))
  }
}
// Half-round zinc gutter, and the pipe that swings back to the wall by the pharmacy.
function gutter(f: Form, eave: number) {
  const a = -out.east - 0.07,
    y = eave - 0.02,
    r = 0.068
  f.use('metal', 0x5b5f64)
  const ring = (b: number, t: number, q: number): XYZ => at(a - q * Math.cos(t), b, y - q * Math.sin(t))
  const n = 9
  const [from, to] = [-out.north, south + 0.02]
  for (let i = 0; i < n; i++) {
    const [s, t] = [(i / n) * Math.PI, ((i + 1) / n) * Math.PI]
    f.quad(ring(to, s, r), ring(from, s, r), ring(from, t, r), ring(to, t, r))
    f.quad(
      ring(from, s, r - 0.004),
      ring(to, s, r - 0.004),
      ring(to, t, r - 0.004),
      ring(from, t, r - 0.004),
    )
    for (const b of [from, to]) {
      const [p, q, c] = [ring(b, s, r), ring(b, t, r), at(a, b, y)]
      if (b === from) f.tri(c, p, q)
      else f.tri(c, q, p)
    }
  }
  f.tube([at(a - r, from, y), at(a - r, to, y)], 0.009, 6)
  const b = south - 0.14
  const pipe: [number, number][] = [
    [a, y - 0.05],
    [a, y - 0.2],
    [a + 0.06, y - 0.32],
    [a + 0.2, y - 0.46],
    [a + 0.44, y - 0.66],
    [a + 0.62, y - 0.82],
    [-0.075, y - 0.98],
    [-0.07, y - 1.2],
    [-0.07, 3.3],
    [-0.07, 2.2],
    [-0.07, 0.12],
  ]
  f.tube(
    pipe.map(([p, q]) => at(p, b, q)),
    0.041,
    12,
  )
  for (const q of [4.05, 3.0, 1.6, 0.5]) f.tube([at(-0.07, b, q), at(-0.07, b, q + 0.05)], 0.048, 12)
  f.tube([at(-0.07, b, 0.16), at(-0.07, b, 0.02)], 0.052, 12)
}
// The wall towards the pharmacy: grey render with a step at its head, under a heavy grey verge.
function greyWall(f: Form) {
  f.at(corner.x, 0, corner.z + south, 0, () => {
    const line: [number, number][] = [
      [-0.03, -0.1],
      [-0.03, 4.86],
      [0.24, 4.86],
      [0.24, roof.east(-0.24) - 0.1],
      [-ridge, top - 0.1],
      [-ridge - 0.5, flat + 0.12],
      [-11.27, flat + 0.12],
      [-11.27, -0.1],
    ]
    f.use('stucco', grey)
    f.slab(line, -0.12, 0.13)
    // The verge, a thick band that rises above the tiles and curls up at its foot.
    const lip = (a: number, h: number): [number, number] => [-a, roof.east(a) + h]
    f.use('stucco', grey, 0.92)
    const band: [number, number][] = [
      lip(-0.7, -0.15),
      lip(-0.77, -0.11),
      lip(-0.82, -0.02),
      lip(-0.84, 0.1),
      lip(-0.83, 0.2),
      lip(-0.78, 0.215),
      lip(-0.7, 0.17),
      lip(-0.55, 0.13),
      lip(-0.3, 0.115),
      lip(ridge, 0.115),
      lip(ridge + 0.1, 0.06),
      lip(ridge + 0.1, -0.13),
    ]
    f.slab(band, -0.22, 0.32, [], true)
  })
  // The short end by the bazaar.
  const [p, q] = [along(oblique.long), [11.25, south] as P]
  f.use('stucco', grey)
  f.quad(at(...p, -0.1), at(...q, -0.1), at(...q, flat + 0.12), at(...p, flat + 0.12))
}
// The flat roof beyond the slope, and the wall that closes the slope above it.
function behind(f: Form) {
  const place = ([a, b]: P): P => [corner.x - a, corner.z + b]
  f.use('stone', 0x9d988c)
  deck(
    f,
    [
      along(tail.s - 0.4, -0.05),
      along(oblique.long, -0.05),
      [11.25, south - 0.05] as P,
      [ridge, south - 0.05] as P,
    ].map(place),
    flat - 0.1,
    flat,
  )
  onOblique(f, () => {
    // Lead over the top beam, and boards up to the slope beside the corner.
    f.use('zinc', 0x8b8f90)
    f.box((tail.s + oblique.long) / 2, heights.top[1], -0.1, oblique.long - tail.s, 0.05, 0.27, 0.008)
    f.use('oak', 0x3a302b)
    f.quad([0, 5.4, -0.03], [tail.s, 5.4, -0.03], [tail.s, 5.86, -0.03], [0, 6.24, -0.03])
  })
  onNorth(f, () => balk(f, house.west - 0.01, house.west + 0.12, 5.4, 6.1, 0.0, 0.2))
  // Pale plaster from the ridge down to the foot of the slope.
  f.use('stucco', 0xb7b2a5)
  const low = (p: XYZ): XYZ => [p[0], flat - 0.05, p[2]],
    under = (p: XYZ): XYZ => [p[0], p[1] - 0.03, p[2]]
  f.quad(low(T), low(B), under(B), under(T))
}
