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
  g.prism(plan(0.03), 0, 0.24)
  g.prism(plan(0), 0.24, cap)
  // Collar: fillet, a ring of slots, and a double moulding under the head.
  g.prism(plan(0.03), cap, cap + 0.13, true)
  g.prism(plan(0.005), cap + 0.13, top - 0.09)
  const nx = along - east,
    nz = across - north,
    slant = Math.hypot(nx, nz)
  const ring = (w: number, n: number) => g.slots(-w, w, cap + 0.13, top - 0.09, n, 0.3, 0.03)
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
  g.prism(plan(0.045), top - 0.09, top - 0.045, true)
  g.prism(plan(0.065), top - 0.045, top, true)
  return g.geometry()
}

// Raised reeds on the faces that stand free of a wall.
export const reeded = (half: number, n: number, floors = false) => () => {
  const g = new Shape(floors)
  g.reeds(-half + 0.015, half - 0.015, 0.24, cap, n, 0.045, 0.3)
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
export function head() {
  const g = new Shape()
  for (const t of tiers) {
    const roll = Math.min(0.15, t.h * 0.2)
    // Outward offset and height, from the beaded foot to the tucked end.
    const profile: number[][] = [
      [0.03, 0],
      [0.036, 0.022],
      [0.012, 0.048],
      [0, 0.06],
      [0, t.h - roll],
    ]
    for (let i = 1; i <= 5; i++) {
      const p = (i * Math.PI) / 5
      profile.push([-roll * 0.62 * (1 - Math.cos(p)), t.h - roll + roll * Math.sin(p)])
    }
    profile.push([-roll * 1.24, t.h - roll * 1.7])
    const panel = (half: number, n: number) => {
      const w = (2 * half) / n,
        r = w * 0.46
      for (let i = 0; i < n; i++) {
        const x = -half + w * (i + 0.5)
        g.sheet(
          profile.map(([o, y]) =>
            [-1, -0.62, 0, 0.62, 1].map((k) => [
              x + k * (w / 2),
              t.y + y,
              o + 1.25 * r * (Math.sqrt(1 - k * k) - 0.75),
            ]),
          ),
        )
      }
      // The sheet is thick. Its edge reads as a pale curl beside the hollow.
      for (const s of [-1, 1])
        for (let j = 1; j < profile.length; j++) {
          const [o, y] = profile[j - 1],
            [O, Y] = profile[j]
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
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        // From the edge of one sheet to the edge of the next.
        const p = [sx * (t.north + 0.01), sz * (t.r - 0.1)],
          q = [sx * (t.side - 0.055), sz * (t.east + 0.01)]
        const [from, to] = sx * sz > 0 ? [p, q] : [q, p]
        const dx = to[0] - from[0],
          dz = to[1] - from[1],
          l = Math.hypot(dx, dz)
        const nx = -dz / l,
          nz = dx / l
        const n = 5
        const lip = t.h * 0.86
        // The bundle lies deep between the sheets, a dark slot in every plate,
        // and only its lip comes forward to the edges.
        const rows = [
          [0, -0.15],
          [lip * 0.7, -0.145],
          [lip * 0.88, -0.11],
          [lip * 0.96, -0.05],
          [lip, 0],
          [lip + 0.03, 0],
          [lip + 0.03, -0.17],
        ].map(([y, o]) =>
          Array.from({ length: n * 4 + 1 }, (_, i) => {
            const u = i / (n * 4)
            const wave = 0.024 * Math.abs(Math.sin(Math.PI * u * n)) * (o < -0.16 ? 0 : 1)
            const bow = 0.05 * Math.sin(Math.PI * u) + wave + o
            return [from[0] + dx * u + nx * bow, t.y + y, from[1] + dz * u + nz * bow]
          }),
        )
        g.sheet(rows)
      }
  }
  // The last jet: two thin upright plates of water, side by side with a gap,
  // thin from the front in A46338S and broad from the corner in A47920. Each
  // has a lower shoulder at both ends.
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
        [0.3, 0.97],
        [0.6, 0.93],
        [0.82, 0.9],
        [0.91, 0.84],
        [0.965, 0.7],
        [0.99, 0.45],
        [1, 0],
      ].map(([u, k]) => ring(u, k)),
    )
  }
  for (const s of [-1, 1]) {
    plate(s * 0.058, 0.036, 0.165, s > 0 ? h : h - 0.03)
    for (const e of [-1, 1]) plate(s * 0.052, 0.048, 0.07, h * 0.66, e * 0.17)
  }
  return g.geometry()
}

// The small three-tiered fountains on the ends of the walls.
export function finial() {
  const g = new Shape()
  for (const [y, h, r] of [
    [0, 0.3, 0.13],
    [0.27, 0.19, 0.105],
    [0.44, 0.17, 0.075],
  ]) {
    const n = 40
    g.sheet(
      [
        [0, 0.8],
        [h * 0.55, 0.86],
        [h * 0.85, 1.12],
        [h, 1.34],
        [h + 0.012, 1.3],
        [h + 0.004, 0.4],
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
