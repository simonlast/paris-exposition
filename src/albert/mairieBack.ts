import type { Form, XYZ } from '../cours/form.ts'
import { letters } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { worn } from '../outer/espagneTile.ts'
import { leads } from './egliseGlass.ts'
import { back, eave, half, rear as r } from './mairiePlan.ts'
import { archedGap, border, gap, skin, type Gap, type Skin } from './mairieSkin.ts'
import { brick, glazed, ink, knob, render, run, white } from './mairieShell.ts'
import { lift } from './mairieRoof.ts'

// The front to the river: five tall leaded lights between white uprights, a small grated
// light under each, and a wing with a balcony over a door on either side (A47117S, and the
// square plate of the back). x runs to the right as seen from the river.
const both = [-1, 1]
const proud = 0.13
const flat = () => 0
const bays = Array.from({ length: r.bays }, (_, i) => (i - (r.bays - 1) / 2) * r.pitch)
export function backFront(f: Form) {
  f.at(0, 0, back, 180, () => {
    middle(f)
    for (const s of both) wing(f, s)
    foot(f)
  })
}
const box = (x: number, wide: number, foot: number, head: number) =>
  gap(x - wide / 2, x + wide / 2, foot, head)
function middle(f: Form) {
  const wall: Skin = {
    f,
    curve: () => proud,
    tone: worn(77, 0, [
      [-2.4, 2.4, 3.45, 0.8],
      [-2.4, 2.4, 1.0, 0.5],
    ]),
  }
  const { small, large, frieze } = r
  const lights = bays.map((x) => box(x, large.wide, large.sill, large.transom[0]))
  const upper = bays.map((x) => box(x, large.wide, large.transom[1], large.head))
  const low = bays.map((x) => archedGap(x, small.wide / 2, small.sill, small.head - 0.05, small.head))
  const teeth = bays.flatMap((x) =>
    Array.from({ length: 6 }, (_, i) => box(x + (i - 2.5) * 0.108, 0.062, frieze.foot, frieze.head)),
  )
  const holes = [...lights, ...upper, ...low, ...teeth]
  const top = (x: number) => {
    const a = Math.abs(x)
    let y = 7.0
    for (let i = 1; i < lift.length; i++)
      if (a <= lift[i][0]) {
        const [[p, q], [s, t]] = [lift[i - 1], lift[i]]
        y = q + ((t - q) * (a - p)) / (s - p)
        break
      }
    return Math.min(y - 0.12, 7.75)
  }
  const area: Gap = { from: -r.middle, to: r.middle, foot: () => 0.78, head: top }
  // Brick shows under the great lights and in a strip at each side of them.
  const panels: Gap[] = [
    ...bays.map((x) => ({
      ...gap(x - 0.355, x + 0.355, 0, 3.38),
      foot: (u: number) => 2.36 + 0.1 * Math.max(0, 1 - Math.abs(u - x) / 0.355),
    })),
    ...both.flatMap((s) => [gap(s * 2.52, s * 2.88, 2.1, 5.62), gap(s * 2.52, s * 2.88, 5.72, 7.2)]),
  ]
  skin(wall, 'plaster', white, area, [...holes, ...panels])
  for (const p of panels) {
    skin(wall, 'cladding', brick, p, [], -0.012)
    f.use('plaster', white, 0.9)
    border(wall, p, -0.012, 0)
  }
  f.use('plaster', white, 0.96)
  for (const g of holes) border(wall, g, teeth.includes(g) ? -0.12 : -0.3, 0)
  f.use('plaster', 0x4a4640)
  for (const g of teeth) {
    const m = (g.from + g.to) / 2
    f.quad(
      [g.from, g.foot(m), proud - 0.12],
      [g.to, g.foot(m), proud - 0.12],
      [g.to, g.head(m), proud - 0.12],
      [g.from, g.head(m), proud - 0.12],
    )
  }
  // The white uprights stand out between the lights and lean back into the cove.
  f.use('plaster', white, 1.04)
  for (let i = 0; i <= r.bays; i++) {
    const x = (i - r.bays / 2) * r.pitch
    f.box(x, 2.42, proud + 0.03, 0.17, 5.02, 0.09, 0.022)
    f.at(x, 7.44, proud + 0.03, 0, () => f.box(0, 0, 0.05, 0.16, 0.42, 0.1, 0.03), 0.38)
  }
  // Ledges: over the small lights a low gable, under each light a sill with a tongue.
  for (const x of bays) {
    f.use('plaster', white, 1.02)
    const l = small.wide / 2 + 0.09
    f.slab(
      [
        [x - l, small.head + 0.05],
        [x - l, small.head - 0.06],
        [x - l + 0.09, small.head - 0.04],
        [x, small.head + 0.035],
        [x + l - 0.09, small.head - 0.04],
        [x + l, small.head - 0.06],
        [x + l, small.head + 0.05],
        [x, small.head + 0.25],
      ],
      proud,
      0.045,
    )
    run(
      wall,
      x - l,
      x + l,
      small.sill,
      [
        [0, -0.18],
        [0.03, -0.15],
        [0.09, -0.06],
        [0.1, -0.02],
        [0.09, 0],
        [-0.28, 0.05],
      ],
      0.09,
    )
    tongue(f, x, small.sill - 0.13)
    run(
      wall,
      x - 0.36,
      x + 0.36,
      large.sill,
      [
        [0, -0.2],
        [0.02, -0.18],
        [0.085, -0.06],
        [0.095, -0.02],
        [0.08, 0],
        [-0.28, 0.04],
      ],
      0.18,
    )
    f.use('plaster', white, 1.0)
    f.box(x, large.head + 0.06, proud, large.wide - 0.05, 0.4, 0.03, 0.01)
  }
  for (const g of lights) stained(f, g, proud - 0.26, true)
  for (const g of upper) stained(f, g, proud - 0.26, false)
  for (const g of low) {
    glazed(wall, g, -0.24)
    grille(
      f,
      (g.from + g.to) / 2,
      small.sill + 0.05,
      small.wide - 0.02,
      small.head - small.sill - 0.09,
      proud - 0.1,
    )
  }
  // Edges of the middle, rounded where it stands proud of the wings.
  f.use('plaster', white)
  for (const s of both) {
    const edge: P[] = [
      [s * r.middle, proud],
      [s * (r.middle + 0.05), proud - 0.02],
      [s * (r.middle + 0.08), proud - 0.06],
      [s * (r.middle + 0.09), 0],
    ]
    for (let i = 1; i < edge.length; i++) {
      const [[a, p], [b, q]] = [edge[i - 1], edge[i]]
      const t = 7.0
      if (s > 0) f.quad([a, 0.78, p], [b, 0.78, q], [b, t, q], [a, t, p])
      else f.quad([b, 0.78, q], [a, 0.78, p], [a, t, p], [b, t, q])
    }
  }
}
function tongue(f: Form, x: number, y: number) {
  f.use('plaster', white, 0.98)
  const n = 8
  for (let i = 0; i < n; i++) {
    const at = (k: number, v: number): XYZ => {
      const a = (2 * k) / n - 1
      return [
        x + a * (v ? 0.03 : 0.2),
        y - v * 0.13,
        proud + (v ? 0.012 : 0.085 * Math.sqrt(1 - a * a * 0.95) + 0.01),
      ]
    }
    f.quad(at(i, 1), at(i + 1, 1), at(i + 1, 0), at(i, 0))
  }
}
// Pale leaded glass: upright strips that hang from the top like icicles, and near the foot
// a panel with round corners. Read on the square plate, one pattern for all five.
function stained(f: Form, g: Gap, z: number, tall: boolean) {
  const [l, b, t] = [g.from, g.foot(g.from), g.head(g.from)]
  const w = g.to - g.from
  f.use('glass', tall ? 0x4d5650 : 0x5b5c4c)
  f.quad([l, b, z], [g.to, b, z], [g.to, t, z], [l, t, z])
  f.use('pane', 0xc9c8b0)
  f.quad([g.to, b, z - 0.004], [l, b, z - 0.004], [l, t, z - 0.004], [g.to, t, z - 0.004])
  f.use('plaster', white, 0.92)
  for (const [x0, y0, x1, y1] of [
    [l, b, l + 0.03, t],
    [g.to - 0.03, b, g.to, t],
    [l, b, g.to, b + 0.03],
    [l, t - 0.03, g.to, t],
  ])
    f.box((x0 + x1) / 2, y0, z + 0.015, x1 - x0, y1 - y0, 0.035, 0.004)
  const came = (points: XYZ[], q = 0.0055) => {
    f.use('metal', 0x75756e)
    f.tube(points, q, 5)
  }
  const strips = 6
  if (!tall) {
    leads(
      f,
      [
        [l + 0.03, b + 0.03],
        [g.to - 0.03, b + 0.03],
        [g.to - 0.03, t - 0.03],
        [l + 0.03, t - 0.03],
      ],
      z,
      { every: w / strips },
    )
    return
  }
  for (let i = 1; i < strips; i++)
    came([
      [l + (w * i) / strips, b, z],
      [l + (w * i) / strips, t, z],
    ])
  // Half strips between them end at different heights.
  for (let i = 0; i < strips; i++) {
    const x = l + (w * (i + 0.5)) / strips
    const down = 0.5 + 0.34 * Math.abs(Math.cos(1.9 * (i - 2.5)))
    came([
      [x, t, z],
      [x, t - down, z],
    ])
    came([
      [x - w / strips / 2, t - down, z],
      [x, t - down - 0.05, z],
      [x + w / strips / 2, t - down, z],
    ])
    f.use('glass', [0x9b937a, 0x868c84, 0xa89a72][i % 3])
    f.quad(
      [x - w / strips / 2, t - down, z + 0.002],
      [x + w / strips / 2, t - down, z + 0.002],
      [x + w / strips / 2, t, z + 0.002],
      [x - w / strips / 2, t, z + 0.002],
    )
  }
  for (const y of [b + 0.62, b + 1.08])
    came([
      [l, y, z],
      [g.to, y, z],
    ])
  const q = 0.1
  const loop: XYZ[] = []
  const [L, R, B, T] = [l + 0.08, g.to - 0.08, b + 0.09, b + 0.45]
  for (const [cx, cy, a] of [
    [R - q, T - q, 0],
    [L + q, T - q, 1],
    [L + q, B + q, 2],
    [R - q, B + q, 3],
  ])
    for (let i = 0; i <= 4; i++) {
      const v = ((a + i / 4) * Math.PI) / 2
      loop.push([cx + q * Math.cos(v), cy + q * Math.sin(v), z + 0.002])
    }
  came([...loop, loop[0]], 0.007)
}
// Cast grille of the small lights: two rolled leaves at the head, slim bars and a low
// border of loops.
function grille(f: Form, x: number, y: number, w: number, h: number, z: number) {
  f.use('metal', ink)
  const l = x - w / 2
  for (const v of [0.012, h - 0.012]) f.bar([l, y + v, z], [l + w, y + v, z], 0.02, 0.022)
  for (const u of [0.012, w - 0.012]) f.bar([l + u, y, z], [l + u, y + h, z], 0.022, 0.02)
  f.bar([l, y + 0.24, z], [l + w, y + 0.24, z], 0.013)
  for (let i = 1; i < 6; i++)
    f.bar([l + (w * i) / 6, y, z], [l + (w * i) / 6, y + h * (i === 3 ? 0.62 : 0.72), z], 0.012)
  for (let i = 0; i < 5; i++) {
    const c = l + (w * (i + 0.5)) / 5
    f.tube(
      Array.from({ length: 11 }, (_, k): XYZ => [
        c + 0.044 * Math.sin((k * 2 * Math.PI) / 10),
        y + 0.13 + 0.09 * Math.cos((k * 2 * Math.PI) / 10),
        z + 0.006,
      ]),
      0.008,
      5,
    )
  }
  for (const s of both) {
    const line: XYZ[] = [[x, y + h * 0.5, z + 0.004]]
    const [cx, cy] = [x + s * 0.13, y + h - 0.16]
    for (let i = 0; i <= 20; i++) {
      const a = Math.PI * 1.15 - (i / 20) * Math.PI * 2.7
      const q = 0.118 * (1 - 0.68 * (i / 20))
      line.push([cx + s * q * Math.cos(a), cy + q * Math.sin(a), z + 0.008])
    }
    f.tube(line, (t) => 0.018 * (1 - 0.45 * t), 6)
    f.at(cx, cy, z + 0.012, 0, () => knob(f, 0.03))
    f.at(x + s * (w / 2 - 0.035), y + h * 0.52, z + 0.01, 0, () => knob(f, 0.02))
  }
  f.at(x, y + h * 0.62, z + 0.012, 0, () => knob(f, 0.03))
}
function wing(f: Form, s: number) {
  const { door, upper } = r
  const X = s * door.x
  const wall: Skin = { f, curve: flat, tone: worn(80 + s, 0, [[X - 0.9, X + 0.9, 2.8, 0.9]]) }
  const entry: Gap = {
    from: X - door.half,
    to: X + door.half,
    foot: () => 0.1,
    head: (x) => {
      const t = Math.min(1, Math.abs(x - X) / door.half)
      return door.head - 0.3 + 0.3 * Math.pow(1 - Math.pow(t, 3.4), 1 / 2)
    },
  }
  const light = [
    box(X, 2 * upper.half, upper.sill, upper.transom[0]),
    box(X, 2 * upper.half, upper.transom[1], upper.head),
  ]
  // A tall shallow niche with a round head holds door, balcony and window.
  const niche = archedGap(X, 0.86, 0, 6.05, 6.55)
  const area = gap(s * r.middle, s * half, 0, eave.y - 0.2)
  skin(wall, 'plaster', white, area, [niche])
  skin(wall, 'plaster', white, niche, [entry, ...light], -0.11)
  // Its edge is a soft hollow, not a sharp corner.
  f.use('plaster', white, 0.97)
  border(wall, niche, -0.11, 0)
  border(wall, entry, -0.42, -0.11)
  for (const g of light) {
    border(wall, g, -0.34, -0.11)
    glazed(wall, g, -0.32, undefined, 0x7a6248)
  }
  // Hollow flutes at both sides of the niche, as if pressed into the wall.
  for (const t of both)
    for (const o of [0.98, 1.12]) {
      const x = X + t * o
      if (Math.abs(x) > half - 0.12 || Math.abs(x) < r.middle + 0.12) continue
      f.use('plaster', white, 1.03)
      f.tube(
        [
          [x, 0.8, 0.0],
          [x, 6.1, 0.0],
          [x + t * 0.02, 6.4, 0.06],
          [x + t * 0.03, 6.62, 0.2],
        ],
        (q) => 0.03 + 0.012 * q,
        8,
      )
    }
  // Feet that swell out on both sides of the door.
  for (const t of both) for (const o of [0.6, 0.98]) flare(f, X + t * o)
  // A cove under the eave.
  f.use('plaster', white, 0.98)
  run(
    wall,
    ...((s > 0 ? [r.middle + 0.3, half] : [-half, -r.middle - 0.3]) as [number, number]),
    eave.y - 0.46,
    Array.from({ length: 7 }, (_, i): P => {
      const a = (i / 6) * (Math.PI / 2)
      return [0.36 * (1 - Math.cos(a)) + 0.004, 0.42 * Math.sin(a)]
    }),
    0.6,
  )
  cup(f, X)
  railing(f, X)
  doors(f, X, s, entry)
  f.use('stone', 0xb0aca2)
  f.box(X, 0, 0.05, 1.02, 0.11, 0.62, 0.015)
}
function flare(f: Form, x: number) {
  const n = 8
  const [w, tall] = [0.165, 0.78]
  const at = (i: number, k: number): XYZ => {
    const v = i / n
    // Slim at the top, broad and rounded at the foot.
    const out = 0.17 * Math.pow(1 - v, 2.2)
    const half = w * (0.72 + 0.28 * Math.pow(1 - v, 2))
    const a = (k / 6) * Math.PI
    return [x - half * Math.cos(a), tall * v, -0.1 + (0.105 + out) * Math.pow(Math.sin(a), 0.6)]
  }
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 6; k++) {
      f.use('plaster', i < 2 ? render : white, i < 2 ? 0.95 : 1)
      f.quad(at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k))
    }
}
const reach = (t: number) => r.balcony.out * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 4.5)), 0.4)
// The balcony grows out of the wall like the cup of a flower.
function cup(f: Form, X: number) {
  const { floor, half: h } = r.balcony
  const n = 24
  const rows = 7
  const at = (i: number, k: number): XYZ => {
    const t = (2 * i) / n - 1
    const v = k / rows
    const e = Math.pow(v, 2.1)
    return [
      X + t * h * (0.66 + 0.34 * e),
      2.3 + (floor - 0.1 - 2.3) * v,
      -0.1 + (reach(t) + 0.02) * (0.1 + 0.9 * e) * (v > 0 ? 1 : 0),
    ]
  }
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < rows; k++) {
      f.use('plaster', white, 0.93 + 0.07 * (k / rows))
      f.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1))
    }
    const lip = (j: number, up: number, out: number): XYZ => {
      const t = (2 * j) / n - 1
      return [X + t * (h + out), floor - 0.1 + up, -0.1 + reach(t) + 0.02 + out]
    }
    f.use('plaster', white, 1.04)
    f.quad(at(i, rows), at(i + 1, rows), lip(i + 1, 0.0, 0.03), lip(i, 0.0, 0.03))
    f.quad(lip(i, 0, 0.03), lip(i + 1, 0, 0.03), lip(i + 1, 0.075, 0.03), lip(i, 0.075, 0.03))
    f.quad(lip(i, 0.075, 0.03), lip(i + 1, 0.075, 0.03), lip(i + 1, 0.09, 0.01), lip(i, 0.09, 0.01))
    const [a, b] = [lip(i, 0.09, 0.01), lip(i + 1, 0.09, 0.01)]
    f.quad(a, b, [b[0], b[1], -0.12], [a[0], a[1], -0.12])
  }
}
// Cast railing: a double rail on top, slim bars, and in every panel a stem that opens into
// two buds (A47117S).
function railing(f: Form, X: number) {
  const { floor, rail, half: h } = r.balcony
  const n = 40
  const plan = (j: number): [number, number] => {
    const t = Math.sin(((j / n) * 2 - 1) * (Math.PI / 2))
    return [X + t * (h - 0.03), -0.1 + Math.max(0, reach(t) - 0.03)]
  }
  f.use('metal', ink)
  const line = (y: number, q: number) =>
    f.tube(
      Array.from({ length: n + 1 }, (_, j): XYZ => {
        const [x, z] = plan(j)
        return [x, y, z]
      }),
      q,
      6,
    )
  line(rail, 0.02)
  line(rail - 0.12, 0.011)
  line(floor + 0.27, 0.011)
  line(floor + 0.08, 0.013)
  // Even spacing along the curve.
  const spots: [number, number][] = [plan(0)]
  let last = spots[0],
    left = 0.105
  for (let j = 0.02; j <= n; j += 0.02) {
    const p = plan(j)
    left -= Math.hypot(p[0] - last[0], p[1] - last[1])
    last = p
    if (left <= 0) {
      spots.push(p)
      left = 0.105
    }
  }
  spots.forEach(([x, z], i) => {
    const post = i % 5 === 0
    f.bar([x, floor, z], [x, rail - (post ? 0 : 0.12), z], post ? 0.024 : 0.011)
    if (post) {
      f.at(x, rail - 0.12, z, 0, () => knob(f, 0.026))
      return
    }
    f.at(x, i % 5 === 2 ? floor + 0.5 : floor + 0.42, z, 0, () => knob(f, 0.018))
  })
  for (let i = 0; i + 5 < spots.length; i += 5) {
    const [a, b] = [spots[i], spots[i + 5]]
    const c = [(spots[i + 2][0] + spots[i + 3][0]) / 2, (spots[i + 2][1] + spots[i + 3][1]) / 2]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [dx, dz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    for (const s of both) {
      const curl: XYZ[] = [[c[0], floor + 0.27, c[1]]]
      curl.push([c[0] + dx * s * 0.012, rail - 0.4, c[1] + dz * s * 0.012])
      for (let k = 0; k <= 12; k++) {
        const g = Math.PI - (k / 12) * Math.PI * 1.7
        const q = 0.055 * (1 - 0.5 * (k / 12))
        const u = s * (0.075 + q * Math.cos(g))
        curl.push([c[0] + dx * u, rail - 0.25 + q * Math.sin(g), c[1] + dz * u])
      }
      f.tube(curl, (t) => 0.012 * (1 - 0.3 * t), 6)
      f.at(c[0] + dx * s * 0.075, rail - 0.25, c[1] + dz * s * 0.075, 0, () => knob(f, 0.027))
    }
  }
}
// Oak doors under a light in the shape of a flat V. The right one stands open, as in A47117S.
function doors(f: Form, X: number, s: number, g: Gap) {
  const z = -0.4
  const w = r.door.half
  f.use('oak', 0x8a6f50)
  const wood = 0x8a6f50
  const leaf = (dir: number) => {
    // One leaf, hinged on x = 0, reaching to dir * w.
    f.use('oak', wood, f.vary(0.05))
    const l = (u: number) => dir * u
    f.board([0, 1, 0], () => f.box(l(w / 2), 0.11, 0, w - 0.012, 1.62, 0.04, 0.004))
    for (const u of [0.05, w - 0.05])
      f.board([0, 1, 0], () => f.box(l(u), 0.11, 0.028, 0.085, 1.62, 0.02, 0.006))
    f.board([1, 0, 0], () => f.box(l(w / 2), 0.11, 0.028, w - 0.19, 0.16, 0.02, 0.006))
    f.use('oak', wood, 0.92)
    f.board([1, 0.3, 0], () => f.bar([l(0.08), 1.62, 0.028], [l(w - 0.06), 1.47, 0.028], 0.02, 0.09))
    f.use('metal', 0x7c6a44)
    f.at(l(w - 0.06), 1.05, 0.05, 0, () => knob(f, 0.026))
  }
  const open = s > 0
  for (const t of both) f.at(X + t * w, 0, z, open ? t * 96 : 0, () => leaf(-t))
  // The light over the leaves.
  f.use('oak', wood)
  f.board([1, 0, 0], () => f.box(X, 1.73, z, 2 * w, 0.06, 0.07, 0.006))
  f.use('glass', 0x2d3538)
  f.slab(
    [
      [X - w, 1.79],
      [X + w, 1.79],
      [X + w, 2.16],
      [X + w * 0.7, 2.36],
      [X, g.head(X)],
      [X - w * 0.7, 2.36],
      [X - w, 2.16],
    ],
    z - 0.01,
    0.005,
    [],
    true,
  )
  f.use('oak', wood)
  f.board([0, 1, 0], () => f.box(X, 1.79, z, 0.045, 0.62, 0.05, 0.004))
  if (open) {
    lobby(f, X, z - 0.06)
    f.use('plaster', 0xb8ad98)
    f.box(X, 2.02, z + 0.03, 0.62, 0.19, 0.03, 0.006)
    f.use('metal', ink)
    letters(f, 'MAIRIE', X, 2.06, z + 0.046, 0.5, 0.11, 0.019, 0.006)
  }
}
// What the open door shows: a plain lobby before the room for small exhibits, which had no
// photograph. Inferred, and shut off by a second door.
function lobby(f: Form, X: number, z: number) {
  const [l, e, b, t, d] = [X - 0.95, X + 0.95, 0.1, 2.52, z - 1.75]
  f.use('plaster', 0xcfc6b4)
  f.quad([l, b, z], [l, b, d], [l, t, d], [l, t, z])
  f.quad([e, b, d], [e, b, z], [e, t, z], [e, t, d])
  f.quad([l, b, d], [e, b, d], [e, t, d], [l, t, d])
  f.quad([l, t, d], [e, t, d], [e, t, z], [l, t, z])
  for (const [p, q] of [
    [l, X - r.door.half],
    [X + r.door.half, e],
  ])
    f.quad([q, b, z], [p, b, z], [p, t, z], [q, t, z])
  f.use('stone', 0x9a948a)
  f.quad([l, b, z], [e, b, z], [e, b, d], [l, b, d])
  f.use('oak', 0x7d6549)
  f.board([0, 1, 0], () => {
    f.box(X, b, d + 0.02, 0.92, 2.06, 0.05, 0.006)
    for (const s of both) f.box(X + s * 0.38, b, d + 0.055, 0.12, 2.0, 0.025, 0.006)
  })
  f.board([1, 0, 0], () => {
    for (const y of [b, 0.95, 1.94]) f.box(X, y, d + 0.055, 0.64, 0.15, 0.025, 0.006)
  })
  f.use('metal', 0x7c6a44)
  f.at(X + 0.37, 1.06, d + 0.09, 0, () => knob(f, 0.026))
}
// Grey render at the foot, with a ledge along the middle that stops short of the corners,
// where swelling feet take over.
const plinth = 2.62
function foot(f: Form) {
  const wall: Skin = { f, curve: () => proud, tone: worn(5, 0) }
  skin(wall, 'plaster', render, gap(-plinth, plinth, 0, 0.78), [], 0.02)
  for (const s of both) {
    skin(wall, 'plaster', render, gap(s * plinth, s * r.middle, 0, 0.78), [])
    f.at(s * 2.85, 0, proud + 0.02, 0, () => flare(f, 0))
  }
  f.use('plaster', render, 1.06)
  run(
    wall,
    -plinth,
    plinth,
    0.78,
    [
      [0.02, -0.02],
      [0.02, 0.0],
      [0, 0.012],
    ],
    1,
  )
  run(
    wall,
    -plinth,
    plinth,
    0.2,
    [
      [0.1, -0.2],
      [0.1, -0.03],
      [0.075, 0.01],
      [0.02, 0.04],
    ],
    0.8,
  )
}
