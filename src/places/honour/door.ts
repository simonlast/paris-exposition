import { Shape } from './shape.ts'

// One gateway between two shafts, centred on its opening. South is +z.
// The wall folds back in six leaves from each shaft towards the carving.
// A46338S and A47920 fix the south side. The north one repeats it, which
// A46138S supports.
export const door = {
  half: 2.71,
  relief: 1.75,
  open: 1.53,
  lintel: 4.67,
  sill: 5.17,
  head: 6.93,
  middle: -0.2,
}

// The last gateway of each side is wider, with seven figures. CNAM-III-5.
export const lastDoor = { ...door, half: 3.4, relief: 2.5, open: 2.08 }

// Plan of a block, anticlockwise from above.
const slab = (x: number, z: number, w: number, d: number) => [
  [x - w / 2, z + d / 2],
  [x + w / 2, z + d / 2],
  [x + w / 2, z - d / 2],
  [x - w / 2, z - d / 2],
]

export function doorway(size = door, floors = false) {
  const g = new Shape(floors)
  const { half, relief, open, lintel, sill, head } = size
  for (const turn of [0, 180])
    g.at(0, 0, door.middle, turn, () => {
      for (const s of [-1, 1]) {
        // Strip of stacked cups against the shaft.
        const a = s > 0 ? half - 0.005 : -half - 0.19,
          b = s > 0 ? half + 0.19 : -half + 0.005
        g.at(0, 0, 0.42, 0, () => g.stack(a, b, 0.24, 6.93, 19, 0.045))
        g.block((a + b) / 2, 0, 0.22, b - a, 7.36, 0.4)
        const n = 6,
          w = (half - relief) / n
        for (let i = 0; i < n; i++) {
          const x0 = half - i * w,
            x1 = x0 - w,
            z = 0.42 - i * 0.055
          const [p, q] = s > 0 ? [x1, x0] : [-x0, -x1]
          // Each leaf turns a little, with a dark joint at its step.
          const zp = s > 0 ? z - 0.02 : z,
            zq = s > 0 ? z : z - 0.02
          g.quad([p, 0, zp], [q, 0, zq], [q, 7, zq], [p, 7, zp])
          if (i) g.sunk(s > 0 ? q - 0.02 : p, s > 0 ? q : p + 0.02, 0, 7, z + 0.003)
          if (s > 0) g.quad([p, 0, z - 0.055], [p, 0, zp], [p, 7, zp], [p, 7, z - 0.055])
          else g.quad([q, 0, zq], [q, 0, z - 0.055], [q, 7, z - 0.055], [q, 7, zq])
        }
        // Reeded jamb below the lintel.
        g.at(0, 0, 0.135, 0, () => {
          const [p, q] = s > 0 ? [open, relief] : [-relief, -open]
          g.reeds(p, q, 0, lintel, 3, 0.03, 0.2)
        })
        g.block((s * (open + relief)) / 2, 0, 0.0675, relief - open, lintel, 0.135)
        // Frame of the carving, level with the last leaf.
        const [p, q] = s > 0 ? [relief - 0.02, relief] : [-relief, -relief + 0.02]
        g.quad([p, sill, 0.11], [q, sill, 0.11], [q, head, 0.11], [p, head, 0.11])
      }
      // Lintel with its row of slots.
      const l = relief
      g.at(0, 0, 0.15, 0, () => {
        g.quad([-l, lintel, 0], [l, lintel, 0], [l, 5, 0], [-l, 5, 0])
        g.quad([-l, 5, 0], [-l + 0.17, 5, 0], [-l + 0.17, 5.1, 0], [-l, 5.1, 0])
        g.quad([l - 0.17, 5, 0], [l, 5, 0], [l, 5.1, 0], [l - 0.17, 5.1, 0])
        g.slots(-l + 0.17, l - 0.17, 5, 5.1, Math.round(l * 23), 0.42, 0.035)
        g.quad([-l, 5.1, 0], [l, 5.1, 0], [l, sill, 0], [-l, sill, 0])
        g.quad([-l, sill, 0], [l, sill, 0], [l, sill, -0.1], [-l, sill, -0.1])
      })
      g.quad([l, lintel, 0], [l, lintel, 0.15], [-l, lintel, 0.15], [-l, lintel, 0])
    })
  g.block(0, lintel, door.middle, 2 * relief, head - lintel + 0.05, 0.2)
  // Reeded reveals.
  for (const s of [-1, 1])
    g.at(s * open, 0, door.middle, s * 90, () => {
      g.reeds(-0.15, 0.15, 0, lintel, 5, 0.022, 0.2)
    })
  // Hood. Its corners are cut on both sides.
  const cut = half - 0.85
  const plan = (o: number) => [
    [-cut - o * 0.4, 0.89 + o],
    [cut + o * 0.4, 0.89 + o],
    [half - 0.08 + o, 0.51 + o * 0.4],
    [half - 0.08 + o, -0.51 - o * 0.4],
    [cut + o * 0.4, -0.89 - o],
    [-cut - o * 0.4, -0.89 - o],
    [-half + 0.08 - o, -0.51 - o * 0.4],
    [-half + 0.08 - o, 0.51 + o * 0.4],
  ]
  g.at(0, 0, door.middle, 0, () => {
    g.prism(plan(-0.03), 6.93, 7, true)
    // Slabs under the hood, with four sunk fields between them, and a small box on each wing
    // (print PH1985:0163).
    const long = 2 * cut - 0.1
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++)
        g.prism(slab(((i - 2) * long) / 5, side * 0.62, long / 5 - 0.24, 0.36), 6.895, 6.935, true)
      for (const e of [-1, 1])
        g.prism(slab(e * (relief + 0.62), side * 0.33, 0.09, 0.1), 6.66, 6.77, true)
    }
    g.prism(plan(-0.035), 7, 7.12)
    g.prism(plan(0), 7.12, 7.3, true)
    g.prism(plan(-0.03), 7.3, 7.35)
    const p = plan(0)
    p.forEach((v, i) => {
      const w = p[(i + 1) % p.length]
      const dx = w[0] - v[0],
        dz = w[1] - v[1],
        l = Math.hypot(dx, dz)
      const turn = (-Math.atan2(-dz, dx) * 180) / Math.PI
      g.at((v[0] + w[0]) / 2, 0, (v[1] + w[1]) / 2, turn, () =>
        g.slots(-l / 2, l / 2, 7, 7.12, Math.max(4, Math.round(l / 0.062)), 0.36, 0.03),
      )
    })
  })
  return g.geometry()
}

// Behind the last gateway stood an eight-sided recess, closed on the south and
// drawn on the detailed plan. CNAM-III-5 looks into it from the north and shows
// a grey back wall with a dark board. The ceiling is inferred.
const recess = [
  [-2.5, -0.2],
  [-3, 0.9],
  [-3, 2.7],
  [-1.7, 4.4],
  [1.7, 4.4],
  [3, 2.7],
  [3, 0.9],
  [2.5, -0.2],
]
export function niche() {
  const g = new Shape()
  const top = 5.1
  for (let i = 1; i < recess.length; i++) {
    const [a, b] = [recess[i - 1], recess[i]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
    g.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, turn, () => {
      g.block(0, 0, 0, long + 0.2, top, 0.14)
      // Boards with thin cover strips, on a low plinth. The joints are inferred.
      g.block(0, 0, -0.085, long, 0.22, 0.03)
      const n = Math.max(1, Math.round(long / 0.9))
      for (let k = 1; k < n; k++)
        g.block(-long / 2 + (k * long) / n, 0.22, -0.078, 0.045, top - 0.34, 0.016)
    })
  }
  g.prism([...recess].reverse(), top - 0.12, top + 0.05, true)
  return g.geometry()
}
// The wall of dark panels that closes the last gateway to the north, from print PH1985:0166:
// six staggered courses round a hatch with a counter. A figure is pressed into each panel, too
// faint to read, so only their raised borders are here.
const hatch = { half: 1.17, high: 2.2 }
export function panels() {
  const g = new Shape()
  const wide = lastDoor.open - 0.02,
    high = lastDoor.lintel - 0.12
  const rows = 6,
    h = high / rows,
    w = (2 * wide) / 5
  g.at(0, 0, door.middle + 0.1, 180, () => {
    const panel = (a: number, b: number, y: number, top: number) => {
      if (b - a < 0.05) return
      const e = 0.007
      g.quad([a + e, y + e, 0], [b - e, y + e, 0], [b - e, top - e, 0], [a + e, top - e, 0])
      for (const [p, q] of [
        [a + e, a + 0.035],
        [b - 0.035, b - e],
      ])
        g.block((p + q) / 2, y + e, 0.006, q - p, top - y - 2 * e, 0.012)
      for (const v of [y + e, top - 0.035]) g.block((a + b) / 2, v, 0.006, b - a - 0.07, 0.028, 0.012)
    }
    for (let row = 0; row < rows; row++) {
      const y = 0.12 + row * h
      const low = row * h < hatch.high - 0.1
      for (let i = -1; i < 5; i++) {
        const a = Math.max(-wide, -wide + (i + (row % 2 ? 0.5 : 0)) * w),
          b = Math.min(wide, -wide + (i + 1 + (row % 2 ? 0.5 : 0)) * w)
        if (b <= a) continue
        if (!low) panel(a, b, y, y + h)
        else {
          if (a < -hatch.half) panel(a, Math.min(b, -hatch.half), y, y + h)
          if (b > hatch.half) panel(Math.max(a, hatch.half), b, y, y + h)
        }
      }
    }
  })
  return g.geometry()
}
// Dark joints between the panels, and the counter in the hatch.
export function panelGround() {
  const g = new Shape()
  const { half, high } = hatch
  const wide = lastDoor.open
  g.at(0, 0, door.middle + 0.13, 0, () => {
    const top = 0.12 + (lastDoor.lintel - 0.12) / 2
    for (const s of [-1, 1]) g.block((s * (half + wide)) / 2, 0, 0, wide - half, top, 0.04)
    g.block(0, top, 0, 2 * wide, lastDoor.lintel - top, 0.04)
    g.block(0, high + 0.12, 0, 2 * half, top - high - 0.12, 0.04)
    g.block(0, 0, 0.12, 2 * half, 1.08, 0.05)
  })
  return g.geometry()
}
export function hatchFrame() {
  const g = new Shape()
  const { half } = hatch
  const top = 0.12 + (lastDoor.lintel - 0.12) / 2
  g.at(0, 0, door.middle + 0.07, 0, () => {
    g.block(0, top - 0.03, 0, 2 * half + 0.08, 0.05, 0.1)
    for (const s of [-1, 1]) g.block(s * half, 0, 0, 0.05, top, 0.1)
  })
  return g.geometry()
}

// White booth in front of a jamb, open towards the passage on its +x side.
export function booth(mirror = false) {
  const g = new Shape()
  const m = mirror ? -1 : 1
  const w = 0.96,
    d = 0.92,
    h = 1.93
  // It stands on two bearers, dark underneath (A47920).
  for (const s of [-1, 1]) g.block(s * (w / 2 - 0.07), 0, 0, 0.1, 0.06, d - 0.03)
  g.block(0, 0.045, 0, w - 0.02, 0.01, d - 0.02)
  g.block(0, 0.05, d / 2 - 0.02, w, h, 0.04)
  g.block(0, 0.05, -d / 2 + 0.02, w, h, 0.04)
  g.block(m * (-w / 2 + 0.02), 0.05, 0, 0.04, h, d - 0.08)
  // The open side keeps a sill board and one jamb.
  g.block(m * (w / 2 - 0.02), 0.05, 0, 0.04, 0.82, d - 0.08)
  g.block(m * (w / 2 - 0.02), 0.05, -d / 2 + 0.1, 0.04, h, 0.12)
  g.block(0.02, 0.86, 0, w - 0.1, 0.03, d - 0.08)
  const roof = (x0: number, x1: number, y: number, t: number) =>
    g.prism(
      [
        [x0, d / 2 + 0.05],
        [x1, d / 2 + 0.05],
        [x1, -d / 2 - 0.05],
        [x0, -d / 2 - 0.05],
      ],
      y,
      y + t,
      true,
    )
  roof(-w / 2 - (mirror ? 0.3 : 0.06), w / 2 + (mirror ? 0.06 : 0.3), 1.98, 0.035)
  // Bracket boards under the flap.
  for (const z of [-d / 2 + 0.02, d / 2 - 0.02])
    for (const f of [1, -1]) {
      const p = [
        [(m * w) / 2, 1.98, z + f * 0.012],
        [m * (w / 2 + 0.28), 1.98, z + f * 0.012],
        [(m * w) / 2, 1.76, z + f * 0.012],
      ]
      if (f * m > 0) g.tri(p[0], p[2], p[1])
      else g.tri(p[0], p[1], p[2])
    }
  return g.geometry()
}
