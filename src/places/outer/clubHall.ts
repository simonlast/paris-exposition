import type { Form, XYZ } from '../cours/form.ts'
import type { P } from './alsace.ts'
import { along, darkIron, flat, hexagon, light, segment, door } from './club.ts'
import {
  chairs,
  floor,
  gate,
  gruber as window,
  hexApothem,
  landing,
  lining,
  pierHalf,
  salon,
  type Point,
} from './clubPlan.ts'
import { plate } from './espagneTile.ts'

// Inside the club: a white marble floor, dark walls, a drum with eighteen leaded panels and a
// pale vault seen through a lens. Read from plate 35 of La Construction moderne (link only),
// the plan printed there and A47655S, which shows Gruber's window in the round salon.
const wall = 0x716f6a,
  dark = 0x39393a
const ceiling = 4.95
export const windowLine = (grow = 0): P[] => {
  const { half, sill, side, head, top } = window
  const [w, b, s, t, k] = [
    half + grow,
    sill - grow,
    sill + side + grow * 0.4,
    sill + head + grow,
    top + grow * 0.6,
  ]
  return [
    [w, b],
    [w, s],
    [k, t],
    [-k, t],
    [-w, s],
    [-w, b],
  ]
}
export const windowWall = (r: number): readonly [Point, Point] => {
  const p = (d: number): Point => {
    const a = ((window.at + d) * Math.PI) / 180
    return [salon.x + r * Math.sin(a), salon.z - r * Math.cos(a)]
  }
  return [p(27), p(-27)]
}
// A wall seen from inside. The frame faces out, so the room lies behind it.
const within = (f: Form, p: Point, q: Point, fn: (long: number) => void) =>
  along(f, p, q, (long) => f.at(0, 0, 0, 180, () => fn(long)))
// Gruber's window, and what is open in the wall from p to q.
const lights = (p: Point) => Math.abs(p[0] - lining[9][0]) < 1e-6 && Math.abs(p[1] - lining[9][1]) < 1e-6
function opening(p: Point, q: Point, long: number, grow = 0): P[] | undefined {
  const low = floor + 0.001 - grow
  if (q[1] > 4.8 && p[1] > 4.8 && long > 3.5)
    return segment(door.half + grow, low, door.spring, door.crown + grow)
  const half = landing.half + grow
  if (p[0] === -5.1 && q[0] === -7.52)
    return [
      [-half, low],
      [half, low],
      [half, 3.1 + grow],
      [-half, 3.1 + grow],
    ]
  return lights(p) ? windowLine(grow) : undefined
}
const n6 = 6
const lap = 0.004
const next = (i: number, step: number) => {
  const count = lining.length
  let k = (i + step + count) % count
  while (Math.hypot(lining[k][0] - lining[i][0], lining[k][1] - lining[i][1]) < 0.02)
    k = (k + step + count) % count
  return lining[k]
}
const out = (p: Point, q: Point): Point => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1])
  return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]
}
// The corners of the lining moved out by d, with the walls still parallel.
const grown = (d: number) =>
  lining.map((p, i): Point => {
    const [a, b] = [out(next(i, -1), p), out(p, next(i, 1))]
    const k = d / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1])
    return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k]
  })
export function hallForm(f: Form) {
  const ring = hexagon(hexApothem)
  const way = entry(f)
  f.use('stone', 0xd9d6cd)
  // Floor, walls and ceiling run a little into each other, so no joint shows light.
  const wide = grown(0.02)
  flat(f, wide, floor, [way])
  paving(f)
  f.use('plaster', dark)
  flat(f, wide, ceiling, [ring], true)
  lining.forEach((p, i) => {
    const q = lining[(i + 1) % lining.length]
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.02) return
    within(f, p, q, (long) => {
      const [l, r] = [-long / 2 - lap, long / 2 + lap]
      const face: P[] = [
        [l, floor - lap],
        [r, floor - lap],
        [r, ceiling + lap],
        [l, ceiling + lap],
      ]
      const isWindow = lights(p)
      const hole = opening(p, q, long)
      f.use('plaster', isWindow || (p[0] > 5 && p[1] < 0) ? 0x605e59 : wall)
      plate(f, face, 0, 0, hole ? [hole] : [])
      if (isWindow) {
        f.use('metal', darkIron)
        plate(f, windowLine(0.05), -0.04, 0.05, [windowLine()])
        radiator(f)
      }
      f.use('stone', 0x6d6a64)
      if (!hole || isWindow) f.box(0, floor, 0.015, long, 0.16, 0.03, 0.004)
    })
  })
  core(f)
  // Six piers with an arch between each pair.
  const w = hexApothem * Math.tan(Math.PI / 6)
  for (let i = 0; i < n6; i++)
    f.at(0, 0, 0, 60 * i, () =>
      f.at(0, 0, hexApothem, 180, () => {
        const arch = segment(pierHalf, floor, 3.05, 4.35)
        f.use('plaster', 0x7d7a73)
        f.slab(
          [...arch, [-w, floor], [-w, ceiling], [w, ceiling], [w, floor]].map(([x, y]) => [x, y]),
          -0.55,
          0.55,
          [],
          true,
        )
        // Over the ceiling the wall thins, inside the face of the tower.
        f.box(0, ceiling, -0.1, 2 * w + 0.22, 0.8, 0.2)
        f.use('stucco', 0xb4b0a6)
        const wide = segment(pierHalf + 0.12, floor, 3.05, 4.47)
        f.slab(
          [...wide, ...[...arch].reverse()].map(([x, y]) => [x, y]),
          0,
          0.025,
        )
      }),
    )
  drum(f, ring)
  for (const c of chairs) chair(f, c.u, c.w)
}
// What fills the walls between the lining and the roughcast, and the ceiling under the roof.
// No one sees it. Without it the shadow map, coarser than a board, lets sun through at every
// joint of the lining. Its inner faces stand deep in the wall, because the map keeps only
// faces turned from the sun and forgives a hand's breadth.
function core(f: Form) {
  const near = 0.18,
    far = 0.2
  const count = lining.length
  const [inner, outer] = [grown(near), grown(far)]
  // Nearly black: the joints of wall faces open by a hair, and what shows there must not shine.
  f.use('plaster', 0x060606)
  lining.forEach((p, i) => {
    const j = (i + 1) % count,
      q = lining[j]
    const long = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (long < 0.02) return
    const [ux, uz] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]
    const at = (v: Point) => (v[0] - (p[0] + q[0]) / 2) * ux + (v[1] - (p[1] + q[1]) / 2) * uz
    const hole = opening(p, q, long, 0.04)
    const face = (l: number, r: number): P[] => [
      [l, floor - 0.2],
      [r, floor - 0.2],
      [r, ceiling + far],
      [l, ceiling + far],
    ]
    along(f, p, q, () => plate(f, face(at(outer[i]), at(outer[j])), far, 0, hole ? [hole] : []))
    within(f, p, q, () => plate(f, face(-at(inner[j]), -at(inner[i])), -near, 0, hole ? [hole] : []))
  })
  const ring = hexagon(hexApothem + 0.1)
  flat(f, outer, ceiling + far, [ring])
  flat(f, outer, ceiling + near, [ring], true)
}
// The landing inside the court door and the steps up from it, sunk in the floor of the hall.
function entry(f: Form): Point[] {
  const { half, foot, inner, tread } = landing,
    front = -0.56,
    back = inner - tread,
    mid = (foot + floor) / 2
  along(f, gate.p, gate.q, () => {
    f.use('stone', 0xb9b5ab)
    const level = (y: number, a: number, b: number) =>
      f.quad([-half, y, b], [half, y, b], [half, y, a], [-half, y, a])
    const riser = (z: number, low: number, high: number) =>
      f.quad([-half, low, z], [half, low, z], [half, high, z], [-half, high, z])
    level(foot, inner, -0.4)
    riser(inner, foot, mid)
    level(mid, back, inner)
    riser(back, mid, floor)
    for (const s of [-1, 1]) {
      const side: XYZ[] = [
        [s * half, foot, front],
        [s * half, foot, back],
        [s * half, floor, back],
        [s * half, floor, front],
      ]
      f.quad(...((s > 0 ? side.reverse() : side) as [XYZ, XYZ, XYZ, XYZ]))
    }
    // A mat of brown coir before the leaves (plate 35).
    f.use('cloth', 0x4a4034)
    f.box(0, foot, -1.0, 1.35, 0.012, 0.6, 0.004)
  })
  const [ax, az] = gate.p,
    [bx, bz] = gate.q
  const long = Math.hypot(bx - ax, bz - az),
    [ux, uz] = [(bx - ax) / long, (bz - az) / long]
  const p = (u: number, w: number): Point => [
    (ax + bx) / 2 + u * ux - w * uz,
    (az + bz) / 2 + u * uz + w * ux,
  ]
  return [p(-half, front - 0.002), p(half, front - 0.002), p(half, back), p(-half, back)]
}
// The round drum over the arches: a fluted band, three hanging panels of leaded glass before
// each window, and stepped rings that close in on a white cap (plate 35).
const wheel = 4.52,
  foot = ceiling + 0.72,
  sides = 144
const around = (r: number, i: number): [number, number] => [
  r * Math.sin((i * 2 * Math.PI) / sides),
  r * Math.cos((i * 2 * Math.PI) / sides),
]
function drum(f: Form, ring: Point[]) {
  const loop = (r: number) => Array.from({ length: 72 }, (_, i): Point => around(r, 2 * i))
  // A wall seen from the middle, and a ring seen from below.
  const band = (r: number, y: number, R: number, Y: number, open?: (i: number) => boolean) => {
    for (let i = 0; i < sides; i++) {
      if (open?.(i)) continue
      const [a, b] = [around(r, i), around(r, i + 1)],
        [c, d] = [around(R, i + 1), around(R, i)]
      const [p, q]: XYZ[] = [
          [a[0], y, a[1]],
          [b[0], y, b[1]],
        ],
        [t, u]: XYZ[] = [
          [c[0], Y, c[1]],
          [d[0], Y, d[1]],
        ]
      f.tri(q, p, u)
      f.tri(q, u, t)
    }
  }
  f.use('plaster', dark)
  flat(f, ring, foot, [loop(wheel)], true)
  // Sun between the drum and the windows of the tower must not reach past its edge.
  flat(f, hexagon(hexApothem + 0.24), foot + 0.18, [loop(wheel + 0.02)])
  flat(f, hexagon(hexApothem + 0.24), foot + 0.03, [loop(wheel + 0.02)], true)
  // The windows stand behind the panels, a sixth of the round each.
  const sill = light.low - 0.05,
    lintel = light.high + 0.04
  const before = (i: number) => Math.abs(((((i + 0.5) % 24) + 24) % 24) - 12) > 12 - 8
  band(wheel, foot, wheel, sill)
  band(wheel, sill, wheel, lintel, before)
  band(wheel, lintel, wheel, 8.1)
  f.use('plaster', 0x5b5a59)
  const slats = 168
  for (let i = 0; i < slats; i++) {
    const a = (i * 360) / slats
    f.at(
      wheel * Math.sin((a * Math.PI) / 180) * 0.994,
      foot + 0.02,
      wheel * Math.cos((a * Math.PI) / 180) * 0.994,
      -a,
      () => f.box(0, 0, 0, 0.145, 0.36, 0.05, 0.007),
    )
  }
  let r = wheel
  for (let k = 0; k < 7; k++) {
    f.use('plaster', k % 2 ? 0x57565a : 0x444347)
    const y = 7.72 + k * 0.045
    band(r, y, r - 0.115, y)
    r -= 0.115
    band(r, y, r, y + 0.045)
  }
  // The white cap, pale enough to look like sky.
  f.use('plaster', 0xe2dfd4)
  const cap = 10
  for (let k = 0; k < cap; k++) {
    const [a, b] = [k / cap, (k + 1) / cap].map((t) => (t * Math.PI) / 2)
    band(
      r * Math.cos(a),
      8.03 + 0.72 * Math.sin(a),
      Math.max(0.001, r * Math.cos(b)),
      8.03 + 0.72 * Math.sin(b),
    )
  }
  // Leads and hooks of the panels; their glass is a picture, see clubGarden.ts.
  each((bearing, line) =>
    f.at(0, 0, 0, bearing, () => {
      f.use('metal', 0x22252a)
      for (let i = 0; i < line.length; i++) f.tube([line[i], line[(i + 1) % line.length]], 0.011, 5)
      for (const p of [line[2], line[3]]) f.tube([p, [p[0], p[1] + 0.03, -wheel + 0.02]], 0.006, 4)
    }),
  )
}
// Every panel hangs a little forward at its foot. Its corners stand in the frame of its own
// bearing: foot, right, top right, top left, left.
function each(fn: (bearing: number, line: XYZ[]) => void) {
  const [low, high] = [light.low - 0.02, light.high + 0.02]
  const p = (x: number, y: number): XYZ => [x, y, -wheel + 0.1 + 0.16 * ((high - y) / (high - low))]
  for (let i = 0; i < 6; i++)
    for (const k of [-1, 0, 1])
      fn(60 * i + 14.6 * k, [
        p(0, low),
        p(0.37, low + 0.2),
        p(0.45, high),
        p(-0.45, high),
        p(-0.37, low + 0.2),
      ])
}
export function drumPanels() {
  const points: number[] = [],
    uv: number[] = [],
    index: number[] = []
  each((bearing, line) => {
    const a = (bearing * Math.PI) / 180
    for (const back of [0, 0.01]) {
      const at = points.length / 3
      for (const [x, y, z] of line) {
        points.push(
          x * Math.cos(a) - (z - back) * Math.sin(a),
          y,
          x * Math.sin(a) + (z - back) * Math.cos(a),
        )
        uv.push(0.5 + x / 0.9, (y - line[0][1]) / (line[2][1] - line[0][1]))
      }
      for (const t of [
        [0, 1, 2],
        [0, 2, 3],
        [0, 3, 4],
      ])
        index.push(...(back ? t.reverse() : t).map((k) => at + k))
    }
  })
  return { points, uv, index }
}
// A plain oak chair with a tall ladder back (plate 35).
function chair(f: Form, u: number, w: number) {
  along(f, gate.p, gate.q, () =>
    f.at(u, floor, w, 180, () => {
      f.use('oak', 0x5a4531, f.vary(0.08))
      for (const s of [-1, 1]) {
        f.box(s * 0.18, 0, 0.17, 0.036, 0.45, 0.036, 0.004)
        f.box(s * 0.18, 0, -0.17, 0.036, 0.94, 0.036, 0.004)
        f.box(s * 0.18, 0.2, 0, 0.022, 0.03, 0.32, 0.003)
      }
      f.box(0, 0.24, 0.17, 0.34, 0.03, 0.022, 0.003)
      f.box(0, 0.41, 0, 0.4, 0.045, 0.4, 0.006)
      for (const y of [0.58, 0.86]) f.box(0, y, -0.17, 0.34, 0.07, 0.022, 0.004)
      f.box(0, 0.65, -0.17, 0.13, 0.21, 0.016, 0.003)
    }),
  )
}
// Marble slabs run out from the middle of the hall in lines of thin grey joints.
function paving(f: Form) {
  f.use('stone', 0x8e8b84)
  for (let i = 0; i < 6; i++)
    f.at(0, floor, 0, 60 * i, () => {
      for (const z of [1.2, 2.2, 3.2, 4.2]) {
        const e = z * Math.tan(Math.PI / 6)
        f.box(0, -0.004, z, 2 * e, 0.0055, 0.012)
      }
      for (let x = -2.1; x < 2.2; x += 0.7) {
        const from = Math.max(1.2, Math.abs(x) / Math.tan(Math.PI / 6))
        f.box(x, -0.004, (from + 4.7) / 2, 0.01, 0.0055, 4.7 - from)
      }
    })
}
// Wrought iron radiator cover by Subes, with two stools of the same bars.
function radiator(f: Form) {
  const w = 0.7,
    z = 0.32
  f.use('metal', 0x3a3630)
  const bar = (x: number, d: number) =>
    f.tube(
      [
        [x, floor + 0.09, d],
        [x, floor + 1.0, d],
      ],
      0.011,
      6,
    )
  const n = 40
  for (let i = 0; i <= n; i++) {
    const x = -w + (2 * w * i) / n
    const scroll = Math.abs(Math.abs(x) - 0.42) < 0.1
    const d = z + 0.05 - 0.22 * Math.max(0, (Math.abs(x) - 0.55) / 0.15) ** 2
    if (!scroll) bar(x, d)
    else if (i % 2)
      for (let y = 0.16; y < 0.96; y += 0.1)
        f.lathe(
          x,
          d,
          [
            [floor + y, 0.004],
            [floor + y + 0.03, 0.03],
            [floor + y + 0.07, 0.03],
            [floor + y + 0.09, 0.004],
          ],
          8,
        )
  }
  f.box(0, floor + 1.0, z / 2 + 0.05, 2 * w + 0.06, 0.035, z + 0.06, 0.008)
  f.box(0, floor + 0.06, z / 2 + 0.05, 2 * w, 0.035, z, 0.008)
  f.use('cloth', 0x6b2f24)
  for (const s of [-1, 1])
    f.at(s * 1.45, floor, 0.42, 0, () => {
      f.use('cloth', 0x6b2f24)
      const sag = (t: number) => 0.44 + 0.07 * (2 * t - 1) ** 2
      for (let k = 0; k < 8; k++) {
        const [a, b] = [k / 8, (k + 1) / 8]
        const at = (t: number, q: number): XYZ => [-0.24 + 0.48 * t, sag(t), q]
        f.quad(at(a, 0.18), at(b, 0.18), at(b, -0.18), at(a, -0.18))
      }
      f.use('metal', 0x3a3630)
      for (const q of [-0.18, 0.18])
        for (const e of [-1, 1])
          f.tube(
            [
              [-e * 0.24, 0.51, q],
              [e * 0.1, 0.2, q],
              [e * 0.24, 0.1, q],
              [e * 0.24, 0.015, q],
              [e * 0.14, 0.03, q],
            ],
            0.014,
            6,
          )
    })
}
