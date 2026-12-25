import { Form, type XYZ } from '../cours/form.ts'
import { bush } from '../../plants/gardens.ts'
import { restaurant } from './restaurantPlan.ts'
import { sash } from './souks.ts'

// The village restaurant. The air photographs A-144_0024 and A-144_0026 show two
// square towers with a pale rim, a raised hall between them, and a low roof
// round it that comes forward over the river. The postcard shows the balcony on
// its brackets, the battens of the roof, the flagpoles and the way through
// below. Windows, blinds and the side towards the village are inferred.
const pale = 0xd8d0c0
const lower = 0xb9ae9c
const timber = 0x4b3a2c
const sheet = 0xb7b2a6
const { x0, x1, z0, z1, mid, front, foot, tip, floor: F, quay, store, court, piers } = restaurant
const rect = (a: number, b: number, c: number, d: number) => [
  [a, c],
  [b, c],
  [b, d],
  [a, d],
]
type P2 = readonly [number, number]
// Eaves and the foot of the hall, with the height of the roof at each.
const eave = { x0: 27.9, x1: 56.8, z0: 28.5, z1: 43.95, y: 2.5 }
const inner = { x0: 32.5, x1: 52.4, z0: 33.2, z1: 39.4, y: 3.8 }
const fall = (inner.y - eave.y) / (eave.z1 - inner.z1)
const long = { z: 45.7, y: eave.y - fall * (45.7 - eave.z1) }

// One slope: its eave from a to b, its upper edge from d to c, as seen from
// below the eave. Battens run down it and end beyond the eave.
function slope(f: Form, a: XYZ, b: XYZ, c: XYZ, d: XYZ) {
  const lerp = (p: XYZ, q: XYZ, t: number): XYZ => [
    p[0] + (q[0] - p[0]) * t,
    p[1] + (q[1] - p[1]) * t,
    p[2] + (q[2] - p[2]) * t,
  ]
  f.use('zinc', sheet)
  f.quad(a, b, c, d)
  const under = (p: XYZ): XYZ => [p[0], p[1] - 0.14, p[2]]
  f.use('wood', timber)
  f.quad(under(b), under(a), under(d), under(c))
  f.quad(under(a), under(b), b, a)
  const wide = Math.hypot(b[0] - a[0], b[2] - a[2])
  const along: XYZ = [(b[0] - a[0]) / wide, 0, (b[2] - a[2]) / wide]
  const out: XYZ = [-along[2], 0, along[0]]
  const deep = (p: XYZ) => (p[0] - a[0]) * out[0] + (p[2] - a[2]) * out[2]
  const [s0, s1] = [d, c].map((p) => (p[0] - a[0]) * along[0] + (p[2] - a[2]) * along[2])
  const n = Math.round(wide / 0.36)
  f.use('zinc', sheet, 0.94)
  for (let i = 0; i <= n; i++) {
    const s = 0.03 + ((wide - 0.06) * i) / n
    // Where the batten meets the hip or the upper edge.
    const t = s < s0 ? s / s0 : s > s1 ? (wide - s) / (wide - s1) : 1
    if (t < 0.04) continue
    const foot = lerp(a, b, s / wide)
    const back = deep(d) * t
    const top: XYZ = [foot[0] + out[0] * back, foot[1] + (d[1] - a[1]) * t, foot[2] + out[2] * back]
    const w = 0.028
    const [h, over] = [0.055, 0.07]
    const lip: XYZ = [foot[0] + out[0] * over, foot[1] - 0.02, foot[2] + out[2] * over]
    const side = (p: XYZ, e: number, y: number): XYZ => [
      p[0] + along[0] * e * w,
      p[1] + y,
      p[2] + along[2] * e * w,
    ]
    f.quad(side(lip, -1, h), side(lip, 1, h), side(top, 1, h), side(top, -1, h))
    f.quad(side(lip, 1, 0), side(top, 1, 0), side(top, 1, h), side(lip, 1, h))
    f.quad(side(top, -1, 0), side(lip, -1, 0), side(lip, -1, h), side(top, -1, h))
    f.quad(side(lip, -1, -0.02), side(lip, 1, -0.02), side(lip, 1, h), side(lip, -1, h))
  }
}
function roofs(f: Form) {
  const { x0: a, x1: b, z0: n, z1: s, y } = eave
  const { x0: p, x1: q, z0: m, z1: t, y: h } = inner
  const [l, r] = [mid[0] - 0.1, mid[1] + 0.1]
  // South, in three lengths of one plane.
  slope(f, [a, y, s], [l, y, s], [l, h, t], [p, h, t])
  slope(f, [l, long.y, long.z], [r, long.y, long.z], [r, h, t], [l, h, t])
  slope(f, [r, y, s], [b, y, s], [q, h, t], [r, h, t])
  f.use('wood', timber)
  for (const [x, e] of [
    [l, -1],
    [r, 1],
  ] as const) {
    const [u, v]: XYZ[] = [
      [x + e * 0.01, y, s],
      [x + e * 0.01, long.y, long.z],
    ]
    const drop = (k: XYZ): XYZ => [k[0], k[1] - 0.14, k[2]]
    e < 0 ? f.quad(drop(u), drop(v), v, u) : f.quad(drop(v), drop(u), u, v)
  }
  // West, north, and the short east side beyond the terrace.
  slope(f, [a, y, n], [a, y, s], [p, h, t], [p, h, m])
  slope(f, [court.x, y, n], [a, y, n], [p, h, m], [court.x, h, m])
  const e = eave.y + ((court.x - b) / (q - b)) * (h - y)
  slope(f, [b, y, s], [b, y, court.z], [court.x, e, court.z], [q, h, t])
  // Gable ends over the terrace, 12 cm of wall.
  f.use('plaster', pale, 0.97)
  f.at(0, 0, court.z, 180, () =>
    f.slab(
      [
        [-b, y - 0.14],
        [-court.x, y - 0.14],
        [-court.x, e],
        [-b, y],
      ],
      -0.12,
      0.12,
      [],
      true,
    ),
  )
  f.at(court.x, 0, 0, 270, () =>
    f.slab(
      [
        [-m, y - 0.14],
        [-n, y - 0.14],
        [-n, y],
        [-m, h],
      ],
      -0.12,
      0.12,
      [],
      true,
    ),
  )
  // Flat sheet about the hall, then the hall itself with a band of windows.
  f.use('zinc', sheet, 0.96)
  f.quad([p, h, t], [q, h, t], [q, h, m], [p, h, m])
  const hall = { x0: 35.5, x1: 50.8, z0: 32.95, z1: 38.9 }
  f.use('plaster', pale, 0.96)
  f.box(
    (hall.x0 + hall.x1) / 2,
    h - 0.02,
    (hall.z0 + hall.z1) / 2,
    hall.x1 - hall.x0 - 0.1,
    0.9,
    hall.z1 - hall.z0 - 0.1,
  )
  for (const [z, turn] of [
    [hall.z1, 0],
    [hall.z0, 180],
  ] as const)
    f.at((hall.x0 + hall.x1) / 2, h, z, turn, () => {
      for (let i = 0; i < 9; i++) {
        const c = (i - 4) * 1.66
        sash(f, c - 0.76, c + 0.76, 0.16, 0.74, 0, 3, 1)
      }
    })
  const o = 0.42
  const top = h + 0.86
  const [u0, u1, v0, v1] = [hall.x0 - o, hall.x1 + o, hall.z0 - o, hall.z1 + o]
  const [ridge, zm] = [top + 0.62, (v0 + v1) / 2]
  const [g, k]: XYZ[] = [
    [u0 + 2.6, ridge, zm],
    [u1 - 2.6, ridge, zm],
  ]
  f.use('wood', timber)
  f.quad([u0, top, v0], [u1, top, v0], [u1, top, v1], [u0, top, v1])
  // Broad boards along its length, each lapped over the one below.
  const rows = 9
  for (const s of [-1, 1])
    for (let i = 0; i < rows; i++) {
      const at = (t: number, lift: number): [XYZ, XYZ] => {
        const z = s > 0 ? v1 + (zm - v1) * t : v0 + (zm - v0) * t
        return [
          [u0 + 2.6 * t, top + 0.1 + 0.52 * t + lift, z],
          [u1 - 2.6 * t, top + 0.1 + 0.52 * t + lift, z],
        ]
      }
      const [A, B] = at(i / rows, 0.035)
      const [D, C] = at((i + 1) / rows, 0)
      const [E, G] = at(i / rows, i ? 0 : -0.1)
      f.use('zinc', sheet, f.vary(0.05))
      s > 0 ? f.quad(A, B, C, D) : f.quad(B, A, D, C)
      s > 0 ? f.quad(E, G, B, A) : f.quad(G, E, A, B)
    }
  f.use('zinc', sheet, 0.97)
  const w = top + 0.1
  f.tri([u0, w, v0], [u0, w, v1], g)
  f.tri([u1, w, v1], [u1, w, v0], k)
  f.quad([u0, top, v0], [u0, top, v1], [u0, w, v1], [u0, w, v0])
  f.quad([u1, top, v1], [u1, top, v0], [u1, w, v0], [u1, w, v1])
  f.tube(
    [
      [g[0], ridge + 0.02, zm],
      [k[0], ridge + 0.02, zm],
    ],
    0.06,
    6,
  )
}
function towers(f: Form) {
  for (const [x, z] of [
    [33.95, 34.6],
    [51.55, 34.5],
  ]) {
    const [w, top] = [2.5, 8.6]
    const t = 0.24
    f.use('plaster', pale)
    f.at(x, 0, z, 0, () => {
      for (const [turn, l] of [
        [0, w],
        [180, w],
        [90, w - 2 * t],
        [270, w - 2 * t],
      ])
        f.at(0, 0, 0, turn, () => f.box(0, F, w / 2 - t / 2, l, top - F, t, 0.012))
      f.use('plaster', 0x4b443b)
      f.box(0, top - 0.7, 0, w - 2 * t, 0.06, w - 2 * t)
      f.use('stone', 0xdcd6c8)
      for (const s of [-1, 1]) {
        f.box(0, top, s * (w / 2 - 0.15), w + 0.2, 0.16, 0.44, 0.025)
        f.box(s * (w / 2 - 0.15), top, 0, 0.44, 0.16, w - 0.68, 0.025)
      }
    })
  }
}
// A wall of windows between posts, seen from outside, x from a to b.
function glazed(f: Form, a: number, b: number, bays: number, top: number, boards = timber) {
  const sill = F + 0.86
  f.use('plaster', pale)
  f.slab(rect(a, b, F - 0.1, sill), -0.22, 0.22, [], true)
  f.use('wood', timber)
  f.box((a + b) / 2, sill, -0.06, b - a, 0.07, 0.26, 0.012)
  // The postcard shows one low row of lights and dark boards from there to the eave.
  const head = sill + 1.12
  f.box((a + b) / 2, head, -0.08, b - a, 0.12, 0.22, 0.012)
  const step = (b - a) / bays
  for (let i = 0; i <= bays; i++)
    f.box(a + i * step, sill + 0.07, -0.1, 0.17, top - 0.07 - sill, 0.2, 0.012)
  for (let i = 0; i < bays; i++) {
    const [p, q] = [a + i * step + 0.085, a + (i + 1) * step - 0.085]
    sash(f, p, q, sill + 0.07, head, -0.13, Math.max(2, Math.round((q - p) / 0.78)), 1)
    const n = Math.round((q - p) / 0.16)
    for (let k = 0; k < n; k++) {
      f.use('wood', boards, f.vary(0.09))
      f.box(
        p + ((k + 0.5) * (q - p)) / n,
        head + 0.12,
        -0.13,
        (q - p) / n - 0.008,
        top - head - 0.12,
        0.04,
        0.005,
      )
    }
  }
}
function rooms(f: Form) {
  const wall = (x: number, z: number, turn: number, fn: () => void) => f.at(x, 0, z, turn, fn)
  const under = eave.y + 0.02
  // River front: two ends that stand back, and the long middle.
  wall(0, z1, 0, () => {
    glazed(f, x0, mid[0], 2, under)
    glazed(f, mid[1], x1, 2, under)
  })
  wall(0, front - 0.2, 0, () => glazed(f, mid[0], mid[1], 7, long.y + 0.16))
  f.use('plaster', pale)
  for (const x of [mid[0], mid[1]])
    f.box(x, F - 0.1, (z1 + front) / 2 - 0.2, 0.34, 3.6, front - z1 + 0.4, 0.015)
  wall(x0, 0, 90, () => glazed(f, z0, z1, 4, under + 0.24, 0xd9d1bf))
  wall(x1, 0, 270, () => glazed(f, -z1, -court.z, 3, under + 0.26))
  // Towards the village, with the door of the terrace.
  const plain = (a: number, b: number, holes: P2[], door?: P2) => {
    const list = [
      ...holes.map(([p, q]) => rect(p, q, F + 0.95, F + 2.7)),
      ...(door ? [rect(door[0], door[1], F, F + 2.5)] : []),
    ]
    f.use('plaster', pale)
    f.slab(rect(a, b, F - 0.6, under + 0.14), -0.26, 0.26, list, true)
    for (const [p, q] of holes) {
      sash(f, p, q, F + 0.95, F + 2.7, -0.15, 3, 4)
      f.use('stone', 0xcdc5b4)
      f.box((p + q) / 2, F + 0.88, 0.02, q - p + 0.16, 0.07, 0.22, 0.012)
    }
    if (door) sash(f, door[0], door[1], F + 0.02, F + 2.5, -0.15, 4, 5)
  }
  wall(0, z0, 180, () =>
    plain(
      -court.x,
      -x0,
      [
        [-50.6, -48.9],
        [-41.8, -40.1],
        [-37.4, -35.7],
        [-33, -31.3],
      ],
      [-46.1, -44.3],
    ),
  )
  wall(court.x, 0, 270, () => plain(-court.z, -z0, [], [-34.4, -31.4]))
  wall(0, court.z, 180, () => plain(-x1, -court.x, [[-54.9, -53.4]]))
  // The room seen through the panes: a floor, a back wall and a ceiling.
  f.use('wood', 0x54402f)
  f.quad(
    [x0 + 0.3, F, z1 - 0.2],
    [x1 - 0.3, F, z1 - 0.2],
    [x1 - 0.3, F, court.z],
    [x0 + 0.3, F, court.z],
  )
  f.use('plaster', 0x5b5145)
  f.quad([x0 + 0.3, F, 38], [x1 - 0.3, F, 38], [x1 - 0.3, under, 38], [x0 + 0.3, under, 38])
  f.quad(
    [x0 + 3, F, z1 - 0.3],
    [x0 + 3, F, z0 + 0.3],
    [x0 + 3, under, z0 + 0.3],
    [x0 + 3, under, z1 - 0.3],
  )
}
function balcony(f: Form) {
  const [a, b] = mid
  const y = F
  // Slab, its thick edge, and the brackets that carry it.
  f.use('plaster', lower)
  f.box((a + b) / 2, y - 0.42, (front + tip) / 2 - 0.1, b - a + 0.34, 0.4, tip - front + 0.2, 0.02)
  f.use('stone', 0xc9c1b0)
  f.box((a + b) / 2, y - 0.04, (front + tip) / 2, b - a + 0.44, 0.08, tip - front + 0.1, 0.02)
  // Rail with two bars, the posts lean out from the slab to the eave.
  f.use('wood', timber)
  const bays = 7
  const step = (b - a) / bays
  for (let i = 0; i <= bays; i++) {
    const x = a + i * step
    f.tube(
      [
        [x, y + 0.05, tip - 0.12],
        [x, long.y - 0.35, long.z - 0.42],
      ],
      0.055,
      6,
    )
    f.box(x, y + 0.04, tip - 0.14, 0.09, 0.92, 0.09, 0.012)
  }
  // Boards hang from the outer eave, over the rail.
  const n = Math.round((b - a) / 0.17)
  for (let i = 0; i < n; i++) {
    f.use('wood', timber, f.vary(0.09))
    f.box(
      a + ((i + 0.5) * (b - a)) / n,
      long.y - 1.25,
      long.z - 0.5,
      (b - a) / n - 0.008,
      1.24,
      0.03,
      0.004,
    )
  }
  f.use('wood', timber)
  for (const h of [0.5, 0.93]) f.box((a + b) / 2, y + h, tip - 0.14, b - a + 0.09, 0.055, 0.07, 0.01)
  for (const x of [a, b])
    for (const h of [0.5, 0.93]) f.box(x, y + h, (front + tip) / 2, 0.06, 0.05, tip - front - 0.1, 0.01)
  for (let i = 0; i < bays * 8; i++)
    if (i % 8) f.box(a + (i * step) / 8, y + 0.06, tip - 0.14, 0.028, 0.88, 0.028)
  // Pale boxes of plants on the rail, one to a bay, as spots in the air photograph.
  for (let i = 0; i < bays; i++) {
    f.use('plaster', 0xe4dfd2)
    f.box(a + (i + 0.5) * step, y + 0.66, tip - 0.02, 1.25, 0.24, 0.26, 0.02)
    f.use('wood', 0x3a2d22)
    f.box(a + (i + 0.5) * step, y + 0.88, tip - 0.02, 1.19, 0.025, 0.2)
  }
}
function below(f: Form) {
  const top = F - 0.42
  // Ceiling over the way through, with beams at the piers.
  f.use('plaster', lower, 0.9)
  f.quad([x0, top, store], [x1, top, store], [x1, top, z1], [x0, top, z1])
  f.use('plaster', lower)
  // Front of the stores, closed by two plank doors.
  const doors: P2[] = [
    [36.6, 38.4],
    [46.8, 48.6],
  ]
  f.at(0, 0, store, 0, () => {
    f.slab(
      rect(x0, x1, quay - 0.3, top + 0.1),
      -0.3,
      0.3,
      doors.map(([p, q]) => rect(p, q, quay, quay + 2.3)),
      true,
    )
    for (const [p, q] of doors) {
      const n = 10
      for (let i = 0; i < n; i++) {
        f.use('wood', 0x5a4a39, f.vary(0.12))
        f.box(p + ((i + 0.5) * (q - p)) / n, quay + 0.02, -0.14, (q - p) / n - 0.008, 2.27, 0.05, 0.004)
      }
    }
  })
  f.use('plaster', lower)
  for (const [x, turn] of [
    [x0, 90],
    [x1, 270],
  ]) {
    const e = turn === 90 ? 1 : -1
    f.at(x, 0, 0, turn, () => {
      const [p, q] = [z0 - 1.3, store].map((v) => v * e).sort((s, t) => s - t)
      f.slab(rect(p, q, quay - 0.3, F - 0.1), -0.3, 0.3, [], true)
      // The way through has a head with cut corners.
      const [c, d] = [store, z1].map((v) => v * e).sort((s, t) => s - t)
      const head = quay + 2.85
      const [g, h] = e > 0 ? [c, d - 0.7] : [c + 0.7, d]
      f.slab(
        [
          [g, head - 0.75],
          [g + 0.35, head - 0.2],
          [g + 1.1, head],
          [h - 1.1, head],
          [h - 0.35, head - 0.2],
          [h, head - 0.75],
          [h, F - 0.1],
          [g, F - 0.1],
        ],
        -0.3,
        0.3,
        [],
        true,
      )
    })
  }
  for (const x of piers) {
    const end = x < mid[0] || x > mid[1]
    const [near, far] = [end ? z1 : foot, z1 - 0.7]
    const c = (near + far) / 2
    f.box(x, quay - 0.3, c, 0.72, F - 0.1 - quay + 0.3, near - far, 0.02)
    f.use('stone', 0xa9a090)
    f.box(x, quay - 0.05, c, 0.84, 0.4, near - far + 0.12, 0.02)
    f.use('plaster', lower)
    f.box(x, top - 0.4, (store + z1) / 2, 0.42, 0.42, z1 - store - 0.1, 0.015)
  }
  // Edge beam, with cut corners at every pier like the ends.
  const beam = F - 1.25
  f.at(0, 0, z1, 0, () => {
    for (let i = 1; i < piers.length; i++) {
      const [p, q] = [piers[i - 1] + 0.36, piers[i] - 0.36]
      f.slab(
        [
          [p, beam - 0.75],
          [p + 0.35, beam - 0.2],
          [p + 1.1, beam],
          [q - 1.1, beam],
          [q - 0.35, beam - 0.2],
          [q, beam - 0.75],
          [q, F - 0.1],
          [p, F - 0.1],
        ],
        -0.45,
        0.45,
        [],
        true,
      )
    }
  })
  // Brackets under the balcony: a long slant from the pier to the edge.
  const list = piers
    .slice(1, -1)
    .flatMap((p, i, l) => (i < l.length - 1 ? [p, (p + l[i + 1]) / 2] : [p]))
  for (const x of list)
    f.at(x, 0, 0, 270, () => {
      f.slab(
        [
          [-tip + 0.06, F - 0.42],
          [-tip + 0.06, F - 0.62],
          [-foot + 0.02, F - 2.15],
          [-z1 + 0.05, F - 2.15],
          [-z1 + 0.05, F - 0.42],
        ],
        -0.2,
        0.4,
        [],
        true,
      )
    })
}
function terrace(f: Form) {
  // Paved corner on the level of the planted strip, held by a low wall.
  f.use('stone', 0xb9b1a1)
  f.box(
    (court.x + x1) / 2,
    F - 0.5,
    (z0 - 1.3 + court.z) / 2,
    x1 - court.x,
    0.48,
    court.z - z0 + 1.3,
    0.012,
  )
  f.use('plaster', pale, 0.97)
  f.box(x1 - 0.13, F - 0.05, 33.9, 0.26, 0.95, 3.2, 0.02)
  f.use('stone', 0xcdc5b4)
  f.box(x1 - 0.13, F + 0.9, 33.9, 0.36, 0.08, 3.3, 0.02)
  // Paving between the wall of the strip and the house.
  f.use('stone', 0xb0a897)
  f.box((x0 + court.x) / 2, F - 0.5, z0 - 0.65, court.x - x0, 0.46, 1.3, 0.012)
}
function flags(f: Form) {
  const poles: XYZ[] = [
    [28.4, eave.y, eave.z1 - 0.12],
    [mid[0] - 0.4, eave.y, eave.z1 - 0.12],
    ...[36.9, 42.6, 48.3].map((x): XYZ => [x, long.y, long.z - 0.12]),
    [mid[1] + 0.4, eave.y, eave.z1 - 0.12],
    [56.3, eave.y, eave.z1 - 0.12],
  ]
  for (const [x, y, z] of poles) {
    f.use('wood', 0xd9d2c2)
    f.tube(
      [
        [x, y - 0.3, z],
        [x, y + 3.1, z],
      ],
      (t) => 0.034 - 0.012 * t,
      7,
    )
    // A long pennant that hangs down in still air.
    const dye = f.random() < 0.5 ? 0x9c3b2c : 0xdccfae
    f.use('plaster', dye)
    const n = 9
    const turn = f.random() * 6
    const row = (t: number, e: number): XYZ => {
      const w = 0.05 + 0.24 * (1 - t) + 0.05 * Math.sin(5 * t + turn)
      const a = turn + 0.9 * t + 0.7 * Math.sin(3 * e)
      return [x + e * w * Math.cos(a), y + 3 - 1.7 * t - 0.25 * e, z + e * w * Math.sin(a)]
    }
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 4; k++) {
        const [a, b, c, d] = [
          row(i / n, k / 4),
          row((i + 1) / n, k / 4),
          row((i + 1) / n, (k + 1) / 4),
          row(i / n, (k + 1) / 4),
        ]
        f.quad(a, b, c, d)
        f.quad(d, c, b, a)
      }
  }
}
export function villageRestaurant() {
  const f = new Form(128)
  below(f)
  rooms(f)
  balcony(f)
  roofs(f)
  towers(f)
  terrace(f)
  flags(f)
  return f
}
// Plants in the boxes on the rail.
export function restaurantBoxes() {
  const step = (mid[1] - mid[0]) / 7
  for (let i = 0; i < 7; i++)
    for (let k = 0; k < 4; k++)
      bush(
        mid[0] + (i + 0.5) * step + (k - 1.5) * 0.3,
        tip - 0.02,
        0.17,
        0.34 + 0.08 * ((k * 7 + i) % 3),
        F + 0.86,
      )
}
