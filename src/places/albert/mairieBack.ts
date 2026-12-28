import type { Form, XYZ } from '../cours/form.ts'
import { letters } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { worn } from '../outer/espagneTile.ts'
import { leads } from './egliseGlass.ts'
import { back, eave, half, rear as r } from './mairiePlan.ts'
import { archedGap, border, gap, skin, type Gap, type Skin } from './mairieSkin.ts'
import { glazed, ink, knob, run, white } from './mairieShell.ts'
import { lift } from './mairieRoof.ts'

// The front to the river: five tall leaded lights between white uprights, a small grated
// light under each, and a wing with a balcony over a door on either side (A47117S, and the
// square plate of the back). x runs to the right as seen from the river.
const both = [-1, 1]
// The grey of the foot, a little paler on this side.
const render = 0xb0ada4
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
  skin(wall, 'gypsum', white, area, [...holes, ...panels])
  for (const p of panels) {
    // On this side they are nearly as pale as the render (A47117S).
    skin(wall, 'cladding', 0xc4c0b6, p, [], -0.012)
    f.use('gypsum', white, 0.9)
    border(wall, p, -0.012, 0)
  }
  f.use('gypsum', white, 0.96)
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
  // Between the lights the uprights lie flush with the wall, and at the top each sweeps out
  // into the cove (A47117S).
  for (let i = 0; i <= r.bays; i++) {
    const x = (i - r.bays / 2) * r.pitch
    f.use('gypsum', white, 1.02)
    f.box(x, 2.42, proud - 0.033, 0.17, 4.62, 0.09, 0.012)
    bracket(f, x)
  }
  // Ledges: over the small lights a shallow hood, a small tongue in the wall under each, and under the great lights a thin sill.
  for (const x of bays) {
    hood(f, x)
    tongue(f, x, small.sill - 0.13)
    run(
      wall,
      x - 0.36,
      x + 0.36,
      large.sill,
      [
        [0, -0.13],
        [0.012, -0.11],
        [0.05, -0.05],
        [0.06, -0.02],
        [0.045, 0],
        [-0.28, 0.04],
      ],
      0.18,
    )
    f.use('gypsum', white, 1.0)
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
  f.use('gypsum', white)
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
// The end of an upright: it leaves the wall in one long curve and meets the cove.
function bracket(f: Form, x: number) {
  const n = 10
  const at = (i: number) => {
    const t = i / n
    // It ends blunt, where the cove has come as far out as the curve.
    return { y: 6.86 + 0.95 * t, z: proud + 0.012 + 0.27 * Math.pow(t, 1.45), w: 0.085 - 0.012 * t }
  }
  const inside = proud - 0.05
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)]
    f.quad([x - a.w, a.y, a.z], [x + a.w, a.y, a.z], [x + b.w, b.y, b.z], [x - b.w, b.y, b.z])
    f.quad([x + a.w, a.y, a.z], [x + a.w, a.y, inside], [x + b.w, b.y, inside], [x + b.w, b.y, b.z])
    f.quad([x - a.w, a.y, inside], [x - a.w, a.y, a.z], [x - b.w, b.y, b.z], [x - b.w, b.y, inside])
  }
}
// Over a small light: a shallow hood like half a pyramid. Its foot stands out from the wall and
// its peak lies back in it.
function hood(f: Form, x: number) {
  const { wide, head } = r.small
  const l = wide / 2 + 0.05
  const out = proud + 0.06
  const [y, lip, peak] = [head - 0.02, head + 0.005, head + 0.12]
  f.use('gypsum', white, 1.02)
  f.quad([x - l, y, out], [x + l, y, out], [x + l, lip, out], [x - l, lip, out])
  f.quad([x - l, y, proud - 0.01], [x + l, y, proud - 0.01], [x + l, y, out], [x - l, y, out])
  f.tri([x - l, lip, out], [x + l, lip, out], [x, peak, proud])
  for (const s of both) {
    const [e, w]: [XYZ, XYZ] = [
      [x + s * l, lip, out],
      [x + s * l, lip, proud - 0.01],
    ]
    const top: XYZ = [x, peak, proud]
    if (s > 0) f.tri(e, w, top)
    else f.tri(w, e, top)
    const side: [XYZ, XYZ, XYZ, XYZ] = [[x + s * l, y, out], [x + s * l, y, proud - 0.01], w, e]
    if (s < 0) side.reverse()
    f.quad(...side)
  }
}
function tongue(f: Form, x: number, y: number) {
  f.use('gypsum', white, 0.98)
  const n = 8
  for (let i = 0; i < n; i++) {
    const at = (k: number, v: number): XYZ => {
      const a = (2 * k) / n - 1
      return [
        x + a * (v ? 0.03 : 0.13),
        y - v * 0.06,
        proud + (v ? 0.004 : 0.045 * Math.sqrt(1 - a * a * 0.95) + 0.004),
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
  f.use('oak', 0xb08f5c)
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
  for (let i = 1; i < 5; i++)
    f.bar([l + (w * i) / 5, y, z], [l + (w * i) / 5, y + h * (i % 4 === 1 ? 0.78 : 0.66), z], 0.019)
  for (let i = 0; i < 5; i++) {
    const c = l + (w * (i + 0.5)) / 5
    f.tube(
      Array.from({ length: 11 }, (_, k): XYZ => [
        c + 0.044 * Math.sin((k * 2 * Math.PI) / 10),
        y + 0.13 + 0.09 * Math.cos((k * 2 * Math.PI) / 10),
        z + 0.006,
      ]),
      0.011,
      5,
    )
    f.at(c, y + 0.13, z + 0.012, 0, () => knob(f, 0.022))
    f.at(c + w / 10, y + 0.05, z + 0.01, 0, () => knob(f, 0.018))
    f.at(c, y + 0.235, z + 0.014, 0, () => knob(f, 0.02))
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
    foot: () => sole,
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
  skin(wall, 'gypsum', white, area, [niche])
  skin(wall, 'gypsum', white, niche, [entry, ...light], -0.11)
  // Its edge is a soft hollow, not a sharp corner.
  f.use('gypsum', white, 0.97)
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
      f.use('gypsum', white, 1.03)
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
  feet(f, s)
  joints(f, s)
  // A cove under the eave.
  f.use('gypsum', white, 0.98)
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
  f.box(X, 0, -0.2, 2 * door.half + 0.02, sole, 0.5, 0.008)
}
// The foot of a wing is one skin of grey render in four broad lobes. They swell out to the
// ground and round the corners of the door (A47117S, and the square plate).
const sole = 0.04
const grey = 0.78
function feet(f: Form, s: number) {
  const X = r.door.x,
    d = r.door.half
  const runs: { plan: P[]; lobe: P }[] = [
    {
      plan: [
        [plinth, proud],
        [r.middle, proud],
        [r.middle + 0.08, 0],
        [X - 0.86, 0],
        [X - 0.84, -0.11],
        [X - d, -0.11],
        [X - d, -0.42],
      ],
      lobe: [2.62, 3.36],
    },
    {
      plan: [
        [X + d, -0.42],
        [X + d, -0.11],
        [X + 0.84, -0.11],
        [X + 0.86, 0],
        [half, 0],
      ],
      lobe: [5.1, 5.65],
    },
  ]
  const rows = 12
  for (const { plan, lobe } of runs) {
    // Points every few centimetres, then blurred, so that the steps of the wall melt.
    const line: P[] = []
    for (let i = 1; i < plan.length; i++) {
      const [[a, p], [b, q]] = [plan[i - 1], plan[i]]
      const n = Math.max(1, Math.round(Math.hypot(b - a, q - p) / 0.03))
      for (let k = i > 1 ? 1 : 0; k <= n; k++) line.push([a + ((b - a) * k) / n, p + ((q - p) * k) / n])
    }
    const soft = line.map((_, i): P => {
      const part = [-2, -1, 0, 1, 2].map((o) => line[Math.min(line.length - 1, Math.max(0, i + o))])
      return [part.reduce((t, q) => t + q[0], 0) / 5, part.reduce((t, q) => t + q[1], 0) / 5]
    })
    const normal = soft.map((_, i): P => {
      const [a, b] = [soft[Math.max(0, i - 2)], soft[Math.min(soft.length - 1, i + 2)]]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
    })
    const swell = (x: number) => {
      const near = (c: number, w: number) => Math.max(0, 1 - Math.pow(Math.abs(x - c) / w, 4))
      return Math.max(
        near((lobe[0] + lobe[1]) / 2, (lobe[1] - lobe[0]) / 2 + 0.02),
        lobe[0] < X ? near(3.5, 0.17) : near(4.82, 0.27),
      )
    }
    const at = (i: number, k: number): XYZ => {
      const y = (grey * k) / rows
      const melt = 1 - k / rows
      const [x, z] = [0, 1].map((c) => line[i][c] + (soft[i][c] - line[i][c]) * melt)
      const [nx, nz] = normal[i]
      const out = 0.005 + 0.02 * Math.min(1, 6 * melt) + (0.04 + 0.12 * swell(x)) * Math.pow(melt, 2.5)
      return [s * (x + nx * out), y, z + nz * out]
    }
    for (let i = 0; i + 1 < soft.length; i++)
      for (let k = 0; k < rows; k++) {
        const face = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)]
        if (s < 0) face.reverse()
        f.use('gypsum', render, 0.94 + 0.06 * (k / rows))
        f.quad(face[0], face[1], face[2], face[3])
      }
  }
}
// The walls were set up from cast blocks, and their joints show as fine lines.
function joints(f: Form, s: number) {
  const X = r.door.x
  f.use('gypsum', white, 0.62)
  const line = (a: number, b: number, y: number, z: number) => {
    const [l, e] = s > 0 ? [a, b] : [-b, -a]
    f.quad([l, y, z], [e, y, z], [e, y + 0.006, z], [l, y + 0.006, z])
  }
  for (let y = 1.42; y < 6.2; y += 0.64) {
    const open = y < r.door.head ? r.door.half : r.upper.half
    line(X + 0.87, half, y, 0.003)
    if (y < 2.2 || y > r.balcony.floor) {
      line(X - 0.85, X - open - 0.01, y, -0.107)
      line(X + open + 0.01, X + 0.85, y, -0.107)
    }
  }
  for (const y of [1.42, 2.06]) {
    const free = [0, ...bays.filter((x) => x > 0.1), r.middle + r.small.wide / 2 + 0.02]
    for (let i = 1; i < free.length; i++)
      line(free[i - 1] + r.small.wide / 2 + 0.02, free[i] - r.small.wide / 2 - 0.02, y, proud + 0.003)
  }
}
// Half the plan of the balcony: a straight front, then a slant to the wall.
const reach = (t: number) => {
  const a = Math.abs(t)
  const u = Math.max(0, Math.min(1, (a - 0.36) / 0.64))
  const soft = u < 0.12 ? (u * u) / 0.24 : u - 0.06
  return r.balcony.out * (1 - 0.92 * soft)
}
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
      f.use('gypsum', white, 0.93 + 0.07 * (k / rows))
      f.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1))
    }
    const lip = (j: number, up: number, out: number): XYZ => {
      const t = (2 * j) / n - 1
      return [X + t * (h + out), floor - 0.1 + up, -0.1 + reach(t) + 0.02 + out]
    }
    f.use('gypsum', white, 1.04)
    f.quad(at(i, rows), at(i + 1, rows), lip(i + 1, 0.0, 0.03), lip(i, 0.0, 0.03))
    f.quad(lip(i, 0, 0.03), lip(i + 1, 0, 0.03), lip(i + 1, 0.075, 0.03), lip(i, 0.075, 0.03))
    f.quad(lip(i, 0.075, 0.03), lip(i + 1, 0.075, 0.03), lip(i + 1, 0.09, 0.01), lip(i, 0.09, 0.01))
    const [a, b] = [lip(i, 0.09, 0.01), lip(i + 1, 0.09, 0.01)]
    f.quad(a, b, [b[0], b[1], -0.12], [a[0], a[1], -0.12])
  }
}
// Cast railing of the house of Guimard's own patterns: slim level bars between posts, on each
// slanting side a tall stem with four flowers, and beside the middle a flowering post that
// holds five hanging swags (A47117S). The middle itself is read on the square plate.
function railing(f: Form, X: number) {
  const { floor, rail, half: h } = r.balcony
  const low = floor + 0.05
  const up = (t: number) => low + (rail - low) * t
  const bars = [0.085, 0.22, 0.365, 0.51, 0.6, 0.8, 0.835]
  const spot = (u: number): P => [u, -0.1 + reach(u / (h + 0.02)) - 0.05]
  const flower = (x: number, y: number, z: number, q: number) => {
    f.at(x, y, z, 0, () => {
      knob(f, q * 0.8)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 2 * Math.PI
        f.at(q * 0.8 * Math.cos(a), q * 0.8 * Math.sin(a), 0.004, 0, () => knob(f, q * 0.62))
      }
    })
  }
  f.use('metal', ink)
  for (const s of both) {
    const at = (u: number, y: number, out = 0): XYZ => {
      const [x, z] = spot(u)
      return [X + s * x, y, z + out]
    }
    const rung = (a: number, b: number, y: number, q: number) =>
      f.tube(
        [0, 0.25, 0.5, 0.75, 1].map((t) => at(a + (b - a) * t, y)),
        q,
        5,
      )
    const post = (u: number, w: number, from = floor) => f.bar(at(u, from), at(u, rail), w, w)
    // From the wall: a narrow panel, the stem with flowers, the corner, a slim panel.
    const [wall, twin, corner, slim, stem, middle] = [0.81, 0.63, 0.35, 0.27, 0.13, 0.035]
    post(wall, 0.026)
    for (const o of [-0.017, 0.017]) post(twin + o, 0.02)
    for (const o of [-0.015, 0.018]) post(corner + o, 0.022)
    post(slim, 0.026)
    for (const o of [0.012, 0.045]) post(middle + o - 0.012, 0.018)
    for (const t of bars) {
      rung(wall, twin, up(t), 0.0075)
      rung(twin, corner, up(t), 0.0075)
      rung(corner, slim, up(t), 0.0075)
    }
    for (const [u, half] of [
      [(wall + twin) / 2, 0],
      [(twin + corner) / 2 - 0.075, 0],
      [(twin + corner) / 2 + 0.075, 0],
      [(slim + stem) / 2 + 0.02, 0.02],
    ]) {
      f.bar(at(u, up(0.1 + half)), at(u, up(0.4 + half)), 0.012)
      flower(...at(u, up(0.42 + half), 0.004), 0.017)
      f.at(...at(u, up(0.09 + half)), 0, () => knob(f, 0.016))
    }
    {
      const u = (twin + corner) / 2
      f.tube([at(u, up(0.02)), at(u, up(0.3)), at(u, up(0.56))], (t) => 0.013 + 0.004 * t, 7)
      f.at(...at(u, up(0.02)), 0, () => knob(f, 0.018))
      for (const t of both) {
        f.tube([at(u, up(0.52)), at(u + t * 0.012, up(0.66)), at(u + t * 0.05, up(0.8))], 0.013, 6)
        f.tube([at(u, up(0.5)), at(u + t * 0.02, up(0.55)), at(u + t * 0.045, up(0.6))], 0.011, 6)
        flower(...at(u + t * 0.05, up(0.82), 0.012), 0.034)
        flower(...at(u + t * 0.047, up(0.61), 0.012), 0.029)
      }
    }
    // The flowering post with its swags.
    f.tube(
      [0, 0.2, 0.45, 0.62, 0.8, 0.93].map((t) => at(stem - 0.03 * Math.sin(t * 3), up(t), 0.02)),
      (t) => 0.014 + 0.012 * t,
      8,
    )
    for (const [t, q] of [
      [0.9, 0.034],
      [0.82, 0.042],
      [0.72, 0.034],
      [0.6, 0.03],
      [0.46, 0.028],
      [0.03, 0.022],
    ])
      flower(...at(stem - 0.03 * Math.sin(t * 3) + 0.01, up(t), 0.034), q)
    for (const t of [0.62, 0.53, 0.4, 0.27])
      f.tube(
        Array.from({ length: 11 }, (_, k): XYZ => {
          const v = k / 10
          const sag = 0.16 * 4 * v * (1 - v) * (1 - 0.35 * v)
          return at(slim + (stem - slim) * v, up(t + 0.12 * v * v - sag * 0.75), 0.02 * v)
        }),
        0.0095,
        6,
      )
    rung(slim, middle, up(0.085), 0.0075)
    for (const t of bars.slice(0, 5)) rung(stem, middle, up(t), 0.007)
    // Leaves along the band under the rail.
    for (let i = 0; i < 5; i++) {
      const u = slim - 0.03 * i
      flower(...at(u, up(0.845 + 0.02 * Math.sin(i * 2)), 0.008), 0.015)
    }
    // Feet of the posts and the two rails.
    f.tube(
      Array.from({ length: 21 }, (_, k) => at(wall * (1 - k / 20), rail)),
      0.017,
      8,
    )
    f.tube(
      Array.from({ length: 21 }, (_, k) => at(wall * (1 - k / 20), low)),
      0.012,
      6,
    )
  }
}
// Oak doors under an arched board. The right pair stands open, folded back against the wall
// of the lobby, and its board says MAIRIE (A47117S).
function doors(f: Form, X: number, s: number, g: Gap) {
  const z = -0.4
  const w = r.door.half
  const wood = 0x8a6f50
  const board = 2.13
  const leaf = (dir: number) => {
    // One leaf, hinged on x = 0, reaching to dir * w.
    f.use('oak', wood, f.vary(0.05))
    const l = (u: number) => dir * u
    const [y, tall] = [sole + 0.01, board - sole - 0.02]
    f.board([0, 1, 0], () => f.box(l(w / 2), y, 0, w - 0.012, tall, 0.04, 0.004))
    for (const u of [0.05, w - 0.05])
      f.board([0, 1, 0], () => f.box(l(u), y, 0.028, 0.085, tall, 0.02, 0.006))
    f.board([1, 0, 0], () => f.box(l(w / 2), y, 0.028, w - 0.19, 0.16, 0.02, 0.006))
    f.use('oak', wood, 0.92)
    f.board([1, 0.3, 0], () => f.bar([l(0.08), 1.92, 0.028], [l(w - 0.06), 1.77, 0.028], 0.02, 0.09))
    f.use('metal', 0x7c6a44)
    f.at(l(w - 0.06), 1.05, 0.05, 0, () => knob(f, 0.026))
  }
  const open = s > 0
  for (const t of both) f.at(X + t * w, 0, z - (open ? 0.05 : 0), open ? t * 172 : 0, () => leaf(-t))
  f.use('oak', 0xa98a63)
  f.board([1, 0, 0], () =>
    f.slab(
      [
        [X - w, board],
        [X + w, board],
        ...Array.from({ length: 17 }, (_, i): [number, number] => {
          const x = X + w * (1 - i / 8)
          return [x, g.head(x)]
        }),
      ],
      z + 0.01,
      0.03,
      [],
      true,
    ),
  )
  if (open) {
    lobby(f, X, z - 0.06)
    f.use('metal', 0x3a2f28)
    letters(f, 'MAIRIE', X, board + 0.055, z + 0.043, 0.56, 0.125, 0.017, 0.003)
  }
}
// What the open door shows: a plain lobby before the room for small exhibits, which had no
// photograph. Inferred, and shut off by a second door.
function lobby(f: Form, X: number, z: number) {
  const [l, e, b, t, d] = [X - 0.95, X + 0.95, sole, 2.5, z - 1.75]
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
// where the feet of the wings take over.
const plinth = 2.62
function foot(f: Form) {
  const wall: Skin = { f, curve: () => proud, tone: worn(5, 0) }
  skin(wall, 'gypsum', render, gap(-plinth, plinth, 0, 0.78), [], 0.02)
  f.use('gypsum', render, 1.06)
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
