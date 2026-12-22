import type { Form, XYZ } from '../cours/form.ts'
import type { P } from './alsace.ts'
import { along, darkIron, flat, hexagon, light, lozenge, segment, tower, door } from './club.ts'
import { floor, gruber as window, salon, type Point } from './clubPlan.ts'
import { plate } from './espagneTile.ts'

// Inside the club: a white marble floor, dark walls, a drum with eighteen leaded panels and a
// pale vault seen through a lens. Read from plate 35 of La Construction moderne (link only),
// the plan printed there and A47655S, which shows Gruber's window in the round salon.
const wall = 0x716f6a,
  dark = 0x39393a
const ceiling = 4.95
export const windowLine = (grow = 0): P[] => {
  const { half, sill, side, head, top } = window
  const [w, b, s, t, k] = [half + grow, sill - grow, sill + side + grow * 0.4, sill + head + grow, top + grow * 0.6]
  return [[w, b], [w, s], [k, t], [-k, t], [-w, s], [-w, b]]
}
export const windowWall = (r: number): readonly [Point, Point] => {
  const p = (d: number): Point => {
    const a = ((window.at + d) * Math.PI) / 180
    return [salon.x + r * Math.sin(a), salon.z - r * Math.cos(a)]
  }
  return [p(27), p(-27)]
}
const arcOf = (r: number, from: number, to: number, n: number): Point[] =>
  Array.from({ length: n + 1 }, (_, i): Point => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [salon.x + r * Math.sin(a), salon.z - r * Math.cos(a)]
  })
const mirror = (line: readonly Point[]) => [...line].reverse().map(([x, z]): Point => [-x, z])
const side: Point[] = [[6.77, 7.27], [7.05, 7.0], [7.15, 3.4], [8.3, 1.9], [8.15, -0.7]]
export const lining: Point[] = [
  ...side,
  ...arcOf(2.72, 112, window.at + 27, 4),
  ...arcOf(2.72, window.at - 27, -8, 7),
  [3.3, -7.3], [3.3, -9.3], [2.45, -9.5], [2.45, -11.7], [1.3, -13], [-1.3, -13], [-2.45, -11.7], [-2.45, -9.5], [-3.3, -9.3], [-3.3, -7.3],
  [-5.1, -5.44], [-7.52, -1.04],
  ...mirror(side).slice(1),
  [-3.12, 4.84], [3.12, 4.84],
]
// A wall seen from inside. The frame faces out, so the room lies behind it.
const within = (f: Form, p: Point, q: Point, fn: (long: number) => void) =>
  along(f, p, q, (long) => f.at(0, 0, 0, 180, () => fn(long)))
const n6 = 6
export function hallForm(f: Form) {
  const { apothem } = tower
  const ring = hexagon(apothem - 0.28)
  f.use('stone', 0xd9d6cd)
  flat(f, lining, floor)
  paving(f)
  f.use('plaster', dark)
  flat(f, lining, ceiling, [ring], true)
  lining.forEach((p, i) => {
    const q = lining[(i + 1) % lining.length]
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.02) return
    within(f, p, q, (long) => {
      const [l, r] = [-long / 2, long / 2]
      const face: P[] = [[l, floor], [r, floor], [r, ceiling], [l, ceiling]]
      const isDoor = q[1] > 4.8 && p[1] > 4.8 && long > 3.5
      const isGate = p[0] === -5.1 && q[0] === -7.52
      const isWindow = Math.abs(p[0] - lining[9][0]) < 1e-6 && Math.abs(p[1] - lining[9][1]) < 1e-6
      const hole = isDoor
        ? segment(door.half, floor + 0.001, door.spring, door.crown)
        : isGate
          ? ([[-1.5, floor + 0.001], [1.5, floor + 0.001], [1.5, 3], [-1.5, 3]] as P[])
          : isWindow
            ? windowLine()
            : undefined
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
  // Six piers with an arch between each pair.
  for (let i = 0; i < n6; i++)
    f.at(0, 0, 0, 60 * i, () =>
      f.at(0, 0, apothem - 0.28, 180, () => {
        const w = (apothem - 0.28) * Math.tan(Math.PI / 6),
          arch = segment(1.74, floor, 3.05, 4.35)
        f.use('plaster', 0x7d7a73)
        f.slab([...arch, [-w, floor], [-w, ceiling], [w, ceiling], [w, floor]].map(([x, y]) => [x, y]), -0.55, 0.55, [], true)
        // Over the ceiling the wall thins, inside the face of the tower.
        f.box(0, ceiling, -0.1, 2 * w, 1.1, 0.2)
        f.use('stucco', 0xb4b0a6)
        const wide = segment(1.86, floor, 3.05, 4.47)
        f.slab([...wide, ...[...arch].reverse()].map(([x, y]) => [x, y]), 0, 0.025)
        drum(f, w)
      }),
    )
}
// The drum over the arches: a fluted band, three hanging panels of leaded glass a side, and
// stepped rings that close in on the lens.
function drum(f: Form, w: number) {
  const base = ceiling + 1.1
  f.use('plaster', 0x5b5a59)
  const slats = 26
  for (let i = 0; i < slats; i++) f.box(-w + ((i + 0.5) * 2 * w) / slats, base - 0.34, 0.03, (2 * w) / slats - 0.02, 0.32, 0.05, 0.006)
  f.use('plaster', dark)
  plate(f, [[-w, base], [w, base], [w, 8.1], [-w, 8.1]], 0, 0, [lozenge()])
  // Daylight comes through the outer windows behind the panels.
  for (const x of [-1.18, 0, 1.18]) panel(f, x)
  const steps = 5
  for (let k = 0; k < steps; k++) {
    const [d, e] = [0.35 + k * 0.17, 0.35 + (k + 1) * 0.17],
      y = 7.72 + k * 0.05
    f.use('plaster', k % 2 ? 0x57565a : 0x444347)
    const s = (z: number) => w - z * Math.tan(Math.PI / 6)
    f.quad([-s(d), y, d], [s(d), y, d], [s(e), y, e], [-s(e), y, e])
    f.quad([-s(d), y - 0.05, d], [s(d), y - 0.05, d], [s(d), y, d], [-s(d), y, d])
  }
  f.use('plaster', 0xd9d5c8)
  const s = (z: number) => w - z * Math.tan(Math.PI / 6)
  const m = 1.2,
    c = tower.apothem - 0.28
  f.quad([-s(m), 7.97, m], [s(m), 7.97, m], [s(2.9), 8.55, 2.9], [-s(2.9), 8.55, 2.9])
  f.tri([-s(2.9), 8.55, 2.9], [s(2.9), 8.55, 2.9], [0, 8.72, c])
}
function panel(f: Form, x: number) {
  const [b, t, h] = [light.low - 0.12, light.high + 0.1, 0.44]
  f.at(x, b, 0.12, 0, () => {
    const high = t - b
    const line: P[] = [[h * 0.78, 0.16], [h, high], [-h, high], [-h * 0.78, 0.16], [0, 0]]
    f.use('plaster', 0xb9b5a6)
    f.slab(line.map(([x, y]) => [x, y]), -0.012, 0.012)
    f.use('metal', 0x22252a)
    for (let i = 0; i < line.length; i++) {
      const [p, q] = [line[i], line[(i + 1) % line.length]]
      f.tube([[p[0], p[1], 0], [q[0], q[1], 0]], 0.013, 5)
    }
    for (let k = 1; k < 6; k++) {
      const y = (high * k) / 6 + 0.14,
        e = h * (0.78 + (0.22 * k) / 6)
      f.tube([[-e, y + 0.07, 0.003], [0, y - 0.13, 0.003], [e, y + 0.07, 0.003]], k % 2 ? 0.02 : 0.009, 5)
    }
    for (const u of [-0.5, 0, 0.5]) f.tube([[u * h * 0.8, 0.1, 0.002], [u * h, high, 0.002]], 0.006, 4)
  }, 0.1)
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
  const bar = (x: number, d: number) => f.tube([[x, floor + 0.09, d], [x, floor + 1.0, d]], 0.011, 6)
  const n = 40
  for (let i = 0; i <= n; i++) {
    const x = -w + (2 * w * i) / n
    const scroll = Math.abs(Math.abs(x) - 0.42) < 0.1
    const d = z + 0.05 - 0.22 * Math.max(0, (Math.abs(x) - 0.55) / 0.15) ** 2
    if (!scroll) bar(x, d)
    else if (i % 2)
      for (let y = 0.16; y < 0.96; y += 0.1) f.lathe(x, d, [[floor + y, 0.004], [floor + y + 0.03, 0.03], [floor + y + 0.07, 0.03], [floor + y + 0.09, 0.004]], 8)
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
        for (const e of [-1, 1]) f.tube([[-e * 0.24, 0.51, q], [e * 0.1, 0.2, q], [e * 0.24, 0.1, q], [e * 0.24, 0.015, q], [e * 0.14, 0.03, q]], 0.014, 6)
    })
}
