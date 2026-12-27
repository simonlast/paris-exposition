import { Vector3 } from 'three'
import { Shape } from '../honour/shape.ts'
import {
  back,
  bands,
  body,
  cut,
  opening,
  outline,
  panel,
  porch,
  sides,
  step,
  steps,
  type Cut,
} from './plan.ts'

// Shapes of the tower of L'Intransigeant. Everything here is read from two prints of the ironwork
// maker, PH1985:0164 (the whole) and 0166 (the door), and from plate A46208.
const tau = 2 * Math.PI
const V = (x: number, y: number, z: number) => new Vector3(x, y, z)
const ring = (g: Shape, c: Cut, fn: (half: number, corner: boolean) => void) =>
  sides(c, (x, z, turn, half, corner) => g.at(x, 0, z, turn, () => fn(half, corner)))

// Walls behind the carving, the mouldings between them and the row of small domes under each edge.
export function masonry(floors = false) {
  const g = new Shape(floors)
  const tier = (c: (grow: number) => Cut, y0: number, y1: number, out = 0, under = false) =>
    g.prism(outline(c(out)), y0, y1, under)
  tier(cut, 0, body.foot - 0.14, -0.14)
  tier(cut, body.foot - 0.06, body.foot, 0.035, true)
  ring(g, cut(-0.1), (h) =>
    g.reeds(-h, h, body.foot - 0.14, body.foot - 0.06, Math.round((2 * h) / 0.055), 0.05),
  )
  // The body, open behind the porch.
  const [w, d] = [1.7, 2.2]
  const o = outline(cut(0))
  const hollow = [
    [body.half, w],
    [d, w],
    [d, -w],
    [body.half, -w],
  ]
  g.prism([...o.slice(0, 3), ...hollow, ...o.slice(3)], body.foot, porch.soffit)
  tier(cut, porch.soffit, body.crown - 0.04, 0, true)
  // A fine row of reeds under a strong one closes the big wall.
  ring(g, cut(0), (h) => {
    g.reeds(-h, h, body.top, body.top + 0.11, Math.round((2 * h) / 0.05), 0.035)
    domes(g, h, body.top + 0.12, body.crown - 0.04, 0.1, 0.065)
  })
  tier(cut, body.top + 0.108, body.top + 0.122, 0.05, true)
  tier(cut, body.crown - 0.04, body.crown, 0.085, true)
  bands.forEach((b, k) => {
    const c = (grow: number) => step(k, grow)
    const from = k ? bands[k - 1].top : body.crown
    tier(c, from, b.top - 0.035)
    tier(c, b.foot - 0.05, b.foot, 0.035, true)
    tier(c, b.foot + b.high, b.foot + b.high + 0.02, 0.03, true)
    ring(g, c(0), (h) => domes(g, h, b.foot + b.high + 0.025, b.top - 0.035, 0.135, 0.06))
    tier(c, b.top - 0.035, b.top, 0.075, true)
  })
  // The low room behind.
  g.prism(
    [
      [-body.half, back.half],
      [-body.half, -back.half],
      [back.far, -back.half],
      [back.far, back.half],
    ],
    0,
    back.top - 0.12,
  )
  g.prism(
    [
      [-body.half, back.half + 0.06],
      [-body.half, -back.half - 0.06],
      [back.far - 0.06, -back.half - 0.06],
      [back.far - 0.06, back.half + 0.06],
    ],
    back.top - 0.12,
    back.top,
    true,
  )
  return g.geometry()
}
// Upright half rounds that end in a dome under the fillet.
function domes(g: Shape, half: number, y0: number, y1: number, pitch: number, depth: number) {
  const n = Math.max(2, Math.round((2 * half) / pitch)),
    w = (2 * half) / n,
    r = w * 0.41
  const rise = Math.min(r * 1.1, (y1 - y0) * 0.6)
  for (let i = 0; i < n; i++) {
    const mid = -half + w * (i + 0.5)
    g.sunk(mid + w / 2 - w * 0.09, mid + w / 2 + w * 0.09, y0, y1, 0.004)
    const row = (y: number, s: number) =>
      Array.from({ length: 9 }, (_, k) => {
        const t = Math.PI * (1 - k / 8)
        return [mid + r * s * Math.cos(t), y, depth * s * Math.sin(t)]
      })
    g.sheet([
      row(y0, 0.9),
      row(y0 + 0.01, 1),
      row(y1 - rise, 1),
      ...[0.35, 0.65, 0.88, 0.995].map((q) => row(y1 - rise + rise * q, Math.sqrt(1 - q * q))),
    ])
  }
}

// The fluted neck, flaring to a ring of dentils and a border like a wave.
const neck = { foot: 9.56, top: 10.97, slim: 1.17, wide: 1.4 }
export function fluted() {
  const g = new Shape()
  const n = 40,
    m = n * 10
  const rows: number[][][] = []
  for (let j = 0; j <= 22; j++) {
    const t = j / 22,
      y = neck.foot + (neck.top - neck.foot) * t
    const r = neck.slim + (neck.wide - neck.slim) * Math.max(0, (t - 0.35) / 0.65) ** 2
    const arch = Math.min(1, (1.02 - t) / 0.08) ** 0.5
    rows.push(
      Array.from({ length: m + 1 }, (_, i) => {
        const a = (tau * i) / m,
          q = ((i % 10) / 10) * 2 - 1
        // A broad round between narrow, deep hollows.
        const hollow = Math.max(0, Math.abs(q) - 0.45) / 0.55
        const d = r - 0.085 * arch * hollow ** 1.4 - 0.012 * q * q
        return [d * Math.sin(a), y, d * Math.cos(a)]
      }),
    )
  }
  g.sheet(rows)
  round(g, [
    [1.33, 10.955],
    [1.4, 10.955],
    [1.4, 10.98],
    [1.39, 10.98],
    [1.39, 11.07],
    [1.45, 11.07],
    [1.47, 11.09],
    [1.45, 11.11],
    [1.45, 11.13],
    [1.4, 11.18],
    [1.25, 11.2],
    [0.4, 11.2],
  ])
  for (let i = 0; i < 84; i++)
    g.at(0, 0, 0, (360 * i) / 84, () =>
      g.at(0, 0, 1.39, 0, () => g.block(0, 10.99, 0.012, 0.055, 0.072, 0.07)),
    )
  const wave = Array.from({ length: 241 }, (_, i) => {
    const a = (tau * i) / 240
    return V(
      1.36 * Math.sin(a),
      11.225 + 0.04 * Math.cos(8 * a) + 0.012 * Math.cos(16 * a),
      1.36 * Math.cos(a),
    )
  })
  g.cord(wave, 0.035, 8)
  g.cord(
    wave.map((v) =>
      v
        .clone()
        .multiply(V(0.965, 1, 0.965))
        .add(V(0, 0.045, 0)),
    ),
    0.022,
    6,
  )
  return g.geometry()
}
// A turned moulding round the axis with sharp arrises.
function round(g: Shape, section: number[][], n = 96) {
  for (let k = 1; k < section.length; k++) {
    const row = ([r, y]: number[]) =>
      Array.from({ length: n + 1 }, (_, i) => [
        r * Math.sin((tau * i) / n),
        y,
        r * Math.cos((tau * i) / n),
      ])
    g.sheet([row(section[k - 1]), row(section[k])])
  }
}

// Four hulls round the head, with a prow on each side of the tower. Their upper edge sinks between
// two prows, and each hull has planks with a seam on the corner.
const quarter = Math.PI / 2
export function hulls() {
  const g = new Shape()
  for (let s = 0; s < 4; s++) {
    const rows: number[][][] = [],
      n = 36
    for (let j = 0; j <= 14; j++) {
      const t = j / 14
      rows.push(
        Array.from({ length: n + 1 }, (_, i) => {
          const u = i / n,
            q = Math.abs(2 * u - 1)
          const a = quarter * (s + u)
          const rim = 11.8 + 0.4 * q ** 2.2
          const y = 11.19 + (rim - 11.19) * t
          const seam =
            1.6 * Math.exp(-(((u - 0.5) / 0.02) ** 2)) + 1.1 * Math.exp(-(((q - 0.68) / 0.03) ** 2))
          const r =
            1.13 +
            0.34 * Math.sin(Math.min(1, t * 1.25) * (Math.PI / 2)) ** 0.8 -
            (0.05 * Math.max(0, t - 0.8)) / 0.2 +
            0.05 * q ** 6 -
            0.02 * seam
          return [r * Math.sin(a), y, r * Math.cos(a)]
        }),
      )
    }
    // The gunwale folds inwards.
    rows.push(rows[14].map(([x, y, z]) => [x * 0.955, y + 0.012, z * 0.955]))
    rows.push(rows[14].map(([x, y, z]) => [x * 0.93, y - 0.12, z * 0.93]))
    g.sheet(rows)
    // The prow, a block with three deep notches that leans out over the ring.
    g.at(0, 0, 0, 90 * s, () => {
      for (let k = 0; k < 4; k++) {
        const y = 11.94 + 0.115 * k,
          out = 1.5 + 0.035 * k
        const w = 0.115 - 0.008 * k
        g.sheet([
          [
            [-w, y, 1.3],
            [-w, y, out - 0.05],
            [-w + 0.05, y, out],
            [w - 0.05, y, out],
            [w, y, out - 0.05],
            [w, y, 1.3],
          ],
          [
            [-w, y + 0.078, 1.3],
            [-w, y + 0.078, out - 0.03],
            [-w + 0.05, y + 0.078, out + 0.02],
            [w - 0.05, y + 0.078, out + 0.02],
            [w, y + 0.078, out - 0.03],
            [w, y + 0.078, 1.3],
          ],
        ])
        g.quad(
          [-w, y + 0.078, out - 0.02],
          [w, y + 0.078, out - 0.02],
          [w, y + 0.078, 1.28],
          [-w, y + 0.078, 1.28],
        )
        g.quad([-w, y, 1.28], [w, y, 1.28], [w, y, out - 0.04], [-w, y, out - 0.04])
      }
      g.block(0, 11.8, 1.36, 0.16, 0.6, 0.16)
    })
  }
  return g.geometry()
}

// Three tiers of four sails. Each is a full, ribbed sheet, and between two of them, over the cut
// corners of the tower, stays a dark gap whose edges stand proud.
const tiers = [
  { foot: 11.7, top: 13.2, wide: 1.33, low: 0.93, high: 0.72 },
  { foot: 13.05, top: 14.4, wide: 1.09, low: 0.86, high: 0.72 },
  { foot: 14.27, top: 15.35, wide: 0.86, low: 0.88, high: 0.68 },
]
const gap = 0.24
const full = (t: (typeof tiers)[0], v: number) => {
  const q = v < 0.42 ? (0.42 - v) / 0.42 : (v - 0.42) / 0.58
  const end = v < 0.42 ? t.low : t.high
  return t.wide * (1 - (1 - end) * q ** 2.1)
}
export function sails() {
  const g = new Shape()
  for (const t of tiers)
    for (let s = 0; s < 4; s++) {
      const n = 56,
        m = 18
      const ribs = 7
      const at = (u: number, v: number, off = 0) => {
        const q = Math.abs(2 * u - 1)
        const a = quarter * (s - 0.5) + gap / 2 + (quarter - gap) * u
        // Cloth sinks between its ribs, and its edge turns out like a lip.
        const cell = u * (ribs - 1)
        const belly = 0.022 * Math.abs(Math.sin(Math.PI * cell))
        const r = full(t, v) - 0.03 + belly + 0.055 * Math.max(0, (q - 0.88) / 0.12) ** 2 + off
        // The upper edge drops to the gap.
        const y = t.foot + (t.top - t.foot - 0.09 * q ** 3) * v
        return [r * Math.sin(a), y, r * Math.cos(a)]
      }
      const rows = Array.from({ length: m + 1 }, (_, j) =>
        Array.from({ length: n + 1 }, (_, i) => at(i / n, j / m)),
      )
      rows.push(
        Array.from({ length: n + 1 }, (_, i) => at(i / n, 1, -0.045)),
        Array.from({ length: n + 1 }, (_, i) => at(i / n, 0.86, -0.09)),
      )
      g.sheet(rows)
      // Inside of the two edges, seen through the gap.
      for (const [u, d] of [
        [0, 1],
        [1, -1],
      ] as const) {
        const col = (off: number) => Array.from({ length: m + 1 }, (_, j) => at(u, j / m, off))
        const [a, b] = [col(0), col(-0.24)]
        g.sheet(a.map((p, j) => (d > 0 ? [b[j], p] : [p, b[j]])))
      }
      for (let k = 0; k < ribs; k++) {
        const u = k / (ribs - 1)
        const line = Array.from({ length: m + 2 }, (_, j) =>
          V(...(at(u, Math.min(1, j / m), j > m ? -0.05 : 0.004) as [number, number, number])),
        )
        g.cord(line, k === 0 || k === ribs - 1 ? 0.03 : 0.021, 6)
      }
      // Round heads of the nails along the foot (PH1985:0164).
      if (t === tiers[0])
        for (let k = 1; k < 10; k++) {
          const p = at(k / 10, 0.16, 0.01)
          g.at(p[0], p[1], p[2], (-Math.atan2(p[0], p[2]) * 180) / Math.PI, () =>
            g.block(0, -0.014, 0, 0.028, 0.028, 0.03),
          )
        }
    }
  // Lid of each tier, and the three rods round the foot of the staff.
  for (const t of tiers)
    round(
      g,
      [
        [t.wide * t.high, t.top - 0.12],
        [t.wide * 0.5, t.top - 0.06],
        [0.1, t.top - 0.03],
      ],
      48,
    )
  for (let k = 0; k < 6; k++) {
    const a = (tau * k) / 6
    const p = (y: number) => V(0.075 * Math.sin(a), y, 0.075 * Math.cos(a))
    g.cord([p(15.2), p(16.3)], 0.045, 8)
  }
  round(
    g,
    [
      [0.12, 16.3],
      [0.05, 16.34],
      [0, 16.34],
    ],
    24,
  )
  return g.geometry()
}
// What is seen between the sails.
export function hold() {
  const g = new Shape()
  for (const t of tiers)
    round(
      g,
      [
        [t.wide * 0.62, t.foot - 0.1],
        [t.wide * 0.72, t.foot + 0.5],
        [t.wide * 0.6, t.top - 0.1],
      ],
      40,
    )
  return g.geometry()
}

// The porch: two piers whose inner sides step back twice behind strings of small beads, a hood with
// cut corners, the frame of the door and of the relief, and four steps between two cheeks.
const east = (g: Shape, x: number, fn: () => void) => g.at(x, 0, 0, -90, fn)
// Local x runs to the north there, local z out to the avenue.
export function doorway(floors = false) {
  const g = new Shape(floors)
  const { front, half, floor, soffit, top, leaf } = porch
  const from = body.half - 0.3
  const pier = [
    [half - 0.03, front],
    [half, front - 0.03],
    [half, from],
  ]
  // From the outer edge inwards: [half, x] of each step.
  const inner = [
    [1.53, front],
    [1.53, front - 0.13],
    [1.36, front - 0.13],
    [1.36, front - 0.26],
    [1.27, front - 0.26],
    [1.1, leaf + 0.09],
    [1.1, leaf],
  ]
  east(g, 0, () => {
    for (const s of [-1, 1]) {
      const wall = (a: number[], b: number[], y0 = floor, y1 = soffit) => {
        const [p, q] = s > 0 ? [a, b] : [b, a]
        g.quad([s * p[0], y0, p[1]], [s * q[0], y0, q[1]], [s * q[0], y1, q[1]], [s * p[0], y1, p[1]])
      }
      const line = [...inner].reverse().concat(pier)
      for (let i = 1; i < line.length; i++) wall(line[i - 1], line[i])
      // The pier is solid inside, or the sun creeps in along its seam with the body.
      const [p, q] = [Math.min(s * 1.56, s * (half - 0.03)), Math.max(s * 1.56, s * (half - 0.03))]
      g.prism(
        [
          [p, front - 0.16],
          [q, front - 0.16],
          [q, body.half - 0.5],
          [p, body.half - 0.5],
        ],
        floor,
        soffit,
        true,
      )
      // Strings of beads on the outer edge and in both steps.
      for (const [x, z] of [
        [half - 0.02, front - 0.05],
        [1.505, front - 0.03],
        [1.335, front - 0.155],
      ])
        beads(g, s * x, z, floor, soffit)
      g.sunk(Math.min(s * 1.36, s * 1.4), Math.max(s * 1.36, s * 1.4), floor, soffit, front - 0.126)
      // The plate with the makers' names, too small to read in the print, stays blank.
      g.at(s * 1.68, 0, front, 0, () => g.block(0, 2.05, 0.006, 0.27, 0.72, 0.014))
    }
    // Hood: plate with a cut corner over a thinner one, coffers underneath.
    const hood = (o: number) => [
      [-half - 0.13 - o, from],
      [-half - 0.13 - o, front + 0.12],
      [-half + 0.27 - o * 0.4, front + 0.52 + o],
      [half - 0.27 + o * 0.4, front + 0.52 + o],
      [half + 0.13 + o, front + 0.12],
      [half + 0.13 + o, from],
    ]
    g.prism(hood(0), soffit, soffit + 0.06, true)
    g.prism(hood(0.035), soffit + 0.06, top - 0.05, true)
    g.prism(hood(0.0), top - 0.05, top, false)
    // Head of the recess.
    g.quad(
      [-1.1, 5.09, leaf + 0.09],
      [1.1, 5.09, leaf + 0.09],
      [1.1, soffit, leaf + 0.09],
      [-1.1, soffit, leaf + 0.09],
    )
  })
  east(g, 0, () => {
    // The frame round relief and door: a rounded edge, then upright reeds beside the door.
    const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
      g.prism(
        [
          [x0, z1],
          [x1, z1],
          [x1, z0],
          [x0, z0],
        ],
        y0,
        y1,
        true,
      )
    const z = leaf
    ;(box(-1.1, -1.02, 3.905, 5.125, z - 0.2, z + 0.06), box(1.02, 1.1, 3.905, 5.125, z - 0.2, z + 0.06))
    box(-1.02, 1.02, panel.foot + panel.high, 5.125, z - 0.2, z + 0.06)
    box(-1.1, 1.1, 3.905, panel.foot, z - 0.2, z + 0.075)
    box(-1.1, 1.1, 3.785, 3.905, z - 0.2, z + 0.03)
    box(-1.1, 1.1, 3.695, 3.785, z - 0.2, z + 0.01)
    g.at(0, 0, z + 0.01, 0, () => g.reeds(-1.1, 1.1, 3.7, 3.78, 84, 0.03))
    box(-1.02, 1.02, panel.foot, panel.foot + panel.high, z - 0.2, z - 0.045)
    for (const s of [-1, 1]) {
      const [a, b] = s > 0 ? [opening.half, 1.1] : [-1.1, -opening.half]
      box(a, b, floor, 3.695, z - 0.2, z)
      g.at(0, 0, z, 0, () => g.reeds(a, b, floor, 3.695, 5, 0.03))
    }
  })
  // Floor, steps and cheeks.
  const slab = (x0: number, x1: number, h: number, y0: number, y1: number) =>
    g.prism(
      [
        [x0, h],
        [x1, h],
        [x1, -h],
        [x0, -h],
      ],
      y0,
      y1,
    )
  slab(from - 0.6, steps.first - 3 * steps.tread, steps.half + 0.01, 0, floor)
  for (let k = 0; k < 3; k++) {
    const y = (floor * (k + 1)) / 4,
      x = steps.first - k * steps.tread
    // The lowest runs out in front of the cheeks.
    const h = k ? steps.half : steps.low
    slab(k ? from : steps.end, x - 0.015, h, 0, y - 0.03)
    slab(k ? from : steps.end - 0.5, x, k ? h : steps.half, y - 0.03, y)
    if (!k) slab(steps.end, x, h, y - 0.03, y)
  }
  for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [steps.half, steps.cheek] : [-steps.cheek, -steps.half]
    g.prism(
      [
        [from, b],
        [steps.end, b],
        [steps.end, a],
        [from, a],
      ],
      0,
      floor,
    )
  }
  return g.geometry()
}
// A string of flat beads between two fillets.
function beads(g: Shape, x: number, z: number, y0: number, y1: number) {
  const n = Math.round((y1 - y0) / 0.075),
    h = (y1 - y0) / n
  for (let i = 0; i < n; i++) g.block(x, y0 + i * h + h * 0.16, z, 0.05, h * 0.68, 0.075)
}

// Dark glass behind the gate and over it, with a bar where the gate ends.
export function glazing() {
  const g = new Shape()
  east(g, porch.leaf - 0.16, () =>
    g.quad(
      [-opening.half, porch.floor, 0],
      [opening.half, porch.floor, 0],
      [opening.half, opening.top, 0],
      [-opening.half, opening.top, 0],
    ),
  )
  const pane = g.geometry()
  pane.name = 'glazed window, tower door'
  return pane
}

// Brandt's gate, from the second print: two leaves between narrow fixed strips, each with five rows
// of small fans hung in bell-shaped curves, and buds between them.
export function gate() {
  const g = new Shape()
  const { floor, leaf } = porch
  const base = floor + 0.03,
    high = 1.83
  const wire = (pts: number[][], r: number, z = 0) =>
    g.cord(
      pts.map(([x, y]) => V(x, y, z)),
      r,
      6,
    )
  const bar = (x: number, y: number, w: number, h: number, d = 0.035) =>
    g.prism(
      [
        [x - w / 2, d / 2],
        [x + w / 2, d / 2],
        [x + w / 2, -d / 2],
        [x - w / 2, -d / 2],
      ],
      y,
      y + h,
      true,
    )
  const curl = (x: number, y: number, r: number, from: number, way: number, turns = 1.15) =>
    Array.from({ length: 17 }, (_, i) => {
      const t = i / 16,
        a = from + way * tau * turns * t,
        q = r * (1 - 0.72 * t)
      return [x + q * Math.cos(a), y + q * Math.sin(a)]
    })
  east(g, leaf - 0.09, () => {
    const post = opening.half - 0.12
    // Hinge posts with a big scroll, the meeting bar, and rails above and below.
    for (const s of [-1, 1]) {
      bar(s * post, base, 0.03, high, 0.04)
      bar(s * (opening.half - 0.012), base, 0.024, high, 0.04)
      wire(
        curl(s * (post + 0.062), base + high + 0.055, 0.055, s > 0 ? Math.PI : 0, s > 0 ? -1 : 1, 1.4),
        0.011,
      )
      // Small fans and rings climb the fixed strip.
      for (let k = 0; k < 11; k++) {
        const y = base + 0.08 + k * 0.158,
          x = s * (post + 0.063)
        fan(x, y + 0.05, 0.03, 0.05)
        wire(curl(x, y + 0.02, 0.018, 0, 1, 1), 0.005)
      }
    }
    bar(0, base, 0.045, high + 0.02, 0.05)
    for (const y of [base, base + 0.075, base + high - 0.03, base + high - 0.105])
      bar(0, y, 2 * post, 0.022, 0.03)
    for (const s of [-1, 1])
      for (const x of [0.2, 0.55])
        for (const y of [base + 0.03, base + high - 0.08])
          for (const e of [-1, 0, 1]) bar(s * x + e * 0.032, y, 0.018, 0.045, 0.02)
    const low = base + 0.1,
      pitch = (high - 0.21) / 5,
      wide = post - 0.04
    for (const s of [-1, 1])
      for (let k = 0; k < 5; k++) {
        const y = low + pitch * (k + 0.62)
        const X = (u: number) => s * (0.03 + wide * u)
        fan(X(0.5), y, 0.062, 0.115)
        // Half fans against the bars.
        ;(fan(X(0.045), y, 0.05, 0.1), fan(X(0.955), y, 0.05, 0.1))
        for (const u of [0.25, 0.75]) {
          const yb = low + pitch * (k + 0.1)
          bud(X(u), yb + 0.03)
          for (const e of [-1, 1]) {
            const reach = wide * 0.25
            // Out of the scroll under the bud, down and up in a bell to the fan beside it.
            wire(
              Array.from({ length: 21 }, (_, i) => {
                const t = i / 20
                const q = t * t * (3 - 2 * t)
                return [
                  X(u) + e * reach * (0.16 + 0.42 * t + 0.1 * Math.sin(Math.PI * t)),
                  yb - 0.01 + (pitch * 0.86 - 0.03) * q,
                ]
              }).concat([[X(u) + e * reach * 0.68, y + 0.095]]),
              0.0075,
            )
            wire(curl(X(u) + e * 0.024, yb - 0.005, 0.026, e > 0 ? 0 : Math.PI, e > 0 ? 1 : -1), 0.0065)
            wire(
              curl(X(u) + e * (reach - 0.03), y - 0.035, 0.03, e > 0 ? Math.PI : 0, e > 0 ? 1 : -1),
              0.0065,
            )
          }
        }
      }
  })
  // An open fan of seven ribs, hollow like a shell.
  function fan(x: number, y: number, w: number, h: number) {
    const n = 14
    const p = (i: number, q: number) => {
      const a = (i / n - 0.5) * 1.5
      const r = 0.35 + 0.65 * q
      return [
        x + (w / 0.68) * r * Math.sin(a) * q,
        y - h * 0.3 + h * r * (0.55 + 0.45 * Math.cos(a)) * q,
        0.012 + 0.012 * q + (i % 2 ? 0.006 : -0.004) * q,
      ]
    }
    g.sheet([0, 0.35, 0.7, 1].map((q) => Array.from({ length: n + 1 }, (_, i) => p(i, q))))
    g.sheet(
      [1, 0.7, 0.35, 0].map((q) =>
        Array.from({ length: n + 1 }, (_, i) => p(i, q)).map(([a, b, c]) => [a, b, c - 0.008]),
      ),
    )
  }
  function bud(x: number, y: number) {
    for (const [dy, r, h] of [
      [0, 0.012, 0.03],
      [0.03, 0.022, 0.012],
      [0.042, 0.019, 0.022],
      [0.064, 0.026, 0.014],
    ])
      bar(x, y + dy, 2 * r, h, 2 * r)
  }
  return g.geometry()
}
