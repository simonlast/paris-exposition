import { Form, letters, raised } from '../cours/form.ts'
import { fabertBands, fabertTitle } from '../../kit/signs/fabert.ts'
import { both, plume, roof, turnstile } from './parts.ts'

// The Porte Université-Fabert, on the rue Fabert. Two towers with timber
// lanterns stand before a round canopy, and the end of the side hall carries
// the title of the fair. Sizes come from A73233X, A48046S and A48047S, whose
// cameras were solved together on the plan. Local x runs south, y up and z
// west to the street. The long walls follow the plan, their details inferred.
export const fabert = {
  tower: 5.395,
  half: 1,
  foot: 1.23,
  awning: 2.25,
  shaft: 11.66,
  lower: 14,
  upper: 16.58,
  canopy: 5.38,
  hall: -4.7,
  back: -53,
  side: 8.35,
}
const white = 0xe9e4d9,
  sunk = 0xdad7ce,
  wood = 0x8a6d60,
  silver = 0xd9d8d0,
  grey = 0x99958d,
  red = 0x6e2a22

// White beads hung close together under a cornice.
function drops(f: Form, l: number, r: number, y: number, z: number, n: number) {
  f.use('plaster', silver)
  for (let i = 0; i < n; i++) {
    const x = l + ((i + 0.5) * (r - l)) / n
    f.lathe(
      x,
      z,
      [
        [y - 0.17, 0],
        [y - 0.14, 0.028],
        [y - 0.1, 0.03],
        [y - 0.06, 0.014],
        [y, 0.014],
      ],
      6,
    )
  }
}

function lantern(f: Form) {
  const { shaft, lower, upper } = fabert
  // Square stage: a stout post at each corner and three between.
  f.use('wood', wood)
  for (const a of [0, 90, 180, 270])
    f.at(0, 0, 0, a, () => {
      f.use('wood', wood, f.vary(0.06))
      f.box(0.86, shaft - 0.3, 0.86, 0.2, 1.9, 0.2, 0.015)
      for (const x of [-0.43, 0, 0.43]) f.box(x, shaft - 0.3, 0.88, 0.13, 1.9, 0.15, 0.012)
      // Architrave with a break at each corner, and a moulded cornice.
      f.use('wood', wood, 0.95)
      f.box(0, 13.18, 0.93, 1.7, 0.56, 0.2, 0.01)
      f.box(0.95, 13.12, 0.95, 0.36, 0.64, 0.36, 0.015)
      f.use('wood', wood, 0.62)
      f.box(0, 13.74, 0.98, 1.9, 0.1, 0.36, 0.02)
      f.box(1.0, 13.76, 1.0, 0.46, 0.12, 0.46, 0.02)
      f.box(0, 13.84, 0.9, 1.9, 0.12, 0.5, 0.02)
      drops(f, -0.76, 0.76, 13.2, 1.06, 11)
      drops(f, 0.79, 1.11, 13.13, 1.15, 3)
      drops(f, -1.11, -0.79, 13.13, 1.15, 3)
      // Three plumes along the edge, a great one at the corner.
      for (const x of [-0.5, 0, 0.5]) plume(f, x, lower - 0.1, 0.92, 0, 0.84, 0.25, 0.1, 18)
      plume(f, 0.92, lower - 0.1, 0.92, -45, 1.7, 0.46, 0.4, 24)
      f.use('metal', 0x4a4a46)
      f.bar([0.5, lower - 0.02, 0.5], [1.12, lower + 0.75, 1.12], 0.018)
      f.use('plaster', 0xa9a699)
      for (const x of [-0.72, -0.25, 0.25, 0.72])
        f.lathe(
          x,
          1.02,
          [
            [13.9, 0.05],
            [13.98, 0.075],
            [14.06, 0.05],
            [14.08, 0],
          ],
          7,
        )
    })
  f.use('wood', wood, 0.5)
  f.box(0, 13.6, 0, 1.9, 0.34, 1.9)
  // Octagonal stage, set on the square one.
  const R = 0.66
  const ring = (r: number, y0: number, y1: number, r1 = r) => {
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * Math.PI) / 4,
        b = ((i + 1.5) * Math.PI) / 4
      const p = (q: number, t: number, y: number) => [q * Math.sin(t), y, q * Math.cos(t)] as const
      f.quad(p(r, a, y0), p(r, b, y0), p(r1, b, y1), p(r1, a, y1))
      f.tri(p(r1, a, y1), p(r1, b, y1), [0, y1, 0])
      f.tri(p(r, b, y0), p(r, a, y0), [0, y0, 0])
    }
  }
  for (let i = 0; i < 8; i++)
    f.at(0, 0, 0, i * 45 + 22.5, () => {
      f.use('wood', wood, f.vary(0.07))
      f.box(0, lower - 0.2, R, 0.13, 2.4, 0.14, 0.012)
    })
  f.use('wood', wood, 0.95)
  ring(0.8, 16.02, 16.3)
  f.use('wood', wood, 0.62)
  ring(0.86, 16.3, 16.42, 0.96)
  ring(0.96, 16.42, 16.52)
  ring(0.9, 16.52, upper, 0.8)
  for (let i = 0; i < 8; i++)
    f.at(0, 0, 0, i * 45, () => {
      drops(f, -0.3, 0.3, 16.04, 0.75, 5)
      // Two rows of plumes round the mast.
      f.at(0, 0, 0, 22.5, () => plume(f, 0, upper - 0.08, 0.78, 0, i % 2 ? 0.95 : 0.72, 0.23, 0.12, 18))
    })
  for (const a of [0, 90, 180, 270])
    f.at(0, 0, 0, a + 45, () => plume(f, 0, upper - 0.08, 0.3, 0, 1.75, 0.32, 0.14, 24))
  f.use('wood', wood, 0.6)
  f.box(0, upper - 0.1, 0, 0.16, 1.5, 0.16, 0.01)
}

function tower(f: Form, s: number) {
  const { half, foot, awning, shaft } = fabert
  f.at(s * fabert.tower, 0, 0, 0, () => {
    f.use('stone', grey)
    f.box(0, 0, 0, 2 * foot + 0.03, 0.43, 2 * foot + 0.03, 0.01)
    f.use('plaster', white)
    f.box(0, 0.43, 0, 2 * foot, awning - 0.43, 2 * foot, 0.015)
    f.box(0, awning + 0.1, 0, 2 * half - 0.18, shaft - awning - 0.1, 2 * half - 0.18)
    // Rounded corner posts rise past a two-step coping.
    for (const i of both)
      for (const j of both) {
        const y1 = shaft + 0.42
        f.box(i * (half - 0.19), awning + 0.05, j * (half - 0.19), 0.38, y1 - awning - 0.2, 0.38, 0.045)
        f.box(i * (half - 0.19), y1 - 0.22, j * (half - 0.19), 0.33, 0.2, 0.33, 0.07)
      }
    for (const a of [0, 90, 180, 270])
      f.at(0, 0, 0, a, () => {
        f.use('plaster', white)
        f.box(0, 11.3, half - 0.1, 1.3, 0.36, 0.2, 0.015)
        f.box(0, 11.16, half - 0.12, 1.3, 0.16, 0.12, 0.01)
        // The roughcast panel is a shade darker between two thin ribs.
        f.use('stone', sunk)
        f.box(0, awning + 0.1, half - 0.1, 0.98, 8.8, 0.04)
        f.use('plaster', white)
        for (const e of both) f.box(e * 0.56, awning + 0.1, half - 0.09, 0.14, 8.85, 0.09, 0.01)
      })
    // Thin slabs over the ticket windows, to the street and to the passage.
    f.use('plaster', white)
    f.box(0, awning, 0.12, 2 * foot + 0.3, 0.11, 2 * foot + 0.3, 0.02)
    f.box(-s * 1.55, awning, 0.1, 1.05, 0.11, 2.4, 0.02)
    f.box(0, awning, 1.3, 2.2, 0.09, 0.75, 0.02)
    ticket(f, 0, foot)
    f.at(0, 0, 0, s * 90 + 180, () => ticket(f, 0, foot))
    lantern(f)
  })
}
// A red-framed window with an arched speaking grille and a white sill.
function ticket(f: Form, x: number, z: number) {
  f.use('glass', 0x191b1a)
  f.box(x, 1.27, z - 0.01, 0.5, 0.66, 0.03)
  f.use('wood', red)
  for (const e of both) f.box(x + e * 0.265, 1.24, z + 0.01, 0.05, 0.72, 0.06)
  f.box(x, 1.92, z + 0.01, 0.58, 0.05, 0.06)
  f.box(x, 1.55, z + 0.01, 0.5, 0.025, 0.04)
  f.use('metal', 0x8c8a80)
  for (let i = -3; i <= 3; i++) f.box(x + i * 0.035, 1.28, z + 0.02, 0.008, 0.2 - 0.012 * i * i, 0.012)
  f.use('plaster', white)
  f.box(x, 1.18, z + 0.08, 0.68, 0.07, 0.24, 0.015)
  f.use('plaster', 0xe4dfcf)
  f.box(x - 0.78, 1.3, z + 0.012, 0.42, 0.3, 0.02)
  f.use('plaster', 0x55504a)
  for (let i = 0; i < 3; i++) f.box(x - 0.78, 1.5 - i * 0.07, z + 0.025, 0.3 - 0.05 * i, 0.02, 0.006)
}

// Half plan of the canopy: a round front that turns back to meet the towers.
const front = (x: number) => {
  const a = Math.abs(x)
  if (a > 4.15) return 0.95
  const round = -1 + Math.sqrt(Math.max(0, 4.3 ** 2 - a * a))
  const t = Math.min(1, Math.max(0, (a - 2.5) / 1.5)),
    k = t * t * (3 - 2 * t)
  return round * (1 - k) + 0.95 * k
}
function canopy(f: Form) {
  const y = fabert.canopy,
    n = 48,
    X = 4.5,
    back = -6.4
  const at = (i: number) => {
    const x = -X + (2 * X * i) / n
    return [x, front(x)] as const
  }
  const band = (y0: number, y1: number, o0: number, o1: number, paint: number) => {
    f.use('plaster', paint)
    for (let i = 0; i < n; i++) {
      const [x, z] = at(i),
        [u, v] = at(i + 1)
      f.quad([x, y0, z + o0], [u, y0, v + o0], [u, y1, v + o1], [x, y1, z + o1])
    }
    for (const s of both) {
      const x = s * X
      const a = [x + s * o0, y0, 0.95 + o0] as const,
        b = [x + s * o0, y0, back] as const,
        c = [x + s * o1, y1, back] as const,
        d = [x + s * o1, y1, 0.95 + o1] as const
      if (s > 0) f.quad(a, b, c, d)
      else f.quad(b, a, d, c)
    }
  }
  band(y - 0.02, y + 0.5, 0, 0, white)
  band(y + 0.5, y + 0.5, 0, 0.04, white)
  band(y + 0.5, y + 0.6, 0.04, 0.05, sunk)
  band(y + 0.6, y + 0.61, 0.05, 0.09, white)
  band(y + 0.61, y + 0.75, 0.09, 0.09, white)
  band(y + 0.75, y + 0.76, 0.09, -0.1, white)
  // Lead roof above and a flat ceiling below.
  for (let i = 0; i < n; i++) {
    const [x, z] = at(i),
      [u, v] = at(i + 1)
    f.use('zinc', 0x8f8c84)
    f.quad([x, y + 0.76, z - 0.08], [u, y + 0.76, v - 0.08], [u, y + 0.86, back], [x, y + 0.86, back])
    f.use('plaster', 0xd9d3c6)
    f.quad([u, y + 0.1, v], [x, y + 0.1, z], [x, y + 0.1, back], [u, y + 0.1, back])
    f.quad([u, y - 0.02, v], [x, y - 0.02, z], [x, y - 0.02, z - 0.14], [u, y - 0.02, v - 0.14])
    f.quad(
      [u, y - 0.02, v - 0.14],
      [x, y - 0.02, z - 0.14],
      [x, y + 0.1, z - 0.14],
      [u, y + 0.1, v - 0.14],
    )
  }
  // Two rings of lamps joined by eight ribs.
  f.at(0, 0, -1.3, 0, () => {
    const hoop = (r: number, lamps: number) => {
      f.use('plaster', 0xe2dccf)
      f.lathe(
        0,
        0,
        [
          [y + 0.1, r - 0.1],
          [y - 0.03, r - 0.07],
          [y - 0.03, r - 0.07],
          [y - 0.03, r + 0.07],
          [y - 0.03, r + 0.07],
          [y + 0.1, r + 0.1],
        ],
        48,
      )
      for (let i = 0; i < lamps; i++) {
        const a = (i * 2 * Math.PI) / lamps
        f.use('metal', 0x39362f)
        f.lathe(
          r * Math.sin(a),
          r * Math.cos(a),
          [
            [y - 0.06, 0.018],
            [y - 0.02, 0.022],
          ],
          6,
        )
        f.use('plaster', 0xf3ecd6)
        f.lathe(
          r * Math.sin(a),
          r * Math.cos(a),
          [
            [y - 0.13, 0],
            [y - 0.115, 0.024],
            [y - 0.085, 0.028],
            [y - 0.06, 0.016],
          ],
          7,
        )
      }
    }
    hoop(3.0, 44)
    hoop(1.62, 26)
    f.use('plaster', 0xe2dccf)
    for (let i = 0; i < 8; i++)
      f.at(0, 0, 0, i * 45 + 22.5, () => {
        f.box(0, y - 0.01, 2.31, 0.17, 0.11, 1.26)
        f.box(0, y - 0.01, i > 1 && i < 6 ? 3.9 : 3.5, 0.17, 0.11, i > 1 && i < 6 ? 1.6 : 0.8)
      })
  })
}

// The raised gable of the hall with the title of the fair.
function title(f: Form) {
  const z = fabert.hall
  f.use('plaster', white)
  const arc = (l: number, r: number, y: (x: number) => number, n: number) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const x = l + ((r - l) * i) / n
      return [x, y(x)]
    })
  const crown = arc(4.12, -4.12, (x) => 10.12 - 0.031 * x * x, 16)
  const gable = [[-4.12, 6.4], [4.12, 6.4], ...crown]
  f.slab(gable, z - 0.7, 0.705, [], true)
  for (const s of both) {
    const low = arc(4.12, 8, (x) => 8.1 + 0.95 * ((8 - x) / 3.88) ** 1.6, 10)
    f.slab(
      [[s * 4.12, 6.4], [s * 8, 6.4], ...low.reverse().map(([x, y]) => [s * x, y])],
      z - 0.6,
      0.64,
      [],
      true,
    )
  }
  // The face of the gable, cut open for the three bands of the title.
  f.slab(
    gable,
    z + 0.005,
    0.035,
    fabertBands.map((b) => b.map(([x, y]) => [x, y])),
  )
  f.use('plaster', 0xb8b0a1)
  for (const [[l, y], [r], [, top]] of fabertBands)
    f.quad([l, y, z + 0.007], [r, y, z + 0.007], [r, top, z + 0.007], [l, top, z + 0.007])
  f.use('plaster', white)
  raised(f, fabertTitle(), z + 0.007, z + 0.041)
  // Cornice across the whole front.
  f.box(0, 6.44, z - 0.2, 15.9, 0.12, 0.7, 0.02)
  f.box(0, 6.56, z - 0.2, 15.9, 0.2, 0.9, 0.025)
}

// Eight flat sides that meet in sharp edges (A48046S).
function eightSided(f: Form, r: number, y0: number, y1: number, r1: number) {
  const at = (i: number, q: number, y: number) =>
    [q * Math.sin((i * Math.PI) / 4), y, q * Math.cos((i * Math.PI) / 4)] as const
  for (let i = 0; i < 8; i++) f.quad(at(i, r, y0), at(i + 1, r, y0), at(i + 1, r1, y1), at(i, r1, y1))
}
function finial(f: Form, x: number, z: number) {
  f.at(x, 0, z, 0, () => {
    const oct = (r: number, y0: number, y1: number, r1 = r) => eightSided(f, r, y0, y1, r1)
    f.use('stone', grey)
    oct(0.82, 0, 0.5)
    // The foot's ledge round the shaft.
    oct(0.82, 0.5, 0.5, 0.7)
    f.use('plaster', white)
    oct(0.76, 0.5, 8.45)
    oct(0.76, 8.45, 8.72, 0.5)
    f.lathe(
      0,
      0,
      [
        [8.72, 0.5],
        [8.74, 0],
      ],
      8,
    )
    for (let i = 0; i < 8; i++) {
      const a = i * 45 + 22.5
      f.at(0, 0, 0, a, () => plume(f, 0, 8.62, 0.34, 0, 1.4, 0.36, 0.34, 18))
    }
    // Two crowns of strip metal, notched below, and a pair of upright scrolls.
    for (const [r, y] of [
      [0.62, 10.12],
      [0.47, 10.42],
      [0.33, 10.75],
    ])
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12,
          b = ((i + 1) * Math.PI) / 12,
          m = (a + b) / 2,
          h = 0.13
        f.use('plaster', 0xa5a195, f.vary(0.18))
        const p = (t: number, q: number, Y: number) => [q * Math.sin(t), Y, q * Math.cos(t)] as const
        f.quad(p(a, r, y), p(b, r, y), p(b, r + 0.04, y + h), p(a, r + 0.04, y + h))
        f.quad(p(b, r - 0.01, y), p(a, r - 0.01, y), p(a, r + 0.03, y + h), p(b, r + 0.03, y + h))
        f.tri(p(a, r, y), p(m, r - 0.02, y - 0.09), p(b, r, y))
        f.tri(p(b, r - 0.01, y), p(m, r - 0.03, y - 0.09), p(a, r - 0.01, y))
      }
    f.use('metal', 0x6b685e)
    f.box(0, 8.7, 0, 0.12, 2.2, 0.12, 0.01)
    for (const a of [0, 60, 120, 180, 240, 300])
      f.at(0, 0, 0, a, () => f.bar([0, 10.0, 0], [0, 10.16, 0.62], 0.025))
    for (const a of [20, 200, 110])
      f.at(0, 0, 0, a, () => plume(f, 0, 10.5, 0.08, 0, 0.72, 0.16, 0.06, 12))
  })
}

// Recessed porch behind the canopy: fluted piers, splayed walls, red doors.
function porch(f: Form) {
  const z = fabert.hall
  f.use('plaster', white)
  for (const s of both) {
    // Street wall beside the porch, with a shallow panel.
    f.box(s * 6.6, 0, z - 0.35, 3, 6.5, 0.6)
    f.use('stone', sunk)
    f.box(s * 6.75, 0.9, z - 0.08, 1.7, 5.2, 0.08)
    f.use('plaster', white)
    f.box(s * 6.75, 0.9, z - 0.03, 1.0, 5.0, 0.03, 0.01)
    f.use('stone', grey)
    f.box(s * 6.6, 0, z - 0.02, 3, 0.55, 0.12)
    // Fluted pier under a plain block.
    f.use('plaster', white)
    f.box(s * 4.72, 0, z - 0.35, 0.96, 5.5, 0.9, 0.02)
    f.box(s * 4.72, 4.68, z - 0.33, 1.02, 0.7, 1.02, 0.02)
    f.use('plaster', white, 1.02)
    for (let i = 0; i < 6; i++) {
      const x = s * 4.72 + (i - 2.5) * 0.158
      f.tube(
        [
          [x, 0.55, z + 0.09],
          [x, 4.68, z + 0.09],
        ],
        0.07,
        8,
      )
      f.tube(
        [
          [s * 4.24, 0.55, z - 0.35 + (i - 2.5) * 0.145],
          [s * 4.24, 4.68, z - 0.35 + (i - 2.5) * 0.145],
        ],
        0.066,
        8,
      )
    }
    f.use('stone', grey)
    f.box(s * 4.72, 0, z - 0.3, 1.14, 0.55, 1.1, 0.02)
    // Splay with two small carved panels.
    const a = [s * 4.2, z - 0.75] as const,
      b = [s * 1.95, z - 1.95] as const,
      l = Math.hypot(a[0] - b[0], a[1] - b[1])
    const turn = (Math.atan2(-s * (a[1] - b[1]), Math.abs(a[0] - b[0])) * 180) / Math.PI
    f.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, -s * Math.abs(turn) * -1, () => {
      f.use('plaster', 0xddd7ca)
      f.box(0, 0, -0.1, l + 0.1, 5.5, 0.2)
      f.use('stone', grey)
      f.box(0, 0, 0.01, l + 0.1, 0.55, 0.06)
      f.use('plaster', white)
      f.box(0, 4.68, 0.0, l + 0.1, 0.05, 0.04)
      for (const e of both) {
        f.use('plaster', 0xc9c2b3)
        f.box(e * 0.5, 3.82, 0.005, 0.3, 0.52, 0.02)
        f.use('plaster', white)
        for (let k = 0; k < 4; k++)
          for (const i of both) {
            f.tri(
              [e * 0.5 + i * 0.13, 3.86 + k * 0.12, 0.02],
              [e * 0.5 + 0.02 * i + 0.05, 3.88 + k * 0.12, 0.05],
              [e * 0.5 + 0.02 * i, 3.98 + k * 0.12, 0.03],
            )
            f.box(e * 0.5 + i * 0.07, 3.86 + k * 0.12, 0.02, 0.06, 0.07, 0.03, 0.01)
          }
      }
    })
  }
  doorway(f, z - 2)
}
// Door wall. Three leaded lights over a pair of red doors with a fixed bay. All stand shut, because
// no photograph shows the hall inside. Daylight from the other end comes through the glass, as in A73233X.
function doorway(f: Form, d: number) {
  f.use('plaster', 0xddd7ca)
  f.slab(
    [
      [-2.1, 0],
      [-1.3, 0],
      [-1.3, 3.85],
      [1.3, 3.85],
      [1.3, 0],
      [2.1, 0],
      [2.1, 5.5],
      [-2.1, 5.5],
    ],
    d - 0.25,
    0.25,
    [],
    true,
  )
  f.box(0, 4.62, d + 0.05, 4.2, 0.9, 0.12, 0.02)
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.86
    leaf(f, x, 0.05, 2.75, d - 0.12)
    leaf(f, x, 2.9, 0.92, d - 0.12)
  }
  f.use('wood', red)
  for (const x of [-1.27, -0.43, 0.43, 1.27]) f.box(x, 0, d - 0.12, 0.09, 3.85, 0.14, 0.01)
  f.box(0, 2.78, d - 0.12, 2.6, 0.14, 0.15, 0.01)
  f.box(0, 3.76, d - 0.12, 2.6, 0.1, 0.14, 0.01)
}
function leaf(f: Form, x: number, y: number, h: number, z = 0) {
  const w = 0.78,
    panel = h > 2 ? 0.95 : 0
  f.use('wood', red)
  for (const e of both) f.box(x + e * (w / 2 - 0.05), y, z, 0.1, h, 0.06)
  f.box(x, y + h - 0.08, z, w, 0.08, 0.06)
  if (panel) {
    f.box(x, y, z, w, panel, 0.05)
    f.use('metal', 0xb89a5a)
    f.box(x, y + 1.05, z + 0.05, w - 0.12, 0.035, 0.04)
  }
  const b = y + panel,
    t = y + h - 0.08,
    l = w / 2 - 0.1
  // Greenish and yellow quarries in dark leads.
  const rows = panel ? 4 : 2
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < 2; i++) {
      f.use(
        'pane',
        [0xb9ae62, 0xcfc79a, 0x8f9a86, 0xa8b0a0][(i * 3 + j * 2 + Math.round(x * 5) + 40) % 4],
      )
      const X = x - l + (i + 0.5) * l,
        Y = b + (j * (t - b)) / rows
      f.box(X, Y, z, l, (t - b) / rows, 0.012)
    }
  f.use('metal', 0x34322c)
  for (let j = 0; j <= rows; j++) f.box(x, b + (j * (t - b)) / rows - 0.01, z, 2 * l, 0.02, 0.03)
  f.box(x, b, z, 0.02, t - b, 0.03)
  for (const s of both) {
    f.bar([x + s * l, t - 0.3, z], [x + s * 0.12, t - 0.02, z], 0.018)
    f.bar([x + s * l, b + 0.32, z], [x + s * 0.12, b + 0.02, z], 0.018)
  }
}

function kiosk(f: Form) {
  const l = -1.17,
    r = 1.48,
    x = (l + r) / 2,
    w = r - l,
    z = 0.1
  f.use('stone', grey)
  f.box(x, 0, z, w + 0.03, 0.45, 2.2, 0.01)
  f.use('plaster', white)
  f.box(x, 0.45, z, w, 1.8, 2.17, 0.015)
  for (const s of both) f.box(x + s * (w / 2 - 0.05), 2.2, z, 1.35, 0.13, 2.35, 0.02)
  // Stepped head with an arched crown.
  f.box(x, 2.25, z, 2.05, 0.18, 2.0, 0.02)
  const crown = Array.from({ length: 13 }, (_, i) => {
    const u = 0.68 - (1.36 * i) / 12
    return [x + u, 2.76 - 0.28 * u * u]
  })
  f.slab([[x - 0.68, 2.3], [x + 0.68, 2.3], ...crown], z - 0.95, 1.95, [], true)
  for (const s of both) f.at(x, 0, z, s * 90, () => ticket(f, 0.1, w / 2))
  f.use('plaster', 0xeeeadd)
  f.box(0.95, 1.55, z + 1.1, 0.42, 0.13, 0.02)
  f.box(0.95, 1.34, z + 1.11, 0.42, 0.15, 0.03)
  f.use('plaster', 0x55504a)
  letters(f, 'ENTREE', 0.95, 1.58, z + 1.115, 0.34, 0.07, 0.012, 0.008)
}

// The long hall behind. Buttressed bays, box windows and a bow at each end.
function body(f: Form) {
  const { hall, back, side } = fabert,
    mid = (hall + back) / 2,
    d = hall - back
  for (const s of both) {
    f.use('plaster', 0xe2dbcd)
    f.box(s * (side - 0.15), 0, mid, 0.3, 7.5, d - 0.8)
    f.use('stone', 0xaaa396)
    f.box(s * (side + 0.02), 0, mid, 0.1, 0.55, d - 0.8)
    f.use('plaster', white)
    f.box(s * (side - 0.02), 6.5, mid, 0.5, 0.22, d - 0.8, 0.02)
    f.box(s * (side - 0.1), 7.45, mid, 0.44, 0.14, d - 0.8, 0.02)
    for (let i = 0; i < 7; i++) {
      const z = hall - 4.3 - i * 6.62
      const bow = i === 0 || i === 6
      f.at(s * side, 0, z, s > 0 ? -90 : 90, () => {
        const w = bow ? 4.2 : 2.5,
          o = bow ? 1.6 : 0.5,
          n = bow ? 9 : 1
        const at = (t: number) =>
          bow
            ? ([(w / 2) * Math.sin(t * 1.5708), o * Math.cos(t * 1.5708)] as const)
            : ([(w / 2) * t, o] as const)
        for (let k = 0; k < n; k++) {
          const [x0, z0] = at(-1 + (2 * k) / n),
            [x1, z1] = at(-1 + (2 * (k + 1)) / n)
          const wall = (
            y0: number,
            y1: number,
            finish: 'plaster' | 'glass',
            paint: number,
            inset = 0,
          ) => {
            f.use(finish, paint)
            f.quad(
              [x0, y0, z0 - inset],
              [x1, y0, z1 - inset],
              [x1, y1, z1 - inset],
              [x0, y1, z0 - inset],
            )
          }
          wall(0, 0.95, 'plaster', white)
          wall(0.95, 3.7, 'glass', 0x353b38, 0.04)
          wall(3.7, 4.3, 'plaster', white)
          f.use('plaster', white)
          f.quad([x0, 4.3, z0], [x1, 4.3, z1], [x1, 4.42, 0], [x0, 4.42, 0])
          f.bar([x0, 0.97, z0 + 0.03], [x1, 0.97, z1 + 0.03], 0.1, 0.12)
          f.bar([x0, 4.25, z0 + 0.04], [x1, 4.25, z1 + 0.04], 0.12, 0.14)
          f.bar([x0, 3.68, z0 + 0.01], [x1, 3.68, z1 + 0.01], 0.06, 0.06)
          f.use('wood', red)
          for (const t of bow ? [0] : [0, 0.25, 0.5, 0.75]) {
            const X = x0 + (x1 - x0) * t,
              Z = z0 + (z1 - z0) * t
            f.box(X, 0.95, Z, 0.06, 2.75, 0.06)
          }
          f.bar([x0, 2.9, z0], [x1, 2.9, z1], 0.05, 0.05)
        }
        if (!bow) {
          f.use('plaster', white)
          for (const e of both) f.box(e * (w / 2 + 0.04), 0, o / 2, 0.14, 4.35, o + 0.06, 0.01)
        }
      })
      // Three-sided buttress between one bay and the next.
      if (i < 6) {
        f.use('plaster', white)
        f.at(s * side, 0, z - 3.31, 0, () => {
          eightSided(f, 0.5, 0, 6.5, 0.42)
          eightSided(f, 0.42, 6.5, 6.7, 0)
        })
      }
    }
  }
  // Garden end, taken as a plainer repeat of the street front.
  f.use('plaster', 0xe2dbcd)
  f.slab(
    [
      [-8.2, 0],
      [-1.9, 0],
      [-1.9, 3.8],
      [1.9, 3.8],
      [1.9, 0],
      [8.2, 0],
      [8.2, 7.5],
      [-8.2, 7.5],
    ],
    back,
    0.35,
    [],
    true,
  )
  f.use('plaster', white)
  f.box(0, 6.5, back, 16.2, 0.22, 0.5, 0.02)
  f.box(0, 3.8, back - 0.2, 5, 0.5, 0.5, 0.03)
  for (const s of both) f.box(s * 2.25, 0, back - 0.2, 0.6, 3.9, 0.5, 0.03)
  // The doors of the street front again, behind the opening.
  f.at(0, 0, back + 0.1, 180, () => doorway(f, -0.3))
  // Inside: passage walls of the plan, floor and ceiling.
  f.use('wood', 0x8b7760)
  f.box(0, 0, mid - 1, 16.2, 0.06, d - 2.4)
  f.use('plaster', 0xd9d0c0)
  f.box(0, 4.7, mid - 1, 16.2, 0.2, d - 2.4)
  for (const s of both) {
    f.box(s * 2.0, 0.06, hall - 11.5, 0.18, 4.6, 17)
    for (let i = 1; i < 7; i++) f.box(s * 5.2, 0.06, hall - 0.99 - i * 6.62, 6.2, 4.6, 0.18)
  }
  roof(f, -7.9, 7.9, hall - 0.8, back + 0.3, 7.35)
}

export function porteFabert() {
  const f = new Form(23)
  f.use('stone', 0xb5aea2)
  f.box(0, 0, -2.3, 9.2, 0.07, 7.4, 0.01)
  for (const s of both) {
    tower(f, s)
    finial(f, s * 8.72, fabert.hall - 0.45)
    finial(f, s * 8.72, fabert.back + 0.3)
  }
  kiosk(f)
  canopy(f)
  title(f)
  porch(f)
  body(f)
  for (const [x, t] of [
    [-3.7, 0],
    [-1.75, 180],
    [2.45, 0],
    [3.65, 180],
  ])
    turnstile(f, x, 0.07, -0.4, t)
  return f
}
