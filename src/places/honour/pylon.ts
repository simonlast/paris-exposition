import { Shape, octagon } from './shape.ts'

// The sixteen shafts and their fountain heads. Sizes come from A46338S,
// A46138S and A47920 solved together, see research/atlas/honour.md.
// Eight-sided and deeper than wide: `x` and `z` are half its width across and
// along the avenue, from 24 folds and outlines in the three plates.
export const pylon = { x: 0.65, z: 0.98, north: 0.3, east: 0.57, cap: 9.33, top: 9.82, tip: 12.64 }
const { x: across, z: along, north, east, cap, top } = pylon
const plan = (grow: number) =>
  octagon(across + grow, along + grow, north + grow * 0.4, east + grow * 0.4)

export function shaft(floors = false) {
  const g = new Shape(floors)
  g.prism(plan(0), 0.24, cap)
  // Collar: fillet, a ring of slots, and a double moulding under the head.
  g.prism(plan(0.03), cap, cap + 0.13, true)
  g.prism(plan(0.005), cap + 0.13, top - 0.09)
  const nx = along - east,
    nz = across - north,
    slant = Math.hypot(nx, nz)
  const ring = (w: number, n: number) => {
    g.slots(-w, w, cap + 0.13, top - 0.09, n, 0.17, 0.03)
    // Fine dark lines under each moulding of the collar.
    g.sunk(-w, w, cap + 0.13, cap + 0.137, 0.004)
    g.sunk(-w, w, top - 0.099, top - 0.09, 0.004)
    g.sunk(-w, w, cap - 0.012, cap, -0.032)
  }
  for (const side of [0, 180])
    g.at(0, 0, 0, side, () => g.at(0, 0, along + 0.036, 0, () => ring(north, 8)))
  for (const side of [90, 270])
    g.at(0, 0, 0, side, () => g.at(0, 0, across + 0.036, 0, () => ring(east, 14)))
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const angle = (-Math.atan2(sx * nx, sz * nz) * 180) / Math.PI
      const x = (across + north) / 2 + (nx / slant) * 0.05,
        z = (along + east) / 2 + (nz / slant) * 0.05
      g.at(sx * x, 0, sz * z, angle, () => ring(slant / 2, 7))
    }
  // One hairline joint crosses the plain faces, at the height of the sill of the screens (A47920).
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const angle = (-Math.atan2(sx * nx, sz * nz) * 180) / Math.PI
      g.at((sx * (across + north)) / 2, 0, (sz * (along + east)) / 2, angle, () =>
        g.sunk(-slant / 2, slant / 2, 1.735, 1.743, 0.002),
      )
    }
  g.prism(plan(0.045), top - 0.09, top - 0.045, true)
  g.prism(plan(0.065), top - 0.045, top, true)
  return g.geometry()
}

// The foot is greyer than the shaft in A47920 and A46338S.
export function plinth() {
  const g = new Shape()
  g.prism(plan(0.03), 0, 0.24)
  return g.geometry()
}

// Flat bands with a fillet in each groove, on the faces that stand free of a wall.
export const reeded =
  (half: number, n: number, floors = false) =>
  () => {
    const g = new Shape(floors)
    g.pleats(-half + 0.015, half - 0.015, 0.24, cap, n)
    return g.geometry()
  }

// Three tiers of water. Each side is a sheet of reeds that rolls over at the
// top. A narrow bundle rises in the hollow at each corner, as in A47920.
const tiers = [
  { y: top, h: 1.01, r: 0.96, side: 0.5, north: 0.3, east: 0.52, n: 7, e: 11 },
  { y: 10.82, h: 0.66, r: 0.79, side: 0.42, north: 0.235, east: 0.41, n: 6, e: 9 },
  { y: 11.47, h: 0.46, r: 0.57, side: 0.31, north: 0.165, east: 0.285, n: 4, e: 7 },
]
// What shows between the sheets lies in deep shade, black in A46338S.
export function core() {
  const g = new Shape()
  for (const t of tiers)
    g.prism(octagon(t.side - 0.17, t.r - 0.2, t.north * 0.5, t.east * 0.6), t.y, t.y + t.h - 0.09)
  return g.geometry()
}
// Each corner bundle ends in a pale curled lip at three quarters of its tier. The next one
// comes down to that lip, so no gap is left between them (A47920).
const lip = 0.76
// Shape of a tier's sheets above their foam, from the foot to the tucked end.
function profile(h: number, roll: number) {
  const rows = [
    [-0.012, 0.03],
    [0, 0.09],
    [0, h - roll],
  ]
  for (let i = 1; i <= 6; i++) {
    const p = (i * Math.PI) / 6
    rows.push([-roll * 0.62 * (1 - Math.cos(p)), h - roll + roll * Math.sin(p)])
  }
  rows.push([-roll * 1.24, h - roll * 1.7])
  return rows
}
// Two uneven rows of spray at the foot of every sheet, over a line of deep shade.
function foam(g: Shape, half: number, n: number, y: number) {
  const w = half / n
  const lump = (u: number, seed: number) => {
    const i = Math.floor(u)
    const size = 0.62 + 0.38 * Math.abs(Math.sin((i + seed) * 12.9898 + n))
    return size * Math.sin(Math.PI * (u - i)) ** 0.7
  }
  const rows = [
    [0.016, 0, 0],
    [0.028, 0.03, 0.026],
    [0.05, 0.026, 0.024],
    [0.062, 0.018, 0.006],
    [0.078, 0.016, 0.02],
    [0.096, 0.01, 0.014],
    [0.108, -0.01, 0],
  ]
  g.sheet(
    rows.map(([v, out, swell], j) =>
      Array.from({ length: 10 * n + 1 }, (_, i) => {
        const x = -half + (i * w) / 5
        const u = (x + half) / w
        const puff = j < 4 ? lump(u, 0) : lump(u + 0.5, 7)
        return [x, y + v + 0.008 * puff, out + swell * puff]
      }),
    ),
  )
}
export function head(floors = false) {
  const g = new Shape(floors)
  for (const [level, t] of tiers.entries()) {
    const roll = Math.min(0.15, t.h * 0.2)
    const rows = profile(t.h, roll)
    // Between foam and roll the water is lumpy all over: both tops in A47920 glitter with spots a
    // hand apart that run on the slant from band to band.
    const from = 0.09,
      to = t.h - roll
    const steps = Math.round((to - from) / 0.022)
    const rippled = [
      rows[0],
      ...Array.from({ length: steps }, (_, i) => [0, from + ((to - from) * i) / steps]),
      ...rows.slice(2),
    ]
    const ripple = (x: number, y: number, k: number) => {
      const edge = Math.min(1, (y - from) / 0.05, (to - y) / 0.06)
      if (edge <= 0 || Math.abs(k) > 0.9) return 0
      const wave = Math.sin(62 * y + 34 * x + 1.3 * Math.sin(17 * x + 9 * y)) * Math.cos(41 * x - 13 * y)
      return edge * (Math.abs(k) > 0.5 ? 0.002 : 0.0055) * (wave + 0.4 * Math.sin(97 * y - 23 * x))
    }
    const panel = (half: number, n: number) => {
      const w = (2 * half) / n,
        r = w * 0.46
      // Broad, softly rounded bands with a fine black line between them.
      const bulge = (k: number) => 1.1 * r * (Math.sqrt(1 - k * k) - 0.75)
      for (let i = 0; i < n; i++) {
        const x = -half + w * (i + 0.5)
        g.sheet(
          rippled.map(([o, y]) =>
            [-1, -0.8, -0.3, 0.3, 0.8, 1].map((k) => [
              x + k * (w / 2),
              t.y + y,
              o + bulge(k) + ripple(x + k * (w / 2), y, k),
            ]),
          ),
        )
        if (!i) continue
        const line = x - w / 2
        g.sunk(line - w * 0.12, line + w * 0.12, t.y + 0.1, t.y + t.h - roll, bulge(0.88))
      }
      foam(g, half, n, t.y)
      g.sunk(-half, half, t.y, t.y + 0.026, 0.012)
      // The sheet is thick. Its edge reads as a pale curl beside the hollow.
      for (const s of [-1, 1])
        for (let j = 1; j < rows.length; j++) {
          const [o, y] = rows[j - 1],
            [O, Y] = rows[j]
          const inner = (o0: number, y0: number) => {
            const rolled = y0 > t.h - roll
            return rolled
              ? [(o0 + roll * 0.62) * 0.6 - roll * 0.62, t.h - roll + (y0 - t.h + roll) * 0.62]
              : [o0 < -roll ? o0 + 0.045 : o0 - 0.05, y0]
          }
          const [p, q] = inner(o, y),
            [P, Q] = inner(O, Y)
          const f = [
            [s * half, t.y + y, o],
            [s * half, t.y + q, p],
            [s * half, t.y + Q, P],
            [s * half, t.y + Y, O],
          ]
          if (s > 0) g.quad(f[0], f[1], f[2], f[3])
          else g.quad(f[1], f[0], f[3], f[2])
          // Underside of the shell, seen through the gap at the corner.
          g.quad([half, t.y + q, p], [-half, t.y + q, p], [-half, t.y + Q, P], [half, t.y + Q, P])
        }
    }
    for (const side of [0, 180]) g.at(0, 0, 0, side, () => g.at(0, 0, t.r, 0, () => panel(t.north, t.n)))
    for (const side of [90, 270])
      g.at(0, 0, 0, side, () => g.at(0, 0, t.side, 0, () => panel(t.east, t.e)))
    const below = level ? tiers[level - 1].h * (1 - lip) - 0.01 : 0
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        // From behind the narrow sheet to the edge of the broad one. A hand's breadth stays open
        // under the curl of the narrow sheet, black beside it (A47920).
        const p = [sx * (t.north + 0.01), sz * t.r * 0.85],
          q = [sx * (t.side - 0.055), sz * (t.east + 0.01)]
        const [from, to] = sx * sz > 0 ? [p, q] : [q, p]
        const long = Math.hypot(to[0] - from[0], to[1] - from[1])
        const shade = (z0: number, z1: number, y0: number, y1: number) => {
          const x = sx * (t.north - 0.02)
          const f = [
            [x, t.y + y0, sz * z0],
            [x, t.y + y0, sz * z1],
            [x, t.y + y1, sz * z1],
            [x, t.y + y1, sz * z0],
          ]
          if (sx * sz > 0) g.deep(f[0], f[1], f[2], f[3])
          else g.deep(f[1], f[0], f[3], f[2])
        }
        shade(t.r - 0.055, t.r * 0.85 - 0.03, 0.03, t.h - roll)
        shade(t.r - 0.07, t.r - 0.6 * roll, t.h - roll, t.h - 0.55 * roll)
        const angle = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI
        // Reeds that run up in a hollow curve, fan out and fall over at the lip. They fill the corner
        // from sheet to sheet, pale between fine dark lines (RP-F-2012-96-155).
        const n = level === 2 ? 4 : 6
        const high = t.h * lip
        const curve = [
          [-below, -0.045, 1.02],
          [high * 0.35, -0.05, 1.02],
          [high * 0.66, -0.055, 1.02],
          [high * 0.84, -0.035, 1.02],
          [high * 0.94, 0.005, 1.03],
          [high, 0.05, 1.04],
          [high + 0.022, 0.058, 1.04],
          [high + 0.036, 0.04, 1.03],
          [high + 0.02, -0.16, 1],
        ]
        const reed = long / n
        const depth = (u: number, row: number) =>
          0.04 * Math.sin(Math.PI * u) + (row < 8 ? 0.036 * Math.abs(Math.sin(Math.PI * u * n)) : 0)
        g.at((from[0] + to[0]) / 2, 0, (from[1] + to[1]) / 2, angle, () => {
          g.sheet(
            curve.map(([y, o, wide], row) =>
              Array.from({ length: n * 4 + 1 }, (_, i) => {
                const u = i / (n * 4)
                return [(u - 0.5) * long * wide, t.y + y, o + depth(u, row)]
              }),
            ),
          )
          // The shade between them spreads as it climbs, until it fills the space under the lip.
          for (let i = 1; i < n; i++)
            for (let row = 1; row < 5; row++) {
              const half = (row: number) => reed * [0.06, 0.07, 0.12, 0.2, 0.3][row]
              const at = (row: number, s: number) => {
                const [y, o, wide] = curve[row]
                const x = (i / n - 0.5) * long * wide + s * half(row)
                return [x, t.y + y, o + depth(i / n + half(row) / long, row) + 0.004]
              }
              g.deep(at(row - 1, -1), at(row - 1, 1), at(row, 1), at(row, -1))
            }
        })
      }
  }
  // The last jet: two thin upright plates of water, side by side with a gap,
  // thin from the front in A46338S and broad from the corner in A47920. Each
  // has a lower shoulder at both ends. The postcard RP-F-2012-96-155 looks down on their round tops.
  const y = 11.9,
    h = pylon.tip - y
  const plate = (x: number, half: number, wide: number, high: number, z0 = 0) => {
    const n = 28
    // Outline round-topped, with a swell and a few long ripples.
    const ring = (u: number, k: number) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const p = (-i * 2 * Math.PI) / n,
          c = Math.cos(p),
          s = Math.sin(p)
        const w = Math.sign(s) * Math.abs(s) ** 0.55 * wide * k,
          d = Math.sign(c) * Math.abs(c) ** 0.6 * half * (0.55 + 0.45 * k)
        return [
          x + d * (1 + 0.16 * Math.sin(w * 46 + x * 90 + u * 2)),
          y + u * high,
          z0 + w * (1 + 0.04 * Math.sin(u * 7 + x * 60)),
        ]
      })
    g.sheet(
      [
        [0, 1],
        [0.5 * (1 - wide / high), 0.98],
        [1 - wide / high, 0.96],
        // The top is a half circle.
        ...[15, 30, 45, 60, 72, 82, 90].map((a) => {
          const t = (a * Math.PI) / 180
          return [1 - (wide / high) * (1 - Math.sin(t)), 0.96 * Math.cos(t)]
        }),
      ].map(([u, k]) => ring(u, k)),
    )
  }
  for (const s of [-1, 1]) {
    plate(s * 0.066, 0.045, 0.205, s > 0 ? h : h - 0.07)
    for (const e of [-1, 1]) plate(s * 0.06, 0.055, 0.1, h * 0.6, e * 0.2)
  }
  return g.geometry()
}

// The small three-tiered fountains on the ends of the walls: stout tiers, each with a thick rolled
// edge (RP-F-2012-96-155).
export function finial() {
  const g = new Shape()
  for (const [y, h, r] of [
    [0, 0.32, 0.15],
    [0.31, 0.23, 0.118],
    [0.53, 0.2, 0.082],
  ]) {
    const n = 40
    g.sheet(
      [
        [0, 0.94],
        [h * 0.6, 0.96],
        [h * 0.72, 1.04],
        [h * 0.78, 1.16],
        [h * 0.85, 1.22],
        [h * 0.93, 1.2],
        [h * 0.99, 1.08],
        [h, 0.9],
        [h + 0.004, 0.3],
      ].map(([v, k]) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const p = (-i * Math.PI * 2) / n
          const q = r * k * (1 + (k > 0.5 ? 0.07 * Math.cos(10 * p) : 0))
          return [q * Math.cos(p), y + v, q * Math.sin(p)]
        }),
      ),
    )
  }
  return g.geometry()
}
