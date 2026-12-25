import * as T from 'three'
import { thicket } from '../../plants/bedding.ts'
import { paper } from '../../kit/paintings.ts'
import { spread } from '../../kit/signs/block.ts'
import { elegance } from './elegancePlan.ts'
import { Form, raised, type XYZ } from './form.ts'

// The Pavillon de l'Élégance: a pale block on two fluted columns over a deep porch,
// with patterned walls to either side. The front follows the ministry's photograph
// 159174 and the patterned wall its neighbour 159571. Both are black and white, so
// the colours are inferred. The air photograph A-144_0025 shows the flat roof and its
// skylight. The west side follows the ministry's photograph 159555, whose camera was
// solved from the kiosk before it and the plan. The kiosk hides its southern half, which
// repeats the northern one, as the plan does. Nobody photographed the east side and the
// back: they carry on the plain wall and the cornice.
// Plumet's winged figures on the patterned walls are missing until they can be carved.
const { top, block, columns, step, hall, apse, annex, barrier, pots, potsAt } = elegance
const lime = 0xeee6d6
const iron = 0x25272a
type P = [number, number]
const sides = [-1, 1]
const window = { half: 2.18, sill: 4.33, head: 8 }
const frieze = 8.05

// The whole outline, with the front block, so that one cornice runs round it.
const outline: P[] = [
  [-block.half, block.front],
  [block.half, block.front],
  [block.half, hall.front],
  [hall.half, hall.front],
  [hall.half, hall.back],
  [apse.x1, hall.back],
  [apse.x1, apse.back],
  [apse.x0, apse.back],
  [apse.x0, hall.back],
  [-hall.half, hall.back],
  [-hall.half, hall.front],
  [-block.half, hall.front],
]
const box = (x0: number, y0: number, x1: number, y1: number) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
]

// The west side, seen from the avenue's kiosk, in metres north (-) and south (+) of its door.
const west = {
  door: -10.75,
  half: 1.96,
  head: 3.94,
  // Beside the door, on both sides: from, to, foot and head of every opening.
  loggia: [2.04, 4.55, 5.45, 7.95],
  high: [5, 6, 6.95, 7.8],
  low: [
    [4.95, 6.5, 0.9, 4.17],
    [6.85, 9.3, 0.9, 4.17],
  ],
  // The bay that carries the loggia: how far it stands out, its foot, and its pier.
  bay: { out: 0.42, from: 2.0, to: 4.6, foot: 4.24, top: 5.45, pier: 3.68 },
}
const westHoles = sides.flatMap((s) =>
  [west.loggia, west.high, ...west.low].map(([a, b, y0, y1]) =>
    box(west.door + Math.min(s * a, s * b), y0, west.door + Math.max(s * a, s * b), y1),
  ),
)

function walls(f: Form) {
  outline.forEach(([x, z], i) => {
    const [X, Z] = outline[(i + 1) % outline.length]
    const long = Math.hypot(X - x, Z - z)
    // The three faces of the front block hang over the porch.
    const hung = i === 0 || i === 1 || i === outline.length - 1
    f.at(x, 0, z, (Math.atan2(Z - z, X - x) * 180) / Math.PI, () => {
      f.use('limewash', lime)
      const wide = (at: number) => box(at - window.half, window.sill, at + window.half, window.head)
      const along = (u: number) => u - hall.back
      const holes =
        i === 0
          ? [wide(long / 2)]
          : i === outline.length - 3
            ? [
                wide(along(west.door)),
                box(along(west.door - west.half), 0.02, along(west.door + west.half), west.head),
                ...westHoles.map((hole) => hole.map(([u, y]) => [along(u), y])),
              ]
            : []
      f.slab(box(0, hung ? block.under : 0, long, frieze), -0.3, 0.3, holes)
      if (hung) f.box(long / 2, block.under, -0.24, long, 0.55, 0.48)
    })
  })
  // The cornice is one moulding, mitred at every corner.
  const profile: P[] = [
    [0, frieze],
    [0.03, frieze],
    [0.03, 8.72],
    [0.15, 8.78],
    [0.15, 9.05],
    [0.25, 9.11],
    [0.25, 9.45],
    [0.33, 9.51],
    [0.33, top],
    [-0.3, top],
    [-0.3, 9.3],
  ]
  const n = outline.length
  const out = outline.map(([x, z], i): P => {
    const [a, b] = [outline[(i + n - 1) % n], outline[(i + 1) % n]]
    const way = (p: P, q: P): P => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1])
      return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]
    }
    const [u, v] = [way(a, [x, z]), way([x, z], b)]
    return [u[0] + v[0], u[1] + v[1]]
  })
  const at = (i: number, [o, y]: P): [number, number, number] => [
    outline[i % n][0] + o * out[i % n][0],
    y,
    outline[i % n][1] + o * out[i % n][1],
  ]
  f.use('limewash', lime)
  for (let i = 0; i < n; i++)
    for (let k = 1; k < profile.length; k++)
      f.quad(at(i, profile[k - 1]), at(i + 1, profile[k - 1]), at(i + 1, profile[k]), at(i, profile[k]))
  // Flat roof, a little higher over the front, round one long skylight.
  f.use('zinc', 0x8b9093)
  const flat = (x0: number, x1: number, z0: number, z1: number, y: number) =>
    f.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0])
  flat(-hall.half, hall.half, hall.back, hall.front, 9.32)
  flat(apse.x0, apse.x1, apse.back, hall.back, 9.32)
  flat(-block.half, block.half, hall.front, block.front, 9.45)
  f.box(0, 9.32, hall.front, 2 * block.half, 0.13, 0.04)
  const [w, d, z] = [5, 5.6, -11]
  f.box(0, 9.3, z, 2 * w, 0.42, 2 * d)
  f.use('pane', 0x6f7c80)
  for (const s of sides) {
    const [a, b] = [s * (w - 0.1), z + s * (d - 0.1)]
    f.quad([a, 9.73, b], [a, 9.73, 2 * z - b], [0, 10.35, 2 * z - b], [0, 10.35, b])
    f.use('zinc', 0x8b9093)
    const end = z + s * (d - 0.1)
    f.tri([-s * (w - 0.1), 9.73, end], [s * (w - 0.1), 9.73, end], [0, 10.35, end])
    for (let i = 0; i <= 12; i++) {
      const at = z - d + 0.1 + ((2 * d - 0.2) * i) / 12
      f.bar([s * (w - 0.1), 9.75, at], [0, 10.37, at], 0.035)
    }
    f.use('pane', 0x6f7c80)
  }
  // A low room behind.
  f.use('limewash', lime)
  const mid = (apse.x1 + annex.x1) / 2
  f.box(mid, 0, (hall.back + annex.back) / 2, annex.x1 - apse.x1, annex.top, hall.back - annex.back)
}

function porch(f: Form) {
  f.use('stone', 0xcfc6b4)
  f.box(0, 0, step.front / 2 - 0.1, 2 * step.half, step.rise, step.front + 0.2, 0.012)
  // The wall behind stands forward of the patterned ones.
  f.use('limewash', lime, 0.97)
  const door = { half: 1.27, head: 3.6 }
  const half = block.half - 0.05
  const hexagon = (s: number, w: number, h: number) =>
    [
      [-1, 0.5],
      [-1, -0.5],
      [0, -1],
      [1, -0.5],
      [1, 0.5],
      [0, 1],
    ].map(([a, b]) => [s * 3.4 + a * w, 2.47 + b * h * (Math.abs(b) === 1 ? 1 : 1.52)])
  f.slab(
    [
      [-half, 0],
      [-door.half, 0],
      [-door.half, door.head],
      [door.half, door.head],
      [door.half, 0],
      [half, 0],
      [half, block.ceiling],
      [-half, block.ceiling],
    ],
    -0.4,
    0.4,
  )
  f.use('plaster', lime, 0.95)
  f.quad(
    [-half, block.ceiling, 0],
    [half, block.ceiling, 0],
    [half, block.ceiling, block.front - 0.3],
    [-half, block.ceiling, block.front - 0.3],
  )
  // Out of sight over the ceiling, and let into the walls all round. Without this thickness
  // the sun found the seam and drew a row of teeth along it.
  f.box(0, block.ceiling + 0.004, (block.front - 0.5) / 2, 2 * block.half - 0.1, 0.4, block.front + 0.4)
  // Six-sided cases on the wall.
  for (const s of sides) {
    f.use('metal', iron)
    f.slab(hexagon(s, 0.35, 0.84), 0, 0.05, [hexagon(s, 0.29, 0.77)])
    f.use('metal', 0x2b2f31)
    f.slab(hexagon(s, 0.3, 0.78), 0.012, 0.006)
  }
  // Two dark leaves behind an iron lattice, shut.
  f.use('metal', 0x17191b)
  f.slab(box(-door.half, step.rise, door.half, door.head), -0.3, 0.01)
  f.use('metal', iron)
  for (const s of sides) {
    const [a, b] = [0.012, door.half]
    for (const x of [a, b - 0.05])
      f.box(s * (x + 0.025), step.rise, -0.26, 0.05, door.head - step.rise, 0.05)
    for (let i = 0; i < 9; i++)
      f.box(s * (0.17 + i * 0.123), step.rise, -0.262, 0.014, door.head - step.rise, 0.02)
    for (let i = 0; i <= 14; i++)
      f.box(
        (s * (a + b)) / 2,
        step.rise + ((door.head - step.rise - 0.03) * i) / 14,
        -0.258,
        b - a,
        0.03,
        0.03,
      )
    f.use('metal', 0xb9b3a2)
    f.tube(
      [
        [s * 0.1, 1.05, -0.22],
        [s * 0.1, 1.09, -0.17],
        [s * 0.1, 1.42, -0.17],
        [s * 0.1, 1.46, -0.22],
      ],
      0.012,
    )
    f.use('metal', iron)
  }
  // The name over the door. The plate only shows that a line of letters stood there.
  f.use('metal', 0x8f8b80)
  f.at(0, 3.82, 0, 0, () =>
    raised(f, spread("PAVILLON DE L'ÉLÉGANCE", 0, 0, 2.86, 0.19, 0.028), 0, 0.03),
  )
  // Glass canopy that tilts up from the wall on an iron frame.
  const canopy = (u: number, t: number): [number, number, number] => [
    u * (1 + 0.42 * t),
    4.16 + 0.24 * t,
    0.02 + 1.2 * t,
  ]
  f.use('metal', iron)
  for (let i = 0; i <= 8; i++)
    f.bar(canopy(-1 + i / 4, 0), canopy(-1 + i / 4, 1), i % 8 ? 0.02 : 0.04, 0.04)
  for (const t of [0, 0.5, 1]) f.bar(canopy(-1, t), canopy(1, t), 0.04, 0.03)
  f.use('pane', 0xaab4b4)
  f.quad(canopy(-1, 1), canopy(1, 1), canopy(1, 0), canopy(-1, 0))
  f.quad(canopy(-1, 0), canopy(1, 0), canopy(1, 1), canopy(-1, 1))
  // Fluted columns without base or capital.
  f.use('stone', lime)
  for (const s of sides)
    f.lathe(
      s * columns.x,
      columns.z,
      [
        [step.rise, columns.r],
        [step.rise, columns.r],
        [block.under, columns.r * 0.96],
        [block.under, columns.r * 0.96],
      ],
      96,
      0.022,
      20,
    )
  // White barrier of crossed bars.
  f.use('wood', 0xf1ece0)
  for (let i = 1; i < barrier.length; i++) {
    const [a, b] = [barrier[i - 1], barrier[i]]
    const [lo, hi] = [step.rise + 0.09, step.rise + 0.98]
    for (const y of [lo, hi]) f.bar([a, y, columns.z], [b, y, columns.z], 0.05, 0.05)
    f.bar([a, lo, columns.z], [b, hi, columns.z], 0.045, 0.035)
    f.bar([a, hi, columns.z + 0.02], [b, lo, columns.z + 0.02], 0.045, 0.035)
  }
  for (const x of barrier) f.box(x, step.rise, columns.z, 0.06, 1.02, 0.06, 0.004)
  // Boxes for the shrubs.
  for (const x of pots) {
    f.use('wood', 0x6d6a5c, f.vary(0.08))
    f.box(x, step.rise + 0.05, potsAt, 0.44, 0.4, 0.44, 0.012)
    for (const s of sides) f.box(x + s * 0.17, step.rise, potsAt, 0.05, 0.06, 0.4)
    f.use('roughcast', 0x4a3f30)
    f.box(x, step.rise + 0.45, potsAt, 0.38, 0.01, 0.38)
  }
}

// Wide window with pale blinds, and the bowed balcony before it.
function balcony(f: Form) {
  const { half, sill, head } = window
  const z = block.front
  f.use('plaster', 0xe7e0d0)
  f.slab(box(-half, sill, half, head), z - 0.27, 0.01)
  f.use('pane', 0xdfe8e6)
  f.slab(box(-half, sill, half, head), z - 0.19, 0.006)
  f.use('metal', 0x3a3b3c)
  for (const x of [-half + 0.02, -1.6, 0, 1.6, half - 0.02])
    f.box(x, sill, z - 0.17, 0.05, head - sill, 0.06)
  for (const x of [-0.8, 0.8]) f.box(x, sill, z - 0.17, 0.045, 2.75, 0.05)
  for (const y of [sill, 7.05, head - 0.05]) f.box(0, y, z - 0.168, 2 * half, 0.05, 0.062)
  const n = 40
  const bow = (t: number, grow = 0): P => {
    const a = Math.PI * t
    return [-(half + grow) * Math.cos(a), z + (0.72 + grow) * Math.sin(a) ** 0.8]
  }
  // Floor of the balcony with a rounded lip.
  f.use('limewash', lime)
  const lip: P[] = [
    [-0.5, 4.06],
    [-0.12, 4.09],
    [0, 4.18],
    [0.03, 4.24],
    [0.03, 4.3],
    [-0.02, 4.33],
    [-0.75, 4.33],
  ]
  for (let i = 0; i < n; i++)
    for (let k = 1; k < lip.length; k++) {
      const p = (j: number, [o, y]: P): [number, number, number] => {
        const [x, d] = bow(j / n)
        const s = o < -0.2 ? Math.max(0, 1 + o / 0.72) : 1
        return o < -0.2
          ? [x * (0.6 + 0.4 * s), y, z - 0.02 + (d - z) * s]
          : [x * (1 + o / half), y, d + o]
      }
      f.quad(p(i, lip[k - 1]), p(i + 1, lip[k - 1]), p(i + 1, lip[k]), p(i, lip[k]))
    }
  const rail = (y: number, r: number) =>
    f.tube(
      Array.from({ length: n + 1 }, (_, i) => {
        const [x, d] = bow(i / n, -0.05)
        return [x, y, d] as [number, number, number]
      }),
      r,
      6,
    )
  f.use('metal', iron)
  rail(4.42, 0.014)
  rail(5.3, 0.022)
  // Bars by equal steps along the curve, and a closed panel in the middle.
  const path = Array.from({ length: 401 }, (_, i) => bow(i / 400, -0.05))
  let run = 0,
    next = 0
  path.forEach(([x, d], i) => {
    if (i) run += Math.hypot(x - path[i - 1][0], d - path[i - 1][1])
    if (run < next) return
    next += 0.12
    if (Math.abs(x) > 0.86) f.box(x, 4.42, d, 0.022, 0.88, 0.022)
  })
  const front = path.filter(([x], i) => Math.abs(x) < 0.86 && i % 4 === 0)
  for (let i = 1; i < front.length; i++) {
    const [a, b] = [front[i - 1], front[i]]
    f.quad([a[0], 4.42, a[1]], [b[0], 4.42, b[1]], [b[0], 5.24, b[1]], [a[0], 5.24, a[1]])
    f.quad([b[0], 4.42, b[1]], [a[0], 4.42, a[1]], [a[0], 5.24, a[1]], [b[0], 5.24, b[1]])
    f.box(a[0], 4.42, a[1] + 0.012, 0.016, 0.82, 0.016)
  }
  // Only a pale oval can be made out on the panel.
  f.use('metal', 0x9a9484)
  f.tube(
    Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * 2 * Math.PI
      return [0.17 * Math.sin(a), 4.85 + 0.27 * Math.cos(a), z + 0.7]
    }),
    0.022,
  )
}

// The walls beside the porch are covered with small leaves, laid in rows like the scales of
// a fish: 00159571. Each is a round-headed shield that stands off the wall at its point.
function scales(f: Form, x0: number, y0: number, x1: number, y1: number, z: number) {
  const [across, down] = [0.31 / 4, 0.31 / 6]
  // Place on the wall and height over it, round the edge from the point.
  const edge: [number, number, number][] = [
    [0, -0.041, 0.017],
    [0.026, -0.011, 0.012],
    [0.031, 0.008, 0.006],
    [0.021, 0.027, 0.002],
    [0, 0.034, 0.001],
    [-0.021, 0.027, 0.002],
    [-0.031, 0.008, 0.006],
    [-0.026, -0.011, 0.012],
  ]
  const facing = edge.map(([u, v]) =>
    new T.Vector3(0.32 * Math.sign(u) * (Math.abs(u) / 0.031), 0.3 + 6 * v, 1).normalize(),
  )
  const front = new T.Vector3(0, 0.12, 1).normalize()
  // The same places as in the picture that stands behind them: src/kit/paintings.ts.
  for (let j = Math.ceil((y0 - 0.031) / down); ; j++) {
    const y = j * down + 0.0308
    if (y + 0.036 > y1) break
    const lag = j % 2 ? 0.5 : 0
    for (let i = Math.ceil((x0 + 0.032) / across - lag); (i + lag) * across < x1 - 0.032; i++) {
      const x = (i + lag) * across
      if (y - 0.043 < y0) continue
      f.use('stone', 0xc9bfae, f.vary(0.05))
      const at = ([u, v, up]: [number, number, number]): XYZ => [x + u, y + v, z + up]
      const middle = at([0, 0.002, 0.0155])
      edge.forEach((a, k) => {
        const n = (k + 1) % edge.length
        f.tri(middle, at(a), at(edge[n]), [front, facing[k], facing[n]])
      })
      // The two lower sides are cut back to the wall.
      for (const [a, b] of [
        [edge[7], edge[0]],
        [edge[0], edge[1]],
      ])
        f.quad(at([a[0], a[1], 0]), at([b[0], b[1], 0]), at(b), at(a))
    }
  }
}

const panel = { x0: 4.72, x1: 7.17, y0: 0.74, y1: 7.7 }
function wings(f: Form) {
  for (const s of sides) {
    const mid = (s * (panel.x0 + panel.x1)) / 2,
      wide = panel.x1 - panel.x0
    // Flat border round the pattern.
    f.use('limewash', lime)
    f.at(0, 0, hall.front, 0, () => {
      f.box((s * (panel.x1 + hall.half)) / 2, 0, 0.02, hall.half - panel.x1, frieze, 0.05, 0.006)
      f.box(mid, panel.y1, 0.02, wide, frieze - panel.y1, 0.05)
      // The ledge that the figures knelt on.
      f.use('stone', 0xa39c8c, f.vary(0.03))
      f.box(mid, 0, 0.16, wide, panel.y0, 0.38, 0.015)
    })
  }
}

// The side towards the kiosk: a wide door under a bowed balcony like the one in front,
// a loggia over a pier to either side, and dark windows between flat pilasters.
function westSide(f: Form) {
  f.at(-hall.half, 0, west.door, 90, () => {
    const { bay, half, head } = west
    // A lining inside the wall. The sun stands behind this side in the morning, and without
    // it the light creeps along every edge that turns a little upwards.
    f.use('limewash', lime)
    f.slab(box(-10.3, 0, 10.3, frieze), -0.75, 0.04)
    f.at(0, 0, -block.front, 0, () => balcony(f))
    // Three leaves of pale iron before the dark, shut.
    f.use('metal', 0x15171a)
    f.slab(box(-half, 0, half, head), -0.28, 0.01)
    const leaf = (2 * half) / 3
    for (let k = 0; k < 3; k++) {
      const x0 = -half + k * leaf
      f.use('metal', 0xbdb8ab)
      for (const x of [x0 + 0.025, x0 + leaf - 0.025]) f.box(x, 0.04, -0.17, 0.045, head - 0.06, 0.045)
      for (const y of [0.04, 0.32, head - 0.62, head - 0.07])
        f.box(x0 + leaf / 2, y, -0.17, leaf - 0.05, 0.04, 0.04)
      // Upright bars that swing out and in again, so that long drops stand between them.
      const bars = 6,
        gap = (leaf - 0.05) / bars,
        rows = 6,
        [y0, y1] = [0.36, head - 0.62]
      for (let i = 0; i < bars; i++)
        for (const t of sides)
          f.tube(
            Array.from({ length: rows * 6 + 1 }, (_, j): XYZ => {
              const v = j / (rows * 6)
              const swing = 0.5 - 0.5 * Math.cos(2 * Math.PI * (v * rows + (i % 2) / 2))
              return [
                x0 + 0.025 + (i + 0.5) * gap + t * gap * (0.08 + 0.4 * swing),
                y0 + (y1 - y0) * v,
                -0.17,
              ]
            }),
            0.009,
            5,
          )
    }
    f.use('stone', 0xcfc6b4)
    f.box(0, 0, 0.2, 2 * half + 0.5, 0.15, 0.7, 0.012)
    for (const s of sides) {
      const span = (a: number, b: number, y0: number, y1: number, z: number, d: number, e = 0.008) =>
        f.box((s * (a + b)) / 2, y0, z, b - a, y1 - y0, d, e)
      f.use('limewash', lime)
      span(bay.from, bay.to, bay.foot, bay.top, bay.out / 2, bay.out)
      span(bay.pier, bay.to, 0, bay.foot, bay.out / 2, bay.out)
      // Broad pilasters with shallow flutes at the corner and between the windows.
      span(6.5, 6.85, 0, 5.2, 0.03, 0.06)
      const corner = [9.3, 10.35]
      span(corner[0], corner[1], 0, frieze, 0.03, 0.08)
      for (let i = 0; i < 4; i++)
        span(
          corner[0] + 0.09 + i * 0.25,
          corner[0] + 0.25 + i * 0.25,
          0.5,
          frieze - 0.3,
          0.07,
          0.05,
          0.02,
        )
      // Band of long stones over the lower windows.
      for (const [y0, y1] of [
        [4.17, 4.64],
        [4.65, 5.2],
      ])
        for (const [a, b] of [
          [4.95, 6.1],
          [6.11, 7.9],
          [7.91, 9.3],
        ]) {
          f.use('limewash', lime, f.vary(0.03))
          span(a, b, y0, y1, 0.015, 0.05, 0.006)
        }
      // Dark glass, with thin bars, and the pale post in the loggia.
      for (const [a, b, y0, y1] of [west.loggia, west.high, ...west.low]) {
        f.use('metal', 0x1d1f21)
        f.slab(box(Math.min(s * a, s * b), y0, Math.max(s * a, s * b), y1), -0.27, 0.01)
        f.use('pane', 0xaab4b4)
        f.slab(box(Math.min(s * a, s * b), y0, Math.max(s * a, s * b), y1), -0.2, 0.006)
        f.use('metal', 0x3a3b3c)
        for (const x of b - a > 1.2 ? [a + 0.02, (a + b) / 2, b - 0.02] : [a + 0.02, b - 0.02])
          span(x - 0.025, x + 0.025, y0, y1, -0.18, 0.05, 0)
        for (const y of [y0, y0 + 0.66 * (y1 - y0), y1 - 0.045])
          span(a, b, y, y + 0.045, -0.178, 0.05, 0)
      }
      f.use('limewash', lime)
      f.lathe(s * 3.32, -0.05, [
        [bay.top, 0.14],
        [west.loggia[3], 0.14],
      ])
    }
    // A dark board on the wall by the door. Its words cannot be read.
    f.use('wood', 0x35332f)
    f.box(-2.42, 3, 0.03, 0.78, 0.84, 0.05, 0.006)
  })
}

export function eleganceLeaves() {
  const f = new Form(59)
  for (const s of sides) {
    const [a, b] = s < 0 ? [-panel.x1, -panel.x0] : [panel.x0, panel.x1]
    scales(f, a, panel.y0, b, panel.y1, hall.front + 0.012)
  }
  return f
}

export function elegancePavilion() {
  const f = new Form(58)
  walls(f)
  porch(f)
  balcony(f)
  wings(f)
  westSide(f)
  return f
}

export function eleganceGarden() {
  // Small leaves in rows cover both walls. One tile of the paper is 0.31 m. From near by
  // eleganceLeaves stands before it.
  const points: number[] = [],
    uv: number[] = [],
    index: number[] = []
  for (const s of sides) {
    const [a, b] = s < 0 ? [-panel.x1, -panel.x0] : [panel.x0, panel.x1]
    const k = points.length / 3
    for (const [x, y] of box(a, panel.y0, b, panel.y1)) {
      points.push(x, y, hall.front + 0.012)
      uv.push(x / 0.31, y / 0.31)
    }
    index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  paper('elegance-leaves', points, uv, index, { tone: 0xc9bfae })
  for (const x of pots)
    thicket('laurel', [x - 0.08, potsAt], [x + 0.08, potsAt], 3, {
      y: step.rise + 0.42,
      size: 0.62,
      depth: 0.12,
    })
  // Beds along both sides and behind, as the plan draws them.
  thicket('laurel', [9.5, -20.5], [9.5, -1], 26, { size: 0.95, depth: 1.1, uneven: 0.4 })
  thicket('foliage', [10.2, -20.5], [10.2, -1], 34, { size: 0.5, depth: 0.7 })
  thicket('foliage', [-9.15, -5.6], [-9.15, -0.8], 22, { size: 0.75, depth: 0.5, uneven: 0.4 })
  thicket('foliage', [-9.15, -20.6], [-9.15, -15.4], 24, { size: 0.75, depth: 0.5, uneven: 0.4 })
  thicket('laurel', [9, -24.5], [6, -25.5], 7, { size: 1.3, depth: 1.2, uneven: 0.4 })
}
