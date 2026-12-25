import { block } from '../../kit/signs/block.ts'
import type { Form as Glyph } from '../../kit/signs/pen.ts'
import { Form, relief, type XYZ } from '../cours/form.ts'
import { weathered } from './masonry.ts'
import {
  base,
  centre,
  deep,
  doors,
  floor,
  fromLane,
  lane,
  lanePoint,
  posts,
  stair,
  topOf,
  westDoor,
} from './ussrPlan.ts'
import * as sign from './ussrSign.ts'

// Melnikov's pavilion of the Soviet Union: two glazed timber halls with a stair that runs up,
// across and down between them, under crossed boards. The west end is measured from the
// photographs. The plan is almost the same when turned half round, so the east end, which
// no photograph at hand shows, repeats it. No picture shows the rooms, so their doors are shut and
// only the racks that A45540S shows by the great window stand inside.
const white = 0xe4e0d4
const bar = 0xe9e6dc
const blue = 0x656f79
const pale = 0x7a858e
const red = 0x7f3c2a
const under = 0x62281f
const lining = 0x6e5a46
const tread = 0x5d554b
const worn = 0x9a9083
const felt = 0xa49a88
const dark = 0x3b352f
const iron = 0x34302c
const boarded = 0x4b2b24

// Heights of the front, all solved.
const sill = 4.37
const head = 9.08
const low = 0.36
const lintel = 3.95
const eave = 9.5
const pitch = 0.0945
const roofAt = (u: number) => eave - pitch * u
const endOf = 13.9

type V = readonly [number, number, number]
const plus = (...v: V[]): XYZ => [
  v.reduce((s, q) => s + q[0], 0),
  v.reduce((s, q) => s + q[1], 0),
  v.reduce((s, q) => s + q[2], 0),
]
// Any slanting board: a corner and the three edges that leave it.
function slant(f: Form, o: V, a: V, b: V, c: V) {
  const det =
    a[0] * (b[1] * c[2] - b[2] * c[1]) -
    a[1] * (b[0] * c[2] - b[2] * c[0]) +
    a[2] * (b[0] * c[1] - b[1] * c[0])
  if (det < 0) [a, b] = [b, a]
  const face = (p: V, q: V, r: V) => f.quad(p, plus(p, q), plus(p, q, r), plus(p, r))
  face(plus(o, c), a, b)
  face(o, b, a)
  face(o, a, c)
  face(plus(o, b), c, a)
  face(o, c, b)
  face(plus(o, a), b, c)
}

export function ussr() {
  const f = new Form(84)
  ground(f)
  for (const end of [0, 1] as const)
    f.at(end ? 2 * centre.x : 0, 0, end ? 2 * centre.z : 0, end ? 180 : 0, () => {
      front(f)
      side(f, end)
      roof(f, end)
      wayWall(f, end)
      lowerFlight(f)
      boards(f, end)
      block84(f)
      inside(f, end)
    })
  passage(f)
  tower(f)
  name(f)
  return f
}

// Low paved plinth, with the wider apron before the stairs.
function ground(f: Form) {
  const plate = (points: number[][], top: number, colour: number) => {
    f.use('stone', colour)
    for (let i = 1; i < points.length - 1; i++) {
      const at = (k: number): XYZ => [points[k][0], top, points[k][1]]
      f.tri(at(0), at(i), at(i + 1))
    }
    points.forEach(([x, z], i) => {
      const [X, Z] = points[(i + 1) % points.length]
      f.quad([x, 0, z], [X, 0, Z], [X, top, Z], [x, top, z])
    })
  }
  for (const end of [0, 1])
    f.at(end ? 2 * centre.x : 0, 0, end ? 2 * centre.z : 0, end ? 180 : 0, () => {
      plate(
        [
          [-0.62, 8.7],
          [-0.62, 12.7],
          [5, 12.9],
          [7.6, 11.6],
          [7.6, 9.6],
          [2, 8.1],
        ],
        0.2,
        0x9b9488,
      )
      plate(
        [
          [-0.12, -0.12],
          [-0.12, 8.95],
          [14, 4.2],
          [12.9, -0.12],
        ],
        0.22,
        0x8f897d,
      )
      // Two steps to the west door.
      f.use('stone', 0xa39c8f)
      f.box(-0.42, 0, 1.0, 0.62, 0.12, 2.1, 0.01)
      f.box(-0.24, 0.12, 0.98, 0.3, 0.14, 1.78, 0.01)
    })
}

type Pane = { l: number; r: number; b: number; t: number; xs: number[]; ys: number[]; face?: number }
// Thin white bars with the glass between them, seen from outside.
function glazing(f: Form, { l, r, b, t, xs, ys }: Pane) {
  f.use('plaster', bar)
  for (const x of [l, r]) f.box(x, b, -0.05, 0.05, t - b, 0.09, 0.006)
  for (const x of xs) f.box(x, b, -0.05, 0.036, t - b, 0.07, 0.006)
  for (const y of [b, t - 0.05]) f.box((l + r) / 2, y, -0.05, r - l, 0.05, 0.09, 0.006)
  for (const y of ys) f.box((l + r) / 2, y - 0.015, -0.052, r - l, 0.03, 0.06, 0.005)
  f.use('plaster', white)
  f.box((l + r) / 2, b - 0.035, 0.02, r - l + 0.06, 0.04, 0.12, 0.006)
  f.use('pane', 0x9fb0aa)
  f.quad([l, b, -0.06], [r, b, -0.06], [r, t, -0.06], [l, t, -0.06])
}
const spread = (a: number, b: number, n: number) =>
  Array.from({ length: n - 1 }, (_, i) => a + ((b - a) * (i + 1)) / n)

// Cloth hung behind the upper panes, in soft folds, with an uneven hem (A45541S).
function curtain(f: Form, l: number, r: number, b: number, t: number) {
  const n = Math.round((r - l) / 0.045),
    m = 5
  const fold = (x: number) =>
    0.0022 * Math.sin(x * 17 + 2.4 * Math.sin(x * 3.1)) + 0.0008 * Math.sin(x * 43)
  const at = (i: number, j: number): XYZ => {
    const x = l + ((r - l) * i) / n,
      // A cut edge, almost straight in each width of cloth, that climbs a little and frays.
      hem =
        b +
        0.05 * (x - l) -
        0.03 * Math.floor((x - l) / 0.72) +
        0.008 * Math.sin(x * 31) +
        0.012 * Math.sin(x * 13 + 1)
    return [x, hem + ((t - hem) * j) / m, -0.13 + fold(x) * (1.3 - (0.7 * j) / m)]
  }
  for (let i = 0; i < n; i++) {
    // Long soiled creases run down the cloth and show more than its folds.
    const x = l + ((r - l) * i) / n
    const crease =
      0.05 * Math.sin(x * 23 + 3 * Math.sin(x * 5)) + 0.04 * Math.sin(x * 61 + 2 * Math.sin(x * 11))
    const shade = 0.9 + crease + 14 * (fold(x + (r - l) / n) - fold(x))
    f.use('plaster', 0xcfcbbf, Math.max(0.74, Math.min(1, shade)))
    for (let j = 0; j < m; j++) {
      f.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1))
      f.quad(at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1))
    }
  }
}
// A solid part of the wall: painted boards with rain marks outside, plain inside.
function panel(f: Form, l: number, r: number, b: number, t: number, colour: number, z = 0) {
  f.use('plaster', colour)
  weathered(
    f,
    [l, b, r, t],
    z,
    colour,
    [],
    (x, y) => {
      const run = Math.max(0, Math.sin(x * 7.3 + Math.sin(x * 2.1) * 3)) ** 6
      const foot = Math.max(0, 1 - (y - b) / 0.9)
      return (
        1 - 0.05 * run * Math.min(1, (t - y) / 2) - 0.13 * foot ** 2 + 0.03 * Math.sin(x * 1.7 + y * 0.9)
      )
    },
    0.3,
  )
  f.use('wood', lining)
  f.quad([r, b, z - 0.12], [l, b, z - 0.12], [l, t, z - 0.12], [r, t, z - 0.12])
  for (const x of [l, r]) {
    const [p, q] = x === l ? [z - 0.12, z] : [z, z - 0.12]
    f.use('plaster', white)
    f.quad([x, b, p], [x, b, q], [x, t, q], [x, t, p])
  }
}
const plank = (f: Form, l: number, r: number, b: number, t: number, z = 0.012, d = 0.13) => {
  f.use('plaster', white)
  f.box((l + r) / 2, b, z - d / 2, r - l, t - b, d, 0.008)
}

// The west front: a double door under its lights, the blue-grey panel, the great window.
function front(f: Form) {
  f.at(0, 0, 0, 90, () => {
    const [d0, d1] = westDoor
    const [e, top] = [5.08, eave - 0.02]
    const last = deep - 0.26
    plank(f, 0, d0, 0.22, top)
    plank(f, last, deep, 0.22, top)
    f.use('plaster', red, 0.8)
    f.box(deep + 0.012, 0.22, -0.08, 0.03, top - 0.22, 0.17)
    for (const [l, r] of [
      [d0, d1],
      [e, last],
    ]) {
      plank(f, l, r, head + 0.02, top)
      plank(f, l, r, lintel, sill - 0.04)
      plank(f, l, r, 0.22, low - 0.03)
    }
    panel(f, d1, e, 0.22, top, blue, 0.03)
    // The wall follows the slight rise of the roof edge towards the sharp corner.
    const rises = (x: number) => eave + 0.0125 * x + 0.035
    for (const [l, r, colour, z] of [
      [0, d1, white, 0.012],
      [d1, e, blue, 0.03],
      [e, deep, white, 0.012],
    ]) {
      f.use('plaster', colour)
      f.slab(
        [
          [l, top - 0.01],
          [r, top - 0.01],
          [r, rises(r)],
          [l, rises(l)],
        ],
        z - 0.13,
        0.13,
      )
    }
    const rows = spread(sill, head, 6)
    glazing(f, { l: d0, r: d1, b: sill, t: head, xs: [(d0 + d1) / 2], ys: rows })
    glazing(f, { l: e, r: last, b: sill, t: head, xs: spread(e, last, 5), ys: rows })
    glazing(f, {
      l: e,
      r: last,
      b: low,
      t: lintel,
      xs: spread(e, last, 5),
      ys: [1.155, 1.95, 2.745, 3.54],
    })
    curtain(f, d0 + 0.05, d1 - 0.05, 5.42, head + 0.05)
    curtain(f, e + 0.05, last - 0.05, 5.42, head + 0.05)
    // Green cloth pinned across the lowest row.
    for (const [i, x] of [e, ...spread(e, last, 5)].entries()) {
      f.use('plaster', 0x93b0a0, [0.94, 1, 1.03, 0.8, 0.98][i])
      const [w, h] = [(last - e) / 5, [0.82, 0.8, 0.81, 0.77, 0.8][i]]
      // The fourth has slipped and leans, with a dark gap over it (A45540S).
      if (i === 3)
        f.slab(
          [
            [x, sill],
            [x + w, sill],
            [x + w, sill + h - 0.02],
            [x + 0.02, sill + h - 0.1],
          ],
          -0.106,
          0.012,
        )
      else f.box(x + w / 2, sill, -0.1, w, h, 0.012)
    }
    // Lights over the door, then its two leaves, shut.
    f.use('plaster', bar)
    f.box((d0 + d1) / 2, 2.77, -0.05, d1 - d0, 0.09, 0.1, 0.006)
    glazing(f, { l: d0, r: d1, b: 2.88, t: lintel, xs: [(d0 + d1) / 2], ys: [3.55] })
    for (const s of [-1, 1])
      f.at(s < 0 ? d0 + 0.02 : d1 - 0.02, 0, -0.1, 0, () => leaf(f, s < 0 ? 0 : -0.7, 0.36, 2.76))
  })
}
// One glazed leaf of three panes.
function leaf(f: Form, l: number, b: number, t: number, w = 0.7) {
  f.use('plaster', bar)
  for (const x of [l + 0.05, l + w - 0.05]) f.box(x, b, 0, 0.1, t - b, 0.045, 0.006)
  for (const y of [b, t - 0.1]) f.box(l + w / 2, y, 0, w, 0.1, 0.045, 0.006)
  for (const y of spread(b, t, 3)) f.box(l + w / 2, y, 0, w - 0.2, 0.03, 0.035, 0.005)
  f.use('pane', 0x9fb0aa)
  f.quad([l, b, 0.004], [l + w, b, 0.004], [l + w, t, 0.004], [l, t, 0.004])
  f.quad([l + w, b, -0.004], [l, b, -0.004], [l, t, -0.004], [l + w, t, -0.004])
  f.use('metal', 0x8a7a55)
  f.box(l + (l < 0 ? 0.05 : w - 0.05), 1.25, 0.05, 0.02, 0.13, 0.05, 0.004)
}

// The long outer wall. Its bays follow the posts on the plan. No photograph shows more than
// a sliver of it, so the windows repeat those of the front.
function side(f: Form, end: 0 | 1) {
  const bays: [number, number, boolean][] = end
    ? [
        [0, 2.5, true],
        [2.5, 3.83, false],
        [3.83, 6.57, true],
        [6.57, 10.36, true],
        [10.36, 13.4, true],
        [13.4, 17, true],
        [17, 21.79, false],
      ]
    : [
        [0, 1.56, true],
        [1.56, 2.59, false],
        [2.59, 6, true],
        [6, 9.49, true],
        [9.49, 12.74, true],
      ]
  f.at(0, 0, 0, 180, () => {
    for (const [p, q, glass] of bays) {
      const [l, r] = [-q, -p],
        top = roofAt(q) - 0.02
      if (glass) {
        const t = Math.min(head, top - 0.24)
        plank(f, l - 0.09, l + 0.09, 0.22, top)
        plank(f, r - 0.09, r + 0.09, 0.22, top + 0.02)
        plank(f, l, r, t + 0.02, top)
        plank(f, l, r, lintel, sill - 0.04)
        plank(f, l, r, 0.22, low - 0.03)
        const cols = Math.max(2, Math.round((r - l) / 0.72))
        const [a, b] = [l + 0.09, r - 0.09]
        const rows = Math.round((t - sill) / 0.79)
        glazing(f, { l: a, r: b, b: sill, t, xs: spread(a, b, cols), ys: spread(sill, t, rows) })
        glazing(f, {
          l: a,
          r: b,
          b: low,
          t: lintel,
          xs: spread(a, b, cols),
          ys: [1.155, 1.95, 2.745, 3.54],
        })
        curtain(f, a, b, sill + 1.05, t + 0.05)
        // The lower room is dark in every photograph, so its other windows were covered. Inferred.
        f.use('plaster', 0x6a5a48, 0.8)
        f.box((a + b) / 2, low, -0.16, b - a, lintel - low, 0.015)
      } else panel(f, l, r, 0.22, top, end && p > 10 ? 0x4a3a33 : blue, 0.03)
      // The wedge under the falling roof.
      f.use('plaster', white)
      const a: XYZ = [l, top, 0.0],
        b: XYZ = [r, top, 0.0],
        c: XYZ = [r, roofAt(p), 0.0]
      f.tri(a, b, c)
    }
  })
  // The short return beside the tower.
  if (!end)
    f.at(13.9, 0, 4.09, 253.6, () => panel(f, 0, Math.hypot(1.16, 4.09), 0.22, roofAt(13.4), blue))
}

// Roof of one hall, with its rolls running down the fall, and the low edge boards.
function roof(f: Form, end: 0 | 1) {
  const line = (u: number) => deep - Math.tan((-lane.bearing * Math.PI) / 180) * u
  const outline: [number, number][] = end
    ? [
        [0, 0],
        [21.79, -0.15],
        [lane.length, 0],
        [0, deep],
      ]
    : [
        [0, 0],
        [12.74, 0],
        [endOf, line(endOf)],
        [0, deep],
      ]
  if (end) {
    // The south hall ends at the slanting block beside the stair.
    const g = fromLane(lane.length - lane.west, 0)
    outline[2] = [g.u, g.v]
  }
  const lift = (u: number, v: number) => roofAt(u) + 0.0125 * v * (1 - u / 24)
  const top = (p: [number, number], d = 0): XYZ => [p[0], lift(...p) + d, p[1]]
  f.use('roughcast', felt)
  const [a, b, c, d] = outline
  f.quad(top(d, 0.05), top(c, 0.05), top(b, 0.05), top(a, 0.05))
  // Ceiling of pale boards.
  f.use('wood', 0xa8987e, 0.8)
  f.quad(top(a, -0.2), top(b, -0.2), top(c, -0.2), top(d, -0.2))
  // Rolls, one a metre.
  for (let v = 0.7; v < deep - 0.3; v += 0.95) {
    const u = Math.min(end ? 22 : 13.4, (deep - v) / Math.tan((-lane.bearing * Math.PI) / 180) - 0.15)
    if (u < 0.6) break
    f.use('roughcast', felt, 0.9)
    f.bar([0.35, lift(0.35, v) + 0.055, v], [u, lift(u, v) + 0.055, v], 0.05, 0.03)
  }
  // Edge: a thin dark drip over white boards.
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % 4]
    const [dx, dz] = [q[0] - p[0], q[1] - p[1]],
      l = Math.hypot(dx, dz)
    // Outward side: the corners run clockwise from above.
    const o: V = [(dz / l) * 0.09, 0, (-dx / l) * 0.09]
    if (i === 2) return
    f.use('zinc', 0x6d6a63)
    slant(
      f,
      plus(top(p, 0.03), [0, 0, 0]),
      [q[0] - p[0], top(q)[1] - top(p)[1], q[1] - p[1]],
      o,
      [0, 0.03, 0],
    )
  })
  // The small raised box on the sharp corner.
  f.use('plaster', white)
  f.box(0.02, lift(0, deep) + 0.02, deep - 0.06, 0.26, 0.24, 0.22, 0.012)
}

// The wall of a hall along the way through, red on the side of the stair, with the double
// rail on which the boards rest.
const seat = (own: number) => 7.59 + 0.08 * own
function wayWall(f: Form, end: 0 | 1) {
  f.at(0, 0, deep, lane.bearing, () => {
    const last = end ? lane.length - lane.west : endOf / Math.cos((lane.bearing * Math.PI) / 180)
    // Counted from the low corner at the far end.
    const reach = lane.length - lane.west
    const rail = (s: number) => seat(reach - s)
    const [d0, d1] = [lane.length - doors[1], lane.length - doors[0]]
    const top = (s: number) => rail(s) - 0.62
    const doorTop = floor + 2.35
    const wall = (l: number, r: number, b: (s: number) => number) => {
      const n = Math.max(1, Math.round((r - l) / 1.2))
      for (let i = 0; i < n; i++) {
        const [p, q] = [l + ((r - l) * i) / n, l + ((r - l) * (i + 1)) / n]
        // Upright boards under the paint, each a shade apart.
        const m = Math.max(1, Math.round((q - p) / 0.2))
        for (let k = 0; k < m; k++) {
          const [x, X] = [p + ((q - p) * k) / m, p + ((q - p) * (k + 1)) / m]
          f.use('wood', red, f.vary(0.07))
          f.standing(() => f.quad([x, b(x), 0], [X, b(X), 0], [X, top(X), 0], [x, top(x), 0]))
        }
        f.use('wood', lining)
        f.standing(() =>
          f.quad([q, b(q), -0.14], [p, b(p), -0.14], [p, top(p), -0.14], [q, top(q), -0.14]),
        )
      }
    }
    if (d1 < last) {
      wall(0, d0, () => 0.2)
      wall(d1, last, () => 0.2)
      wall(d0, d1, () => doorTop)
      f.use('wood', red, 0.7)
      f.quad([d0, 0.2, 0], [d1, 0.2, 0], [d1, floor, 0], [d0, floor, 0])
      f.use('plaster', white)
      for (const x of [d0, d1]) f.box(x, floor, -0.06, 0.1, doorTop - floor, 0.2, 0.008)
      f.box((d0 + d1) / 2, doorTop, -0.06, d1 - d0 + 0.1, 0.1, 0.2, 0.008)
      // White leaf, shut.
      f.at(d0 + 0.06, 0, -0.08, 0, () => leaf(f, 0, floor + 0.02, doorTop, d1 - d0 - 0.12))
      // The pale upright farther along the wall.
      f.use('plaster', white)
      f.box(d1 + 2.1, floor, 0.02, 0.62, 2.1, 0.05, 0.008)
    } else wall(0, last, () => 0.2)
    if (!end) {
      // Beyond the hall the rail goes on alone over posts and a low red wall.
      f.use('wood', red)
      const n = 34
      for (let i = 0; i < n; i++) {
        const [x, X] = [last + ((reach - last) * i) / n, last + ((reach - last) * (i + 1)) / n]
        f.use('wood', red, f.vary(0.07))
        f.box(
          (x + X) / 2,
          0.2,
          -0.05,
          X - x,
          Math.max(1.4, floor + 1 - 0.42 * Math.max(0, x - 17.4)) - 0.2,
          0.08,
        )
      }
      for (const s of [last + 0.1, 17.9, 21, reach - 0.12]) {
        f.use('plaster', white)
        f.box(s, 0.2, -0.06, 0.16, rail(s) - 0.6, 0.16, 0.01)
      }
    }
    // Lower white board, dark gap, upper white board.
    const strip = (y: number, h: number, z: number, d: number, colour: number, k = 1) => {
      f.use(colour === dark ? 'wood' : 'plaster', colour, k)
      slant(f, [0, rail(0) + y, z], [reach, rail(reach) - rail(0), 0], [0, 0, d], [0, h, 0])
    }
    strip(-0.64, 0.14, -0.15, 0.2, white)
    strip(-0.5, 0.1, -0.11, 0.1, dark)
    strip(-0.4, 0.13, -0.15, 0.2, white)
    for (let s = 0.6; s < reach; s += 1.55) {
      f.use('plaster', white)
      f.box(s, rail(s) - 0.51, 0.02, 0.07, 0.12, 0.05)
    }
  })
}

// The end block beside the foot of the stair, turned towards the road.
function block84(f: Form) {
  // Drawn at the far end of the frame, so that each half brings the block of the other.
  const p = fromLane(lane.length - lane.west, 0),
    q = { u: 2 * centre.x - 8.17, v: 2 * centre.z - 10.93 }
  const l = Math.hypot(q.u - p.u, q.v - p.v)
  const top = seat(0) - 0.35
  f.at(p.u, 0, p.v, (Math.atan2(q.v - p.v, q.u - p.u) * 180) / Math.PI, () => {
    panel(f, 0, l, 0.2, top, pale)
    f.use('zinc', 0x77736b)
    f.box(l / 2, top, -0.03, l + 0.08, 0.03, 0.16)
    f.use('plaster', white)
    f.box(0.12, top, -0.08, 0.3, 0.13, 0.22, 0.01)
  })
}

// Steps from the road up to the end wall, askew to the way. Both ends are alike.
function step(f: Form, p: number, y: number, going: number, from = 0, to = lane.wide) {
  const s = (t: number, d = 0) => lanePoint(p + d, t)
  const [a, b] = [from + 0.002, to - 0.002]
  f.use('wood', tread, f.vary(0.08))
  f.quad([s(a), y, a], [s(b), y, b], [s(b, going + 0.01), y, b], [s(a, going + 0.01), y, a])
  // The edge is worn pale.
  f.use('wood', worn, f.vary(0.08))
  slant(f, [s(a, -0.03), y - 0.035, a], [s(b) - s(a), 0, b - a], [0.06, 0, 0], [0, 0.037, 0])
  f.use('wood', dark, f.vary(0.1))
  f.quad([s(a), y - stair.rise, a], [s(b), y - stair.rise, b], [s(b), y - 0.03, b], [s(a), y - 0.03, a])
}
function lowerFlight(f: Form) {
  f.at(0, 0, deep, lane.bearing, () => {
    const { going, rise, level, down, landing, up } = stair
    const wide = lane.wide
    for (let i = -down; i < 0; i++) step(f, i * going, level + i * rise, going)
    step(f, 0, level, landing + going)
    for (let i = 1; i <= up; i++) step(f, landing + i * going, level + i * rise, going)
    // Boards that close the side of the lower steps, with a pale string along the top.
    f.use('wood', dark)
    for (let i = -down; i < 0; i++) {
      const x = lanePoint(i * going, wide),
        y = level + i * rise
      f.quad([x, base - 0.1, wide], [x + going, base - 0.1, wide], [x + going, y, wide], [x, y, wide])
    }
    const foot = lanePoint(-down * going, wide),
      top = lane.west
    f.use('plaster', white)
    slant(
      f,
      [foot, base + 0.02, wide - 0.01],
      [top - foot, level - base - 0.2, 0],
      [0, 0, 0.04],
      [0, 0.2, 0],
    )
    // Three posts with slanting boards, and the dark handrail (RP-F-2012-96-158).
    const step0 = (s: number) => level + ((s - top) / going) * rise
    const at = [5.55, 4.1, 2.62]
    for (const s of at) {
      f.use('plaster', white)
      f.box(s, step0(s) - 0.05, wide - 0.06, 0.1, 0.98, 0.07, 0.008)
      f.bar(
        [s - 0.06, step0(s) + 0.84, wide - 0.06],
        [s - 1.02, step0(s - 1.02) + 0.05, wide - 0.06],
        0.03,
        0.11,
      )
    }
    f.use('wood', iron)
    const run: XYZ[] = [
      [top, step0(top) + 0.86, wide - 0.06],
      [5.6, step0(5.6) + 0.95, wide - 0.06],
      [2.35, step0(2.35) + 0.93, wide - 0.06],
      [2.24, step0(2.35) + 0.9, wide - 0.06],
      [2.1, step0(2.35) + 0.9, wide - 0.05],
    ]
    f.tube(run, 0.028, 8)
    // The rail on the wall goes on up the second flight.
    const high = (s: number) => level + Math.max(0, (s - top - landing) / going) * rise + 0.92
    f.tube(
      [
        [top + 0.5, high(top + 0.5), wide - 0.09],
        [top + landing, high(top + landing), wide - 0.09],
        [top + topOf, high(top + topOf), wide - 0.09],
        [top + topOf + 0.3, high(top + topOf), wide - 0.09],
      ],
      0.024,
      8,
    )
    for (const s of [top + 0.7, top + 2.6, top + 4.4, top + 5.9])
      f.bar([s, high(s) - 0.03, wide - 0.09], [s, high(s) - 0.08, wide], 0.018)
    // Pale pole against the other wall.
    f.use('plaster', white)
    f.tube(
      [
        [0.9, 0.4, 0.07],
        [0.9, 7.2, 0.07],
      ],
      0.028,
      8,
    )
  })
  // The low white boards that shut the steps off from the road.
  f.at(-0.3, 0, 0, 90, () => {
    const [l, r] = [deep - 0.02, 11.5]
    for (let i = 0; i < 4; i++) {
      f.use('plaster', white, f.vary(0.03))
      f.box((l + r) / 2, base + i * 0.145, -0.06, r - l, 0.142, 0.12, 0.006)
    }
    f.use('plaster', white)
    f.box((l + r) / 2, 0.2, -0.1, r - l + 0.3, 0.04, 0.4, 0.006)
  })
}

// Floor of the way through, at the height of the upper rooms.
function passage(f: Form) {
  f.at(0, 0, deep, lane.bearing, () => {
    const far = (t: number) => lane.length - lanePoint(topOf, lane.wide - t)
    const near = (t: number) => lanePoint(topOf, t)
    const n = 21
    for (let i = 0; i < n; i++) {
      const [t, T] = [(lane.wide * i) / n, (lane.wide * (i + 1)) / n]
      f.use('wood', tread, f.vary(0.12) * 1.15)
      f.quad([near(T), floor, T], [far(T), floor, T], [far(t), floor, t], [near(t), floor, t])
    }
    f.use('wood', dark)
    f.quad(
      [near(0), floor - 0.04, 0],
      [far(0), floor - 0.04, 0],
      [far(lane.wide), floor - 0.04, lane.wide],
      [near(lane.wide), floor - 0.04, lane.wide],
    )
  })
}

// Five boards rise from each rail and pass over the other. White edges stand below the red
// underside on all sides. The outer faces are covered with the same felt as the roof.
export const canopy = {
  rise: 29.64,
  turn: 133.61,
  long: 5.82,
  wide: 2.48,
  pace: 4.28,
  first: [0.81, 1.82],
  drop: 0.33,
}
function boards(f: Form, end: 0 | 1) {
  const { rise, turn, long, wide, pace, first, drop } = canopy
  const r = (rise * Math.PI) / 180,
    k = (turn * Math.PI) / 180
  // From the rail of this half. `own` runs back from its low corner.
  f.at(0, 0, deep, lane.bearing, () => {
    const reach = lane.length - lane.west
    const up: V = [
      -long * Math.cos(r) * Math.cos(k),
      long * Math.sin(r),
      long * Math.cos(r) * Math.sin(k),
    ]
    for (let i = 0; i < 5; i++) {
      // The north hall counts its boards from the west end, so they start at the other side.
      const own = end ? first[1] + pace * i : 21.5 - first[0] - pace * i
      const a = end ? own : own - wide
      const at = (q: number, y = 0): XYZ => [reach - q, seat(q) + y, 0]
      const across: V = [-wide, 0.08 * wide, 0]
      const o = at(a)
      const skin = 0.05
      const inset: V = [-0.03, 0.08 * 0.03, 0]
      const core: V = [-wide + 0.06, 0.08 * (wide - 0.06), 0]
      f.use('roughcast', felt)
      slant(f, plus(o, inset, [0, -skin, 0]), up, core, [0, skin, 0])
      f.use('plaster', under)
      const sink = 0.21
      slant(f, plus(o, inset, [0, -sink, 0]), up, core, [0, sink - skin, 0])
      f.use('plaster', white)
      const t = 0.045
      for (const [from, dir] of [
        [0, 1],
        [1, -1],
      ] as const) {
        const side: V = [-wide * from, 0.08 * wide * from, 0]
        const inn: V = [-t * dir, 0.08 * t * dir, 0]
        slant(f, plus(o, side, [0, -drop, 0]), up, inn, [0, drop + 0.012, 0])
      }
      // Head and foot.
      const l = Math.hypot(...up)
      const n: V = [(up[0] / l) * 0.03, (up[1] / l) * 0.03, (up[2] / l) * 0.03]
      f.use('plaster', under)
      slant(f, plus(o, up, inset, [0, -sink - 0.02, 0]), n, core, [0, sink + 0.03, 0])
      f.use('plaster', white)
      slant(f, plus(o, [0, -drop, 0]), n, across, [0, drop, 0])
    }
  })
}

// The three-sided timber mast on the north side, with a boarded triangle at every stage.
function tower(f: Form) {
  const top = 24.3,
    stages = [0.2, 3.85, 7.55, 11.4, 15.4, 19.3, top]
  const at = (i: number, y: number): XYZ => [posts[i % 3][0], y, posts[i % 3][1]]
  f.use('plaster', white)
  for (let i = 0; i < 3; i++) {
    const [x, z] = posts[i]
    f.box(x, 0, z, 0.19, top + 0.06, 0.19, 0.012)
    for (let k = 1; k < stages.length; k++) {
      f.bar(at(i, stages[k]), at(i + 1, stages[k]), 0.1, 0.14)
      // Braces on two of the three sides, always leaning the same way.
      if (i < 2) f.bar(at(i, stages[k] - 0.1), at(i + 1, stages[k - 1] + 0.1), 0.09, 0.11)
    }
  }
  // At every stage a boarded floor, and below it a dark triangle on the face to the avenue.
  for (const y of stages.slice(1, -1)) {
    const [a, b, c] = [0, 1, 2].map((i) => at(i, y + 0.075))
    f.use('wood', 0x9b8d78)
    f.tri(a, b, c)
    f.use('wood', boarded)
    const [d, e, g] = [0, 1, 2].map((i) => at(i, y + 0.03))
    f.tri(d, g, e)
    if (y < 8) continue
    const foot = at(1, y - 2.35)
    f.tri(d, foot, e)
    f.tri(d, e, foot)
    f.use('plaster', white, 0.85)
    f.bar(d, foot, 0.1, 0.07)
    // The counter brace above the floor.
    f.bar(at(0, y + 0.75), at(1, y + 2.15), 0.06, 0.13)
  }
  // Flagstaff on the north post.
  const [x, z] = posts[0]
  f.use('plaster', white)
  f.tube(
    [
      [x, top - 1.2, z + 0.14],
      [x, 26.4, z + 0.14],
      [x, 28.4, z + 0.14],
    ],
    (t) => 0.05 - 0.02 * t,
    8,
  )
  f.use('metal', 0xa08a50)
  f.lathe(
    x,
    z + 0.14,
    [
      [28.4, 0],
      [28.43, 0.05],
      [28.48, 0.06],
      [28.53, 0.045],
      [28.56, 0],
    ],
    10,
  )
  // A second ladder leans across the open top.
  const lean = (k: number, side: number): XYZ => {
    const [p, q] = [at(0, 23.6 - 6.4 * k), at(1, 23.6 - 6.4 * k)]
    const m = 0.1 + 0.62 * k + side
    return [p[0] + (q[0] - p[0]) * m + 0.12, p[1], p[2] + (q[2] - p[2]) * m]
  }
  f.use('wood', 0x5d5247)
  for (const side of [0, 0.17]) f.bar(lean(0, side), lean(1, side), 0.04, 0.06)
  for (let k = 0.03; k < 1; k += 0.05) f.bar(lean(k, 0), lean(k, 0.17), 0.028)
  // An iron ladder inside, close to the second post, up to the middle of the open top.
  const along = (k: number, y: number): XYZ => {
    const [p, q] = [at(1, y), at(0, y)]
    return [p[0] + (q[0] - p[0]) * k + 0.16, y, p[2] + (q[2] - p[2]) * k]
  }
  f.use('metal', iron)
  for (const k of [0.14, 0.33]) f.tube([along(k, 0.3), along(k, 22.2)], 0.016, 6)
  for (let y = 0.6; y < 22.1; y += 0.31) f.bar(along(0.14, y), along(0.33, y), 0.014)
}

// Capitals of UNION, thick and thin, in the unit square.
const poly = (...p: [number, number][]): Glyph => [p]
const bend = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, n = 18) =>
  Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const k = ((a + ((b - a) * i) / n) * Math.PI) / 180
    return [cx + rx * Math.cos(k), cy + ry * Math.sin(k)]
  })
const thick: Record<string, Glyph[]> = {
  U: [
    [
      [
        [0, 0.98],
        [0.02, 0.3],
        ...bend(0.45, 0.28, 0.43, 0.28, 180, 360, 22),
        [0.96, 1],
        [0.92, 1],
        [0.8, 0.32],
        ...bend(0.52, 0.3, 0.28, 0.2, 0, -180, 22),
        [0.22, 0.98],
      ],
    ],
    poly([-0.08, 0.96], [0.3, 0.96], [0.3, 1], [-0.08, 1]),
  ],
  N: [
    poly([0.02, 0], [0.1, 0], [0.1, 1], [0.02, 1]),
    poly([0.9, 0], [0.98, 0], [0.98, 1], [0.9, 1]),
    poly([0.0, 1], [0.24, 1], [0.98, 0], [0.74, 0]),
    poly([-0.08, 0], [0.2, 0], [0.2, 0.03], [-0.08, 0.03]),
    poly([0.8, 0.97], [1.08, 0.97], [1.08, 1], [0.8, 1]),
  ],
  I: [
    poly([0.05, 0], [0.95, 0], [0.95, 1], [0.05, 1]),
    poly([-0.2, 0], [1.2, 0], [1.2, 0.03], [-0.2, 0.03]),
    poly([-0.2, 0.97], [1.2, 0.97], [1.2, 1], [-0.2, 1]),
  ],
  // Two crescents that face each other.
  O: [
    [
      bend(0.5, 0.5, 0.5, 0.5, 0, 354, 48),
      bend(0.5, 0.5, 0.31, 0.5, 354, 0, 48).map(([x, y]): [number, number] => {
        const c = Math.cos(0.65),
          s = Math.sin(0.65)
        return [
          0.5 + ((x - 0.5) * c - (y - 0.5) * s) * 0.97,
          0.5 + ((x - 0.5) * s + (y - 0.5) * c) * 0.97,
        ]
      }),
    ],
  ],
}
const placed = (shape: Glyph[], q: number[]): Glyph[] =>
  shape.map((g) =>
    g.map((ring) =>
      ring.map(([x, y]): [number, number] => {
        const mix = (k: 0 | 1) =>
          (q[k] * (1 - x) + q[2 + k] * x) * (1 - y) + (q[6 + k] * (1 - x) + q[4 + k] * x) * y
        return [mix(0), mix(1)]
      }),
    ),
  )
// The blade was read at some forty points. A curve through them takes the corners out, except
// at the tip and the heel, where the line turns sharply.
function rounded(line: number[][]) {
  const n = line.length
  const sharp = line.map((p, i) => {
    const [a, b] = [line[(i + n - 1) % n], line[(i + 1) % n]]
    const [u, v] = [Math.atan2(p[1] - a[1], p[0] - a[0]), Math.atan2(b[1] - p[1], b[0] - p[0])]
    return Math.cos(u - v) < 0.6
  })
  return line.flatMap((p, i) => {
    const q = line[(i + 1) % n]
    const a = sharp[i] ? p : line[(i + n - 1) % n],
      b = sharp[(i + 1) % n] ? q : line[(i + 2) % n]
    return [0, 0.25, 0.5, 0.75].map((t) =>
      [0, 1].map(
        (k) =>
          0.5 *
          (2 * p[k] +
            (q[k] - a[k]) * t +
            (2 * a[k] - 5 * p[k] + 4 * q[k] - b[k]) * t * t +
            (3 * p[k] - a[k] - 3 * q[k] + b[k]) * t ** 3),
      ),
    )
  })
}
function name(f: Form) {
  const on = (plane: keyof typeof sign.planes, fn: () => void) => {
    const [x, y, z, bearing, lean] = sign.planes[plane]
    f.at(x, y, z, bearing, fn, lean)
  }
  const ink = 0x37322d
  // The mast that leans out from the end block and carries it all.
  f.use('wood', 0xb7b0a1)
  f.bar([6.98, 7.1, 9.72], [5.24, 10.8, 9.26], 0.1, 0.12)
  const rod = (points: number[][]) => {
    f.use('metal', iron)
    f.tube(
      points.map(([x, y]): XYZ => [x, y, 0]),
      0.006,
      5,
    )
  }
  on('union', () => {
    f.use('wood', ink)
    for (const [c, ...q] of sign.union) relief(f, placed(thick[c], q as number[]), 0, 0.045)
    for (const w of sign.unionRods) rod(w)
  })
  on('lines', () => {
    f.use('metal', ink)
    for (const [c, ...q] of sign.lines) {
      const n = q as number[]
      const w = Math.hypot(n[2] - n[0], n[3] - n[1]),
        h = Math.hypot(n[6] - n[0], n[7] - n[1])
      // A stroke keeps its width whatever the shape of its box.
      const s = 0.022
      if (c === 'I') relief(f, placed([poly([0, 0], [1, 0], [1, 1], [0, 1])], n), 0, 0.02)
      else
        relief(
          f,
          placed(
            block(c, 0, w, 0, h, { s, t: 0.02 }).map((g) =>
              g.map((r) => r.map(([x, y]): [number, number] => [x / w, y / h])),
            ),
            n,
          ),
          0,
          0.02,
        )
    }
    for (const w of sign.rods) rod(w)
  })
  on('sickle', () => {
    f.use('metal', 0x8b7f6b)
    f.slab(rounded(sign.sickle), -0.035, 0.07, [], true)
    // Handle and knob of the sickle.
    const { gs, ge, ball, hs, he } = sign.shaft
    f.use('wood', 0x6d5a45)
    f.tube(
      [
        [gs[0], gs[1], 0],
        [(gs[0] + ge[0]) / 2, (gs[1] + ge[1]) / 2, 0],
        [ge[0], ge[1], 0],
        [ball[0], ball[1], 0],
      ],
      (t) => 0.035 + 0.05 * t,
      12,
    )
    // Hammer: the shaft passes behind the blade, the head stands proud.
    f.use('wood', 0x4a3a2e)
    f.bar([hs[0], hs[1], -0.12], [he[0], he[1], -0.12], 0.07)
    f.box(he[0], he[1] - 0.05, -0.12, 0.11, 0.1, 0.11, 0.02)
    f.use('wood', 0x54402f)
    f.slab(sign.hammer, -0.24, 0.27, [], true)
  })
}

// Behind the glass: boarded floors, the posts of the plan, and the racks by the great window,
// which are all that a photograph shows of the rooms.
function inside(f: Form, end: 0 | 1) {
  const slope = Math.tan((-lane.bearing * Math.PI) / 180)
  const reach = end ? 21.2 : 13.2
  const line = (u: number) => deep - slope * u - 0.16
  const boards = (y: number, colour: number, k: number, up: boolean) => {
    for (let z = 0.14; z < deep - 0.2; z += 0.4) {
      const Z = Math.min(z + 0.4, deep - 0.2)
      const u = Math.min(reach, (deep - 0.16 - Z) / slope),
        w = Math.min(reach, (deep - 0.16 - z) / slope)
      if (w < 0.2) break
      f.use('wood', colour, k * f.vary(0.09))
      if (up) f.quad([0.12, y, Z], [u, y, Z], [w, y, z], [0.12, y, z])
      else f.quad([0.12, y, z], [w, y, z], [u, y, Z], [0.12, y, Z])
    }
  }
  boards(low, 0x8d7a5f, 0.5, true)
  boards(floor - 0.14, 0x7d4a33, 0.62, false)
  boards(floor, 0x94805f, 0.8, true)
  // Posts of the frame.
  for (const u of [4.3, 8.6, 12.4, 16.6].filter((q) => q < reach))
    for (const v of [line(u) - 0.25, line(u) / 2]) {
      f.use('plaster', white, 0.75)
      f.box(u, low, v, 0.16, roofAt(u) - low - 0.2, 0.16, 0.01)
    }
  if (end) return
  rack(f, 0.8, 6.8, 90, 3.1)
}
function rack(f: Form, x: number, z: number, bearing: number, w: number) {
  f.at(x, low, z, bearing, () => {
    f.use('wood', 0x94713f, 0.62)
    const n = Math.round(w / 1.3)
    for (let i = 0; i <= n; i++)
      for (const d of [-0.2, 0.2]) f.box(-w / 2 + (w * i) / n, 0, d, 0.034, 1.75, 0.034, 0.004)
    for (const y of [0.3, 0.85, 1.4]) {
      f.use('wood', 0x94713f, 0.62)
      f.box(0, y, 0, w, 0.024, 0.46, 0.004)
      for (let u = -w / 2 + 0.2; u < w / 2 - 0.15; u += 0.22 + 0.25 * f.random()) {
        if (f.random() < 0.18) continue
        // Turned bowls, jars and boxes, the shapes that show through the panes.
        const r = 0.05 + 0.05 * f.random(),
          h = 0.1 + 0.2 * f.random(),
          d = (f.random() - 0.5) * 0.18
        const tint = [0xa7835a, 0x7b5a3e, 0xb9aa90, 0x6d3b2a, 0x8a8f86][Math.floor(f.random() * 5)]
        f.use('plaster', tint, 0.5)
        const b = y + 0.024
        if (f.random() < 0.22) {
          // A turned box with its lid.
          f.lathe(
            u,
            d,
            [
              [b, r],
              [b + h * 0.45, r],
              [b + h * 0.45, r * 1.05],
              [b + h * 0.6, r * 1.02],
              [b + h * 0.66, r * 0.3],
              [b + h * 0.72, r * 0.22],
              [b + h * 0.74, 0],
            ],
            22,
          )
          continue
        }
        const belly = 0.3 + 0.3 * f.random(),
          neck = 0.3 + 0.55 * f.random()
        const line = Array.from({ length: 12 }, (_, k): [number, number] => {
          const t = k / 11
          const swell =
            t < belly
              ? 0.55 + 0.45 * Math.sin((t / belly) * (Math.PI / 2))
              : neck + (1 - neck) * Math.cos(((t - belly) / (1 - belly)) * (Math.PI / 2)) ** 0.9
          return [b + h * t, r * swell]
        })
        f.lathe(
          u,
          d,
          [...line, [b + h * 1.04, r * neck * 1.15], [b + h * 1.04, r * neck * 0.9], [b + h * 0.7, 0]],
          22,
        )
      }
    }
  })
}
