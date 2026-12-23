import { Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { box, roof, wall } from './bourgeoisPlan.ts'

// Roofs of the bourgeois house: small flat tiles, grey brown with a little rose, laid 8 cm to the
// course as counted on the bay in A45441, and dark boards under every edge.
export const slates = [0x958a81, 0x9b8f85, 0x8e837b, 0xa1948a, 0x94867d, 0x8a817b, 0x988b82, 0x9d8e85]
export const timber = 0x2d2826
const board = 0x3b2f29
const { ridge, eave, raised, bay } = roof

// Flat tiles over any plane outline whose courses are unbroken. `wide` is one tile.
export function plainTiles(
  f: Form,
  points: readonly XYZ[],
  colours: readonly number[] = slates,
  { wide = 0.165, show = 0.08 } = {},
) {
  const [o, p, q] = points.map((v) => new Vector3(...v))
  const n = p.clone().sub(o).cross(q.clone().sub(o)).normalize()
  if (n.y < 0) n.negate()
  const u = new Vector3(0, 1, 0).cross(n).normalize(),
    v = n.clone().cross(u)
  const flat = points.map((c): P => {
    const d = new Vector3(...c).sub(o)
    return [d.dot(u), d.dot(v)]
  })
  const low = Math.min(...flat.map((c) => c[1])),
    high = Math.max(...flat.map((c) => c[1]))
  const reach = (s: number): P => {
    const h = Math.min(high - 1e-4, Math.max(low + 1e-4, s))
    const xs = flat.flatMap(([a, b], i) => {
      const [c, d] = flat[(i + 1) % flat.length]
      return b > h !== d > h ? [a + ((c - a) * (h - b)) / (d - b)] : []
    })
    return [Math.min(...xs), Math.max(...xs)]
  }
  const at = (a: number, s: number, lift: number): XYZ => {
    const w = o.clone().addScaledVector(u, a).addScaledVector(v, s).addScaledVector(n, lift)
    return [w.x, w.y, w.z]
  }
  const rows = Math.ceil((high - low) / show)
  for (let j = 0; j < rows; j++) {
    const s = low + j * show,
      e = Math.min(high, s + show + 0.012)
    const [l, r] = reach(s),
      [L, R] = reach(e)
    f.use('plaster', 0x2a2623)
    f.quad(at(l, s, -0.012), at(r, s, -0.012), at(R, e, -0.012), at(L, e, -0.012))
    const shift = (j % 2) * 0.5 * wide + 0.02 * (f.random() - 0.5)
    const cut = (x: number, up: boolean) =>
      up ? Math.min(R, Math.max(L, x)) : Math.min(r, Math.max(l, x))
    for (let i = Math.floor((Math.min(l, L) - shift) / wide); i * wide + shift < Math.max(r, R); i++) {
      const [x, X] = [i * wide + shift, (i + 1) * wide + shift - 0.0015]
      const [a, b, c, d] = [cut(x, false), cut(X, false), cut(X, true), cut(x, true)]
      if (b - a < 0.004 && c - d < 0.004) continue
      f.use('tile', colours[Math.floor(f.random() * colours.length)], f.vary(0.035))
      const slip = 0.004 * (f.random() - 0.5),
        [ha, hb] = [0.027 + 0.004 * f.random(), 0.027 + 0.004 * f.random()]
      f.quad(at(a, s + slip, ha), at(b, s + slip, hb), at(c, e, 0.006), at(d, e, 0.006))
      f.quad(
        at(a, s + slip, ha - 0.022),
        at(b, s + slip, hb - 0.022),
        at(b, s + slip, hb),
        at(a, s + slip, ha),
      )
    }
  }
}
// Half-round tiles bedded in mortar along a ridge.
export function crest(f: Form, a: XYZ, b: XYZ, r = 0.085, colours = slates) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const n = Math.max(1, Math.round(long / 0.38))
  const at = (t: number, y = 0): XYZ => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t + y,
    a[2] + (b[2] - a[2]) * t,
  ]
  for (let i = 0; i < n; i++) {
    f.use('tile', colours[Math.floor(f.random() * colours.length)], f.vary(0.08))
    const up = 0.003 * (f.random() - 0.5)
    f.tube([at(i / n, up), at(Math.min(1, (i + 1.08) / n), up - 0.004)], (t) => r - 0.005 * t, 14)
  }
  f.use('stucco', 0x9c9488, 0.9)
  f.tube([at(0, -0.035), at(1, -0.035)], r + 0.004, 10)
}
// The boards that show from below, 7 cm under the tiles, facing down.
export function lining(f: Form, points: readonly XYZ[], hex = board, drop = 0.075) {
  const down = points.map(([x, y, z]): XYZ => [x, y - drop, z])
  let area = 0
  down.forEach(([x, , z], i) => {
    const [c, , d] = down[(i + 1) % down.length]
    area += x * d - c * z
  })
  const line = area > 0 ? down : [...down].reverse()
  f.use('oak', hex)
  for (let i = 1; i < line.length - 1; i++) f.tri(line[0], line[i], line[i + 1])
}
export const plank = (f: Form, a: XYZ, b: XYZ, wide: number, thick: number, hex = timber, drop = 0) => {
  const at = ([x, y, z]: XYZ): XYZ => [x, y - drop, z]
  f.use('oak', hex, f.vary(0.05))
  f.board([b[0] - a[0], b[1] - a[1], b[2] - a[2]], () => f.bar(at(a), at(b), thick, wide))
}
const slope = (ridge.y - eave.y) / (ridge.z - eave.z)
export const main = (z: number) => ridge.y - slope * (ridge.z - z)
const lift = (ridge.y - raised.y) / (ridge.z - raised.z)
export const high = (z: number) => ridge.y - lift * (ridge.z - z)
const fall = (bay.y - bay.eave) / bay.half
export const side = (x: number) => bay.y - fall * Math.abs(x - box.axis)

export function roofs(f: Form) {
  const [E, W] = [wall.east, roof.end]
  const m = (x: number, z: number): XYZ => [x, main(z), z]
  const h = (x: number, z: number): XYZ => [x, high(z), z]
  const zAt = (y: number) => ridge.z - (ridge.y - y) / slope
  const joint = zAt(bay.eave)
  const [east, west] = [box.axis + bay.half, box.axis - bay.half]
  const top: XYZ = [box.axis, ridge.y, ridge.z]
  const right = box.axis - (bay.y - raised.y) / fall
  const slopes: XYZ[][] = [
    [m(E, eave.z), m(E, ridge.z), top, m(east, joint), m(box.east, joint), m(box.east, eave.z)],
    [h(right, raised.z), top, h(raised.end, ridge.z), h(raised.end, raised.z)],
    [m(raised.end, eave.z), m(raised.end, ridge.z), m(W, ridge.z), m(W, eave.z)],
  ]
  const verge = (x: number): XYZ => [x, side(x), bay.front]
  const zHigh = ridge.z - (ridge.y - bay.eave) / lift
  slopes.push([verge(box.axis), verge(east), m(east, joint), top])
  slopes.push([
    verge(box.axis),
    top,
    h(right, raised.z),
    [west, bay.eave, Math.max(zHigh, 9.2)],
    verge(west),
  ])
  for (const line of slopes) {
    plainTiles(f, line)
    lining(f, line)
  }
  // The far slope carries the same tiles down to a plain eave.
  const far: XYZ[] = [
    [E, ridge.y, ridge.z],
    [E, roof.back.y, roof.back.z],
    [W, roof.back.y, roof.back.z],
    [W, ridge.y, ridge.z],
  ]
  plainTiles(f, far, slates, { wide: 0.33, show: 0.1 })
  lining(f, far)
  crest(f, [E, ridge.y - 0.01, ridge.z], [W, ridge.y - 0.01, ridge.z])
  crest(f, [box.axis, bay.y - 0.01, bay.front], [box.axis, ridge.y - 0.01, ridge.z])
  // Lead in the valleys.
  f.use('zinc', 0x6f716f)
  f.tube([m(east, joint), top], 0.022, 6)
  f.tube([h(right, raised.z), top], 0.022, 6)
  barges(f, verge(east), verge(west))
  // Edge boards under the eaves of the bay and the main roof.
  plank(f, [east, bay.eave, bay.front], [east, bay.eave, joint], 0.09, 0.025, timber, 0.03)
  plank(f, [west, bay.eave, bay.front], [west, bay.eave, 9.3], 0.09, 0.025, timber, 0.03)
  cheek(f)
  gutter(f, [box.east + 0.02, eave.y, eave.z], [E - 0.3, eave.y, eave.z])
  gutter(f, [W, eave.y, eave.z], [raised.end + 0.05, eave.y, eave.z])
  gutter(f, [raised.end, raised.y, raised.z], [right - 0.1, raised.y, raised.z])
  pipes(f)
}
// Two deep dark barge boards with a thin capping, a cross tie and the purlin ends behind them.
function barges(f: Form, east: XYZ, west: XYZ) {
  const z = bay.front
  const top: XYZ = [box.axis, bay.y, z]
  for (const foot of [east, west]) {
    const s = foot === east ? 1 : -1
    const reach: XYZ = [foot[0] + s * 0.05, foot[1] - 0.095, z]
    plank(
      f,
      [top[0], top[1] - 0.02, z + 0.015],
      [reach[0], reach[1] + 0.02, z + 0.015],
      0.2,
      0.045,
      0x3f3c40,
      0.075,
    )
    plank(
      f,
      [top[0], top[1] + 0.02, z - 0.01],
      [reach[0], reach[1] + 0.06, z - 0.01],
      0.05,
      0.05,
      0x3a3634,
    )
    // Purlins between the wall and the board.
    for (const k of [0.36, 0.72]) {
      const x = box.axis + s * k * bay.half
      plank(f, [x, side(x) - 0.15, z + 0.04], [x, side(x) - 0.15, box.front + 0.05], 0.09, 0.07, board)
    }
    f.use('oak', timber)
    f.box(foot[0], foot[1] - 0.2, z + 0.02, 0.07, 0.09, 0.07, 0.006)
  }
}
// The upright wedge between the raised stretch and the lower roof beside it.
function cheek(f: Form) {
  const x = raised.end + 0.03
  f.use('oak', board)
  const [a, b] = [raised.z + 0.05, ridge.z]
  f.quad([x, high(a) - 0.02, a], [x, main(a) - 0.1, a], [x, main(b) - 0.1, b], [x, high(b) - 0.02, b])
  plank(f, [x - 0.03, high(a) - 0.05, a], [x - 0.03, high(b) - 0.05, b], 0.11, 0.03)
}
// Half-round gutter hung before an eave that runs along x, dark as in the plates.
export function gutter(f: Form, a: XYZ, b: XYZ, r = 0.062, hex = 0x3a3836) {
  const [l, m] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])]
  const [y, z] = [a[1] - 0.015, a[2] - 0.055]
  f.use('metal', hex)
  const n = 9
  const at = (x: number, k: number, q: number): XYZ => {
    const t = (k / n) * Math.PI
    return [x, y - q * Math.sin(t), z - q * Math.cos(t)]
  }
  for (let k = 0; k < n; k++) {
    f.quad(at(m, k, r), at(l, k, r), at(l, k + 1, r), at(m, k + 1, r))
    f.quad(at(l, k, r - 0.004), at(m, k, r - 0.004), at(m, k + 1, r - 0.004), at(l, k + 1, r - 0.004))
    f.tri([m, y, z], at(m, k + 1, r), at(m, k, r))
    f.tri([l, y, z], at(l, k, r), at(l, k + 1, r))
    f.tri([m - 0.004, y, z], at(m - 0.004, k, r), at(m - 0.004, k + 1, r))
    f.tri([l + 0.004, y, z], at(l + 0.004, k + 1, r), at(l + 0.004, k, r))
  }
  f.tube(
    [
      [l, y, z - r],
      [m, y, z - r],
    ],
    0.008,
    6,
  )
  // Iron straps every 60 cm.
  for (let x = l + 0.15; x < m; x += 0.6)
    f.tube(
      [0, 3, 6, 9].map((k) => at(x, k, r + 0.004)),
      0.006,
      5,
    )
}
export function downpipe(f: Form, line: readonly XYZ[], r = 0.04, hex = 0x8c8274) {
  f.use('metal', hex)
  f.tube([...line], r, 14)
}
function pipes(f: Form) {
  const [x, z] = [-13.93, wall.front - 0.07]
  downpipe(f, [
    [x - 0.42, eave.y - 0.06, eave.z - 0.05],
    [x - 0.42, eave.y - 0.16, eave.z - 0.05],
    [x - 0.3, eave.y - 0.3, eave.z + 0.12],
    [x - 0.05, eave.y - 0.52, z - 0.04],
    [x, eave.y - 0.7, z],
    [x, 3, z],
    [x, 0.03, z],
  ])
  f.use('metal', 0x8c8274)
  for (const y of [3.4, 2.98, 1.1, 0.5])
    f.tube(
      [
        [x, y, z],
        [x, y + 0.06, z],
      ],
      0.049,
      14,
    )
  // The short spout at the west end empties on the roof of the inn's link.
  downpipe(
    f,
    [
      [roof.end + 0.05, eave.y - 0.05, eave.z - 0.055],
      [roof.end + 0.05, eave.y - 0.2, eave.z - 0.055],
      [roof.end - 0.02, eave.y - 0.34, eave.z - 0.02],
      [roof.end - 0.1, eave.y - 0.42, eave.z + 0.03],
    ],
    0.03,
    0x3a3836,
  )
}
