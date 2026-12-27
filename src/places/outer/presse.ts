import { Form } from '../cours/form.ts'
import { rect, wall } from './alsace.ts'
import { sash } from './bretagne.ts'
import { bay, blocks, closets, hall, heights as h, kitchen, rows } from './pressePlan.ts'

// The press restaurant, I 109. Behind the fence and the gate of the rue Fabert, A73233X and A48046S
// show the top of its south wall: brown-red bays between piers at the trunks, a white board under a
// flat roof, grey panes over dark sashes and the hipped roof of the hall behind. The other sides
// repeat this one, with the doors of the plan, shut. No photograph shows the rooms.
const red = 0x7c5449
const white = 0xe9e4d8
const pale = 0xcfc5b2
const slate = 0x837d7c
const lead = 0x8f9296

export function presse() {
  const f = new Form(109)
  const [, , c, d] = blocks
  const { x: X, z: Z } = rows
  // South front, then round by the east. `from` and `to` run to the right as one faces a wall.
  front(f, 0, 277.3, 0, -119.65, -92.8, X.slice(0, 6), [-117.65])
  front(f, -92.8, 0, -90, -277.3, -272.75, [-277.3, -272.75], [-275])
  front(f, 0, 272.75, 0, -92.8, d.r, [-92.8, d.r], [])
  front(f, d.r, 0, -90, -272.75, -267.6, [-272.75, -267.6], [-270.05])
  front(f, 0, 267.6, 180, -d.r, 92.8, [-d.r, 92.8], [])
  front(f, -92.8, 0, -90, -267.6, -bay.z - 1.95, [-267.6, -Z[3]], [-265.2])
  front(f, -92.8, 0, -90, -bay.z + 1.95, -252.5, [-Z[2], -252.5], [-254.9])
  front(f, 0, 252.5, 0, -92.8, c.r, [-92.8, c.r], [])
  front(f, c.r, 0, -90, -252.5, -247.6, [-252.5, -247.6], [-249.85])
  front(f, 0, 247.6, 180, -c.r, 92.8, [-c.r, 92.8], [])
  front(f, -92.8, 0, -90, -247.6, -242.65, [-247.6, -242.65], [])
  front(f, 0, 242.65, 180, 92.8, 119.3, [92.8, 98.2, 103.5, 108.9, 114.1, 119.3], [94.3])
  octagon(f)
  gallery(f)
  kitchens(f)
  roofs(f)
  lavatories(f)
  return f
}

// One wall of piers and bays. A bay in `doors` has a glazed door beside its window.
function front(
  f: Form,
  x: number,
  z: number,
  bearing: number,
  from: number,
  to: number,
  piers: readonly number[],
  doors: number[],
) {
  f.at(x, 0, z, bearing, () => {
    const holes: { l: number; r: number; door: boolean }[] = []
    for (let i = 1; i < piers.length; i++) {
      const [l, r] = [Math.max(piers[i - 1], from) + 0.6, Math.min(piers[i], to) - 0.6]
      const door = doors.find((d) => d > l && d < r)
      if (door === undefined) {
        holes.push({ l, r, door: false })
        continue
      }
      holes.push({ l: door - 0.65, r: door + 0.65, door: true })
      if (door - 0.85 - l > 0.7) holes.push({ l, r: door - 0.85, door: false })
      if (r - door - 0.85 > 0.7) holes.push({ l: door + 0.85, r, door: false })
    }
    f.use('stucco', red)
    wall(
      f,
      rect(from, -0.05, to, h.fascia + 0.02),
      0,
      0.2,
      holes.map((o) => rect(o.l, o.door ? 0.1 : h.sill, o.r, h.head)),
    )
    for (const p of piers) {
      const [a, b] = [Math.max(from, p - 0.55), Math.min(to, p + 0.55)]
      f.use('stucco', red, 0.96)
      f.box((a + b) / 2, -0.05, 0.02, b - a, h.fascia + 0.05, 0.08, 0.008)
    }
    // Plinth.
    f.use('stone', 0x9d9689)
    const cuts = holes.filter((o) => o.door).sort((a, b) => a.l - b.l)
    let a = from
    for (const c of [...cuts, { l: to, r: to }]) {
      if (c.l - a > 0.05) f.box((a + c.l) / 2, -0.05, 0.03, c.l - a, 0.29, 0.1, 0.01)
      a = c.r
    }
    for (const { l, r, door } of holes) {
      const base = door ? 0.1 : h.sill
      const lights = door ? 2 : Math.max(1, Math.round((r - l) / 0.82))
      // Dark sashes under a pale transom, a row of blind grey panes above.
      sash(f, [l, base, r, h.transom], -0.07, { lights, cols: 1, rows: door ? 4 : 2, colour: white })
      f.use('plaster', white)
      f.box((l + r) / 2, h.transom, -0.06, r - l, 0.05, 0.12, 0.004)
      f.use('plaster', 0x99a0a3, 0.95)
      f.box((l + r) / 2, h.transom + 0.05, -0.11, r - l, h.head - h.transom - 0.05, 0.02)
      f.use('plaster', white, 0.97)
      for (let k = 0; k <= lights; k++)
        f.box(
          l + 0.02 + ((r - l - 0.04) * k) / lights,
          h.transom + 0.04,
          -0.085,
          0.04,
          h.head - h.transom - 0.04,
          0.05,
        )
      f.use('stone', 0xc9c1b1)
      if (door) f.box((l + r) / 2, 0, 0.12, r - l + 0.3, 0.1, 0.56, 0.01)
      else f.box((l + r) / 2, h.sill - 0.07, 0.02, r - l + 0.08, 0.07, 0.16, 0.008)
      if (door) {
        f.use('metal', 0x8a7a55)
        for (const s of [-1, 1]) f.box((l + r) / 2 + s * 0.05, 1.12, -0.03, 0.024, 0.16, 0.04, 0.006)
      }
    }
  })
}

// Five sides of the eight stand out from the east wall.
function octagon(f: Form) {
  const { x, z, r } = bay
  const corner = (i: number): [number, number] => {
    const a = ((i - 2.5) * Math.PI) / 4
    return [x + r * Math.cos(a), z + r * Math.sin(a)]
  }
  for (let i = 0; i < 5; i++) {
    // Facing the wall from outside, right is towards the north.
    const [a, b] = [corner(i + 1), corner(i)]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    f.at(a[0], 0, a[1], (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, () => {
      f.use('stucco', red)
      wall(f, rect(0, -0.05, long, h.fascia + 0.02), 0, 0.16, [rect(0.2, h.sill, long - 0.2, h.head)])
      sash(f, [0.2, h.sill, long - 0.2, h.transom], -0.05, {
        lights: 2,
        cols: 1,
        rows: 2,
        colour: white,
      })
      f.use('plaster', 0x99a0a3, 0.95)
      f.box(long / 2, h.transom, -0.09, long - 0.4, h.head - h.transom, 0.02)
      f.use('plaster', white)
      f.box(long / 2, h.transom, -0.04, long - 0.4, 0.05, 0.1, 0.004)
      f.box(long / 2, h.transom, -0.06, 0.04, h.head - h.transom, 0.05)
      f.use('stone', 0xc9c1b1)
      f.box(long / 2, h.sill - 0.07, 0.02, long - 0.3, 0.07, 0.14, 0.008)
      f.use('stone', 0x9d9689)
      f.box(long / 2, -0.05, 0.02, long + 0.04, 0.29, 0.08, 0.01)
    })
  }
  const ring = (k: number, y: number) =>
    Array.from({ length: 8 }, (_, i): [number, number, number] => {
      const [a, b] = corner(i)
      return [x + (a - x) * k, y, z + (b - z) * k]
    })
  const band = (a: ReturnType<typeof ring>, b: ReturnType<typeof ring>) =>
    a.forEach((p, i) => {
      const j = (i + 1) % 8
      f.quad(a[j], p, b[i], b[j])
    })
  f.use('plaster', white)
  band(ring(1.1, h.fascia), ring(1.1, h.roof + 0.02))
  band(ring(0.9, h.fascia), ring(1.1, h.fascia))
  f.use('zinc', lead)
  const [low, tip] = [ring(1.12, h.roof + 0.02), [x, 4.5, z] as const]
  low.forEach((p, i) => f.tri(low[(i + 1) % 8], p, tip))
  for (const p of low) f.bar([p[0], p[1] + 0.012, p[2]], [tip[0], tip[1] + 0.012, tip[2]], 0.045)
}

// The west end, seen over the fence in A48046S: grey-blue boards between white posts beside the
// kitchens, then a band of low windows in red.
function gallery(f: Form) {
  f.at(-119.65, 0, 0, 90, () => {
    f.use('wood', 0x8d98a0)
    for (let z = 268; z < 272.1; z += 0.145) {
      f.use('wood', 0x8d98a0, f.vary(0.07))
      f.box(z + 0.0725, -0.05, -0.04, 0.14, h.fascia + 0.07, 0.03, 0.004)
    }
    f.use('plaster', white)
    for (const z of [268.06, 269.4, 270.75, 272.1])
      f.box(z, -0.05, -0.01, 0.12, h.fascia + 0.07, 0.09, 0.006)
  })
  front(f, -119.65, 0, 90, 272.15, 277.3, [272.7, 277.3], [])
}

// A plain rendered lean-to with narrow windows on the service yard.
function kitchens(f: Form) {
  const { l, r, n, s, high } = kitchen
  const low = h.roof - 0.04
  f.at(l, 0, 0, 90, () => {
    const holes = [244.2, 246.1, 250.4, 251.6, 254.8, 257.9, 260, 264.25, 266.4].map((z) =>
      rect(z - 0.32, 2.2, z + 0.32, 3.28),
    )
    const doors = [248.4, 256.4, 262.3].map((z) => rect(z - 0.48, 0.02, z + 0.48, 2.15))
    f.use('roughcast', pale)
    wall(f, rect(n, -0.05, s, high), 0, 0.2, [...holes, ...doors])
    for (const o of holes)
      sash(f, [o[0][0], 2.2, o[0][0] + 0.64, 3.28], -0.08, {
        lights: 1,
        cols: 1,
        rows: 2,
        colour: 0x8b8a80,
      })
    for (const o of doors) {
      const c = o[0][0] + 0.48
      f.use('wood', 0x77796f)
      f.box(c, 0.02, -0.12, 0.96, 2.13, 0.05)
      for (let e = -0.4; e < 0.45; e += 0.16) {
        f.use('wood', 0x7d7f75, f.vary(0.09))
        f.box(c + e, 0.04, -0.09, 0.15, 2.08, 0.02, 0.004)
      }
      f.use('metal', 0x55534c)
      f.box(c + 0.36, 1.02, -0.065, 0.03, 0.14, 0.03, 0.005)
    }
    f.use('stone', 0xa49c8c)
    f.box((n + s) / 2, high, -0.08, s - n + 0.08, 0.06, 0.3, 0.01)
  })
  // Sloping end walls. The south one has a dark louvre next to the boards.
  for (const e of [-1, 1]) {
    const z = e > 0 ? s : n
    f.use('roughcast', pale)
    const [a, b, c, d] = [
      [l, -0.05, z],
      [r, -0.05, z],
      [r, low, z],
      [l, high, z],
    ] as [number, number, number][]
    if (e > 0) f.quad(a, b, c, d)
    else f.quad(b, a, d, c)
    f.use('stone', 0xa49c8c)
    f.bar([l - 0.06, high + 0.02, z - e * 0.08], [r, low + 0.03, z - e * 0.08], 0.26, 0.06)
  }
  f.at(-119.95, 0, s, 0, () => {
    f.use('plaster', white)
    for (const x of [-0.3, 0.3]) f.box(x, 0, 0.02, 0.07, 3.72, 0.06, 0.005)
    f.use('wood', 0x4a4844)
    for (let y = 3.1; y < 3.62; y += 0.09) f.box(0, y, 0.03, 0.53, 0.075, 0.02)
  })
  f.use('zinc', lead)
  f.quad([l, high + 0.01, s], [r, low + 0.01, s], [r, low + 0.01, n], [l, high + 0.01, n])
}

function roofs(f: Form) {
  const o = 0.16
  // A white board round every edge that faces out, lead behind it.
  for (const [i, b] of blocks.entries()) {
    const [l, r, n, s] = [b.l - (i === 1 ? o : 0), b.r + o, b.n - (i === 1 ? 0 : o), b.s + (i ? o : 0)]
    const lift = i * 0.004
    f.use('plaster', white)
    f.box((l + r) / 2, h.fascia, (n + s) / 2, r - l, h.roof - h.fascia + lift, s - n)
    f.use('zinc', lead)
    f.box((l + r) / 2, h.roof + lift, (n + s) / 2, r - l + 0.05, 0.022, s - n + 0.05)
    f.use('zinc', lead, 0.9)
    for (let x = l + 0.9; x < r - 0.3; x += 0.9) {
      const inside = x > hall.l - 0.2 && x < hall.r + 0.2
      const runs =
        !i && inside
          ? [
              [n, hall.n],
              [hall.s, s],
            ]
          : [[n, s]]
      for (const [p, q] of runs)
        if (q - p > 0.4) f.box(x, h.roof + 0.02 + lift, (p + q) / 2, 0.03, 0.022, q - p)
    }
  }
  // The hall stands a little higher under a hipped roof.
  const { l, r, n, s } = hall
  const [cx, cz] = [(l + r) / 2, (n + s) / 2]
  f.use('stucco', red)
  f.box(cx, h.roof, cz, r - l, h.wing - h.roof, s - n)
  const e = 0.3
  const [L, R, N, S, y] = [l - e, r + e, n - e, s + e, h.wing]
  f.use('plaster', white)
  f.box(cx, y - 0.1, cz, R - L, 0.1, S - N)
  const half = (S - N - (R - L)) / 2
  const [a, b] = [
    [cx, h.hip, cz - half],
    [cx, h.hip, cz + half],
  ] as const
  f.use('tile', slate)
  f.quad([L, y, S], [R, y, S], b, b)
  f.quad([R, y, N], [L, y, N], a, a)
  f.quad([R, y, S], [R, y, N], a, b)
  f.quad([L, y, N], [L, y, S], b, a)
  f.use('zinc', lead)
  f.bar(a, b, 0.2, 0.06)
  for (const [p, q] of [
    [[L, y, N], a],
    [[R, y, N], a],
    [[L, y, S], b],
    [[R, y, S], b],
  ] as const)
    f.bar(p, q, 0.16, 0.05)
  // Lead collars where the trunks come through.
  for (const [i, x] of rows.x.entries())
    for (const [j, z] of rows.z.entries()) {
      if (i === 0 && j < 5) continue
      if (i === 6 && (j === 2 || j === 3)) continue
      if (i === 6 && j === 6) continue
      const inner = i === 3 && (j === 2 || j === 3)
      const under = i >= 2 && i <= 4 && j >= 1 && j <= 4
      if (under && !inner) continue
      const top = inner ? y + (h.hip - y) * 0.98 : h.roof
      f.use('zinc', lead, 0.86)
      f.lathe(
        x,
        z,
        [
          [top - 0.1, 0.52],
          [top + 0.13, 0.5],
          [top + 0.17, 0.44],
          [top + 0.17, 0.2],
        ],
        20,
      )
    }
}

// Lavatories of the plan, behind a boarded screen.
function lavatories(f: Form) {
  const { l, r, n, s, screen: c } = closets
  f.use('roughcast', pale)
  f.box((l + r) / 2, -0.05, (n + s) / 2, r - l, 2.6, s - n, 0.012)
  f.use('plaster', white)
  f.box((l + r) / 2, 2.55, (n + s) / 2, r - l + 0.3, 0.14, s - n + 0.3, 0.01)
  f.use('zinc', lead)
  f.box((l + r) / 2, 2.69, (n + s) / 2, r - l + 0.34, 0.02, s - n + 0.34)
  const board = (x: number, z: number, bearing: number, long: number) =>
    f.at(x, 0, z, bearing, () => {
      for (let i = 0; i < Math.floor(long / 0.15); i++) {
        f.use('wood', 0x8d98a0, f.vary(0.08))
        f.box(0.075 + i * 0.15, 0.04, 0, 0.145, 2.06, 0.03, 0.004)
      }
      f.use('plaster', white)
      f.box(long / 2, 2.08, 0, long + 0.08, 0.06, 0.1, 0.008)
      for (let x = 0; x <= long + 0.01; x += long / Math.max(1, Math.round(long / 1.7)))
        f.box(x, -0.05, 0, 0.09, 2.14, 0.09, 0.006)
    })
  board(c.l, c.z, 0, c.r - c.l)
  board(c.l, c.z, 90, c.s - c.z)
  board(c.r, c.z, 90, c.s - c.z)
  // Shut doors in the end walls.
  for (const e of [-1, 1])
    f.at(e < 0 ? l : r, 0, (n + s) / 2, e < 0 ? 90 : -90, () => {
      f.use('plaster', white)
      f.box(0, 0, 0.01, 0.98, 2.16, 0.04, 0.005)
      f.use('wood', 0x7d7f75)
      f.box(0, 0.02, 0.035, 0.82, 2.04, 0.03, 0.006)
    })
}
