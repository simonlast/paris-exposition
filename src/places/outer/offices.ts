import { Form } from '../cours/form.ts'
import { rect, wall } from './alsace.ts'
import { sash } from './bretagne.ts'
import { doors, garage, height, high, long, passage, porch, room, windows } from './officesPlan.ts'

// The low offices against the wall of the Invalides station, plot 34. Only the plan is known. It
// gives every wall and opening; the render, the sashes and the height are inferred and kept plain.
const render = 0xd3cab8
const trim = 0xe6dfd0
const paint = 0x6f756c
const lead = 0x8f9296
type Hole = readonly [l: number, r: number]

export function offices() {
  const f = new Form(34)
  // The long front, cut by the room that stands out near its east end.
  face(f, 0, long.s, 0, long.l, room.l, windows, doors)
  face(f, 0, long.s, 0, room.r, long.r, [], [], [[passage.l, passage.r]])
  face(f, 0, room.s, 0, room.l, room.r, [room.window], [])
  face(f, room.l, 0, 90, long.s, room.s, [], [])
  face(f, room.r, 0, -90, -room.s, -long.s, [], [])
  face(f, long.l, 0, 90, garage.back, long.s, [], [])
  face(f, long.r, 0, -90, -long.s, -long.n, [], [])
  // A shed at the west end, and the way between with a door set back.
  face(f, 0, garage.s, 0, garage.l, garage.r, [], [], [garage.gate])
  face(f, garage.l, 0, 90, long.n, garage.s, [], [])
  face(f, garage.r, 0, -90, -garage.s, -garage.back, [], [])
  face(f, 0, garage.back, 0, garage.r, long.l, [], [[-111.05, -110.15]])
  roof(f, long.l, long.r, long.n, long.s, 0)
  roof(f, room.l, room.r, long.s - 0.4, room.s, 0.004)
  roof(f, garage.l, garage.r, long.n, garage.s, 0.008)
  roof(f, garage.r - 0.2, long.l + 0.2, long.n, garage.back, 0.012)
  // The porch on one post.
  f.use('stone', 0xb9b1a1)
  f.box(
    (porch.l + porch.r) / 2,
    -0.05,
    (long.s + porch.s) / 2,
    porch.r - porch.l,
    0.15,
    porch.s - long.s,
    0.012,
  )
  f.use('wood', paint)
  f.box(porch.l + 0.28, 0.1, porch.s - 0.28, 0.16, 2.62, 0.16, 0.012)
  f.box((porch.l + porch.r) / 2, 2.7, porch.s - 0.28, porch.r - porch.l, 0.16, 0.12, 0.01)
  f.use('zinc', lead)
  f.quad(
    [porch.l - 0.1, 2.88, porch.s + 0.1],
    [porch.r, 2.88, porch.s + 0.1],
    [porch.r, 3.1, long.s],
    [porch.l - 0.1, 3.1, long.s],
  )
  f.use('plaster', trim)
  f.box((porch.l + porch.r) / 2 - 0.05, 2.78, porch.s + 0.08, porch.r - porch.l + 0.1, 0.12, 0.03)
  f.quad(
    [porch.l - 0.1, 2.86, long.s],
    [porch.r, 2.86, long.s],
    [porch.r, 2.8, porch.s + 0.1],
    [porch.l - 0.1, 2.8, porch.s + 0.1],
  )
  f.tri([porch.l - 0.1, 2.8, porch.s + 0.1], [porch.l - 0.1, 3.1, long.s], [porch.l - 0.1, 2.8, long.s])
  return f
}

export function face(
  f: Form,
  x: number,
  z: number,
  bearing: number,
  from: number,
  to: number,
  panes: readonly Hole[],
  ways: readonly Hole[],
  gates: readonly Hole[] = [],
) {
  f.at(x, 0, z, bearing, () => {
    const top = 2.75
    f.use('roughcast', render)
    wall(f, rect(from, -0.05, to, height), 0, 0.22, [
      ...panes.map(([l, r]) => rect(l, 0.95, r, top)),
      ...ways.map(([l, r]) => rect(l, 0.1, r, top)),
      ...gates.map(([l, r]) => rect(l, 0.03, r, high)),
    ])
    for (const [l, r] of panes) {
      sash(f, [l, 0.95, r, top], -0.08, {
        lights: Math.max(1, Math.round((r - l) / 0.72)),
        cols: 1,
        rows: 3,
        colour: paint,
        curtain: 0.5,
      })
      f.use('stone', trim)
      f.box((l + r) / 2, 0.87, 0.02, r - l + 0.16, 0.08, 0.2, 0.01)
    }
    for (const [l, r] of ways) {
      // Glazed above, boarded below.
      sash(f, [l, 1.02, r, top], -0.08, {
        lights: r - l > 1.2 ? 2 : 1,
        cols: 1,
        rows: 3,
        colour: paint,
        curtain: 0.9,
      })
      f.use('wood', paint)
      f.box((l + r) / 2, 0.1, -0.12, r - l, 0.93, 0.06)
      for (let e = l + 0.08; e < r - 0.05; e += 0.13) {
        f.use('wood', paint, f.vary(0.08))
        f.box(e + 0.05, 0.22, -0.085, 0.122, 0.7, 0.02, 0.004)
      }
      f.use('metal', 0x8a7a55)
      f.box(r - 0.12, 1.08, -0.06, 0.03, 0.12, 0.04, 0.006)
      f.use('stone', 0xb9b1a1)
      f.box((l + r) / 2, 0, 0.1, r - l + 0.2, 0.1, 0.44, 0.01)
    }
    for (const [l, r] of gates) {
      f.use('wood', paint)
      f.box((l + r) / 2, 0.03, -0.14, r - l, high - 0.03, 0.05)
      for (let e = l + 0.02; e < r - 0.1; e += 0.16) {
        f.use('wood', paint, f.vary(0.09))
        f.box(e + 0.08, 0.05, -0.11, 0.152, high - 0.08, 0.025, 0.004)
      }
      f.use('wood', paint, 0.9)
      for (const y of [0.45, 1.5, high - 0.4])
        for (const s of [-1, 1])
          f.box((l + r) / 2 + (s * (r - l)) / 4, y, -0.08, (r - l) / 2 - 0.06, 0.14, 0.03, 0.006)
      f.use('metal', 0x4c4a45)
      f.box((l + r) / 2, 0.03, -0.095, 0.02, high - 0.05, 0.02)
      f.box((l + r) / 2 + 0.1, 1.15, -0.055, 0.04, 0.16, 0.05, 0.006)
    }
    // Plinth between the doors.
    f.use('stone', 0xa49c8c)
    let a = from
    for (const [l, r] of [...ways, ...gates, [to, to] as const].slice().sort((p, q) => p[0] - q[0])) {
      if (l - a > 0.05) f.box((a + l) / 2, -0.05, 0.015, l - a, 0.36, 0.06, 0.008)
      a = r
    }
  })
}

export function roof(f: Form, l: number, r: number, n: number, s: number, lift: number) {
  const o = 0.14
  f.use('plaster', trim)
  f.box((l + r) / 2, height - 0.02, (n + s) / 2, r - l + 2 * o, 0.17 + lift, s - n + 2 * o, 0.01)
  f.use('zinc', lead)
  f.box((l + r) / 2, height + 0.15 + lift, (n + s) / 2, r - l + 2 * o + 0.05, 0.02, s - n + 2 * o + 0.05)
  f.use('zinc', lead, 0.9)
  for (let x = l + 0.5; x < r; x += 0.9)
    f.box(x, height + 0.168 + lift, (n + s) / 2, 0.03, 0.022, s - n + 2 * o)
}
