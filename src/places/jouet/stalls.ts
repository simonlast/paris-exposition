import { raised, type Form, type XYZ } from '../cours/form.ts'
import { shopNames } from '../../kit/signs/jouet.ts'
import { ends, great, north, pairs, stalls, type Stall } from './plan.ts'
import { both, doll, paint, skin, uneven } from './parts.ts'

// One toy shop after A47188S and A47198S. Its frame has +z out to the visitor
// and its origin on the ground below the middle of the window.
const sill = 0.68,
  peak = 4.43,
  verge = 0.24,
  slope = 1.43,
  half = 1.46
// Names that can be read on the plates, drawn in src/kit/signs/jouet.ts. The others stay blank.
const names: Record<number, string> = {
  5: 'DEVERIN',
  4: 'LOUXEL',
  7: 'VASQUEZ',
  6: 'FEDERATION',
}

// Bowed brackets like fish, with a square notch at each end, hold the awning.
const fish = (() => {
  const edge = (side: number) =>
    Array.from({ length: 11 }, (_, i) => {
      const t = i / 10,
        bow = 0.035 * Math.sin(Math.PI * t),
        w = side * (0.03 + 0.05 * Math.pow(Math.sin(Math.PI * t), 0.9))
      // Along the slope and square to it.
      return [0.07 + 0.38 * t + (bow + w) * 0.74, 1.85 + 0.35 * t - (bow + w) * 0.67]
    })
  return [
    [0, 1.76],
    [0.07, 1.76],
    [0.07, 1.8],
    ...edge(1),
    [0.52, 2.2],
    [0.52, 2.28],
    [0.42, 2.28],
    ...edge(-1).reverse(),
    [0.05, 1.93],
    [0, 1.93],
  ]
})()
function bracket(f: Form, x: number) {
  f.at(x, 0, 0.05, 90, () => {
    f.use('plaster', paint.deep)
    f.slab(fish, -0.035, 0.07, [], true)
  })
}
// No two windows of the plates are dressed alike: here a tall doll before a cloth, there a ring of
// small ones, and much of the floor left empty. Half width of the step, its middle and height.
export const step = (i: number) => ({
  half: 0.4 + 0.25 * ((i * 0.618) % 1),
  x: (((i * 0.381 + 0.2) % 1) - 0.5) * 0.55,
  y: 0.14 + 0.16 * ((i * 0.755) % 1),
})
// Small dressed figures with a few plain boxes among them. The plates show no other goods.
function toys(f: Form, w: number, i: number) {
  const { half, x: mid, y } = step(i),
    taken: [number, number][] = []
  const put = (x: number, z: number, wide: number, draw: (floor: number) => void) => {
    if (Math.abs(x) > w / 2 - 0.12 || taken.some(([a, b]) => Math.hypot(a - x, (b - z) * 1.6) < wide))
      return
    const on = Math.abs(x - mid) < half - 0.06 && z < -0.4
    // Nothing straddles the front edge of the step.
    if (!on && z < -0.32 && Math.abs(x - mid) < half + 0.08) return
    taken.push([x, z])
    draw(sill + 0.04 + (on ? y : 0))
  }
  // Three or four groups, each round a larger figure.
  const groups = 3 + (i % 2)
  for (let g = 0; g < groups; g++) {
    const at = (-0.5 + (g + 0.3 + 0.4 * f.random()) / groups) * w
    const tall = 0.3 + 0.13 * f.random()
    put(at, -0.47, 0.3, (floor) => doll(f, at, floor, -0.47, tall, 30 * (f.random() - 0.5)))
    const n = 2 + Math.floor(4 * f.random())
    for (let k = 0; k < n; k++) {
      const x = at + 0.62 * (f.random() - 0.5),
        z = -0.12 - 0.36 * f.random()
      if (f.random() < 0.3)
        put(x, z, 0.2, (floor) => {
          const [a, h] = [0.1 + 0.08 * f.random(), 0.05 + 0.07 * f.random()]
          f.use('plaster', [0xb9ae98, 0x8d7b63, 0x9aa1a4][k % 3], f.vary(0.12))
          f.at(x, floor, z, 50 * (f.random() - 0.5), () => f.box(0, 0, 0, a, h, a * 0.7, 0.004))
        })
      else
        put(x, z, 0.19, (floor) =>
          doll(f, x, floor, z, 0.19 + 0.09 * f.random(), 80 * (f.random() - 0.5) - 40 * (x - at)),
        )
    }
  }
}
// Boards of the soffit, gable and walls show their joints.
function joints(
  f: Form,
  l: number,
  r: number,
  y0: number,
  top: (x: number) => number,
  z: number,
  step = 0.22,
) {
  for (let x = l + step; x < r - 0.02; x += step) f.box(x, y0, z, 0.007, top(x) - y0, 0.003)
}
// Four courses of felt, lapped like tiles and tacked along the laps. Cloth on boards is never flat:
// it swells a little and keeps the creases of the roll (A47188S).
export function sheets(
  f: Form,
  e: number,
  ex: number,
  z0: number,
  z1: number,
  i: number,
  top = peak,
  fall = slope,
) {
  const n = 4,
    long = 14
  const at = (t: number, k: number, lift: number): XYZ => {
    const z = z0 + ((z1 - z0) * k) / long,
      seed = i * 3.1 + e
    const swell = 0.007 * uneven(z * 2.6 + t * 3, seed) + 0.004 * uneven(z * 7 - t * 9, seed + 4)
    const x = ex * Math.min(1, t)
    return [e * x, top - fall * x + 0.04 + lift + (k % long ? swell : 0), z]
  }
  for (let c = n - 1; c >= 0; c--) {
    const [low, high] = [(c + 1) / n, Math.max(0, c / n - 0.025)]
    const edge = (k: number) => low + (c < n - 1 ? 0.008 * uneven(k * 0.9, i + c * 2.3) : 0)
    f.use('plaster', paint.felt, f.vary(0.045))
    const rows = Array.from({ length: 5 }, (_, r) =>
      Array.from({ length: long + 1 }, (_, k) =>
        at(edge(k) + (high - edge(k)) * (r / 4), k, 0.013 * (1 - r / 4)),
      ),
    )
    skin(f, e < 0 ? rows.map((r) => [...r].reverse()) : rows)
    // The lap itself, in its own thin shade, and the heads of the tacks.
    f.use('plaster', paint.felt, 0.62)
    for (let k = 0; k < long; k++) {
      const [a, b] = [at(edge(k), k, 0.013), at(edge(k + 1), k + 1, 0.013)]
      const [A, B]: XYZ[] = [
        [a[0], a[1] - 0.014, a[2]],
        [b[0], b[1] - 0.014, b[2]],
      ]
      if (e > 0) f.quad(a, b, B, A)
      else f.quad(b, a, A, B)
    }
    if (c === n - 1) continue
    f.use('metal', 0x7d7467)
    for (let k = 0.4; k < long; k += 0.62) {
      const p = at(low - 0.018, k, 0.014)
      f.box(p[0], p[1] - 0.004, p[2], 0.011, 0.007, 0.011)
    }
  }
}
// Crest of the roof: a white board with ten slanting black bars, half as wide as the white between.
function crest(f: Form, z0: number, z1: number) {
  const n = 11,
    long = z1 - z0,
    fin = (t: number) =>
      0.05 + 0.23 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, 0.03 + t * 0.94))), 0.45)
  const wall = (x: number, list: readonly (readonly [number, number])[]) => {
    // Points (t, share of the height), in pairs from foot to top.
    const p = ([t, h]: readonly [number, number]): XYZ => [x, peak + h * fin(t), z0 + long * t]
    for (let k = 0; k + 3 < list.length; k += 2) {
      const [a, b, c, d] = [p(list[k]), p(list[k + 1]), p(list[k + 2]), p(list[k + 3])]
      if (x > 0) f.quad(a, c, d, b)
      else f.quad(c, a, b, d)
    }
  }
  const steps = 24
  for (const e of both) {
    f.use('plaster', 0xe4dfd0)
    wall(
      e * 0.015,
      Array.from({ length: steps + 1 }, (_, k) => [
        [k / steps, 0] as const,
        [k / steps, 1] as const,
      ]).flat(),
    )
    f.use('plaster', 0x35322f)
    const lean = 0.05,
      wide = 0.034
    for (let k = 0; k < n - 1; k++) {
      const t = (k + 0.42) / n
      wall(e * 0.0165, [
        [t, 0.04],
        [t + lean, 0.99],
        [t + wide, 0.04],
        [t + wide + lean, 0.99],
      ])
    }
  }
  f.use('plaster', 0xe4dfd0, 0.96)
  for (let k = 0; k < steps; k++) {
    const [a, b] = [k / steps, (k + 1) / steps].map((t) => [peak + fin(t), z0 + long * t])
    f.quad([-0.015, a[0], a[1]], [0.015, a[0], a[1]], [0.015, b[0], b[1]], [-0.015, b[0], b[1]])
  }
}
function stall(f: Form, s: Stall, i: number) {
  const w = s.w,
    k = w / 2 / 1.225
  const back = -s.d
  const roofAt = (x: number) => peak - slope * Math.abs(x)
  // Where the next shop stands wall to wall, both roofs end in the valley between them.
  const joined = pairs.find((p) => stalls[p[0]] === s || stalls[p[1]] === s),
    inside = joined ? (stalls[joined[0]] === s ? 1 : -1) : 0
  const eave = (e: number) => (e === inside ? 1.325 : half * (w > 3 ? k : 1))
  // Every window is 1.95 m wide, and the posts take the rest.
  const post = w > 3 ? 0.18 : Math.min(0.34, (w - 1.95) / 2)
  // Base, sill and sides.
  f.use('plaster', paint.white)
  f.box(0, 0, -0.05, w, sill, 0.1)
  f.use('plaster', 0xcfc8b6)
  joints(f, -w / 2, w / 2, 0.02, () => sill - 0.01, 0.0005)
  f.use('plaster', paint.white)
  for (const e of both) f.box(e * (w / 2 - 0.05), 0, back / 2 - 0.05, 0.1, 2.4, s.d - 0.1)
  f.box(0, 0, back + 0.05, w, 2.4, 0.1)
  f.use('plaster', paint.white, 1.03)
  f.box(0, sill, 0.0, w, 0.035, 0.16, 0.006)
  // Posts change from white to black to blue.
  const posts = s === great ? [-1, -0.33, 0.33, 1] : [-1, 1]
  for (const e of posts) {
    const x = e * (w / 2 - post / 2)
    f.use('plaster', paint.white)
    f.box(x, sill, 0, post, 1.67 - sill, 0.13, 0.006)
    f.use('plaster', paint.black)
    f.box(x, 1.67, 0, post + 0.004, 0.06, 0.134)
    f.use('plaster', paint.deep)
    f.box(x, 1.73, 0, post, 0.84, 0.13, 0.006)
    bracket(f, e * (w / 2 - Math.min(0.15, post * 0.62)))
  }
  f.use('plaster', paint.deep)
  f.box(0, 2.32, 0, w, 0.26, 0.12)
  // Dark box behind the glass. The display picture hangs at its back.
  f.use('plaster', 0x3a3630)
  f.box(0, sill, -0.36, w - 0.3, 0.035, 0.6)
  f.quad(
    [-w / 2 + 0.1, 2.4, -0.66],
    [w / 2 - 0.1, 2.4, -0.66],
    [w / 2 - 0.1, 2.4, 0],
    [-w / 2 + 0.1, 2.4, 0],
  )
  for (const e of both) f.box(e * (w / 2 - 0.12), sill, -0.36, 0.03, 1.72, 0.6)
  // A step under a cloth holds the taller figures.
  const { half: long, x: mid, y: high } = step(i)
  f.use('plaster', [0x4a4a55, 0x4f5870, 0x5a5148, 0x43484a][i % 4])
  f.box(mid, sill + 0.035, -0.5, 2 * long, high, 0.26, 0.012)
  f.use('pane', 0xeef2ee)
  f.quad(
    [-w / 2 + 0.18, sill, 0.02],
    [w / 2 - 0.18, sill, 0.02],
    [w / 2 - 0.18, 2.33, 0.02],
    [-w / 2 + 0.18, 2.33, 0.02],
  )
  // Gable set back between the soffits.
  const g = -0.12,
    top = 2.6
  f.use('plaster', paint.blue)
  const gable = () =>
    f.slab(
      [
        [0.02 - eave(-1), top - 0.26],
        [eave(1) - 0.02, top - 0.26],
        [eave(1) - 0.02, roofAt(eave(1))],
        [0, peak - 0.03],
        [0.02 - eave(-1), roofAt(eave(-1))],
      ],
      g - 0.03,
      0.03,
    )
  f.standing(gable)
  f.use('plaster', paint.deep)
  joints(f, -w / 2, w / 2, top, (x) => roofAt(x) - 0.03, g + 0.001)
  // Dark rim of the oval painting, and the edge of its board.
  f.use('plaster', 0x3a332c)
  for (let j = 0; j < 40; j++) {
    const at = (n: number, r: number, z: number): XYZ => {
      const a = (n * Math.PI) / 20
      return [(0.34 + r) * Math.cos(a), 3.48 + (0.53 + r) * Math.sin(a), z]
    }
    f.quad(
      at(j, -0.004, -0.108),
      at(j, 0.016, -0.108),
      at(j + 1, 0.016, -0.108),
      at(j + 1, -0.004, -0.108),
    )
    f.quad(at(j, 0.016, -0.108), at(j, 0.016, g), at(j + 1, 0.016, g), at(j + 1, 0.016, -0.108))
  }
  // Awning of felt with an uneven lip and clipped corners.
  f.use('plaster', paint.felt, 1.08)
  const awning = w > 3 ? 2.78 * k : 2.6
  const lip = Array.from({ length: 9 }, (_, j) => {
    const t = j / 8
    return [(t - 0.5) * awning, 2.3 + 0.018 * Math.sin(j * 2.3 + i) + 0.012 * f.random()] as const
  })
  for (let j = 0; j < 8; j++) {
    const [a, y] = lip[j],
      [b, Y] = lip[j + 1]
    const q = (x: number) => x * 0.9
    f.quad([a, y, 0.56], [b, Y, 0.56], [q(b), 2.72, g], [q(a), 2.72, g])
    f.quad([q(a), 2.69, g], [q(b), 2.69, g], [b, Y - 0.03, 0.56], [a, y - 0.03, 0.56])
    f.quad([a, y - 0.03, 0.56], [b, Y - 0.03, 0.56], [b, Y, 0.56], [a, y, 0.56])
  }
  for (const e of both) {
    const a = lip[e < 0 ? 0 : 8],
      x = e * awning * 0.45
    if (e > 0) f.quad([a[0], a[1] - 0.03, 0.56], [x, 2.69, g], [x, 2.72, g], [a[0], a[1], 0.56])
    else f.quad([x, 2.69, g], [a[0], a[1] - 0.03, 0.56], [a[0], a[1], 0.56], [x, 2.72, g])
  }
  // Name plate hung under the lip.
  const plate = 1.14
  f.use('plaster', 0xe6d795)
  f.at(0, 2.15, 0.52, 0, () => {
    const end = (e: number) =>
      Array.from({ length: 7 }, (_, j) => {
        const a = (-Math.PI / 2 + (j * Math.PI) / 6) * e
        return [e * (plate / 2 - 0.05 + 0.05 * Math.cos(a)), 0.06 + 0.06 * Math.sin(a) * e]
      })
    f.slab(
      [...end(1), ...end(-1).reverse()].map(([x, y]) => [x, y]),
      -0.011,
      0.022,
      [],
      true,
    )
    f.use('metal', paint.navy)
    for (const e of both) f.box(e * 0.45, 0.11, 0, 0.008, 0.06, 0.008)
    if (names[i]) {
      f.use('plaster', 0xb65c3c)
      raised(f, shopNames[names[i]](), 0.011, 0.0135)
    }
  })
  // Two slopes of felt over blue boards, edged with a blue verge.
  const z0 = verge,
    z1 = back - 0.12
  for (const e of both) {
    const ex = eave(e),
      ey = roofAt(ex)
    const quad = (y: number, up: boolean, a: number, b: number) => {
      const p = [0, peak + y, a] as const,
        q = [e * ex, ey + y, a] as const,
        r = [e * ex, ey + y, b] as const,
        t = [0, peak + y, b] as const
      if (up === e > 0) f.quad(p, q, r, t)
      else f.quad(q, p, t, r)
    }
    sheets(f, e, ex, z0, z1, i)
    f.use('plaster', paint.soffit)
    quad(0, false, z0, g - 0.03)
    for (let z = z0 - 0.17; z > g; z -= 0.17)
      f.bar([0, peak - 0.004, z], [e * ex, ey - 0.004, z], 0.006, 0.004)
    f.use('plaster', paint.blue)
    f.bar([0, peak + 0.01, z0], [e * ex, ey + 0.01, z0], 0.03, 0.09)
    f.box(e * ex, ey - 0.02, (z0 + z1) / 2, 0.03, 0.07, z0 - z1)
  }
  crest(f, z0 - 0.02, z1)
  // Tapered green flower boxes on the posts.
  for (const e of both) {
    if (e === inside) continue
    const x = e * (w / 2 - post / 2)
    f.use('plaster', paint.green)
    f.at(x, 0, 0.16, 0, () => {
      const lathe = [
        [1.39, 0.105],
        [1.555, 0.145],
      ]
      f.lathe(0, 0, [[1.39, 0], ...lathe], 4)
      f.use('plaster', paint.green, 1.12)
      f.box(0, 1.55, 0, 0.27, 0.03, 0.2, 0.006)
    })
    f.use('metal', paint.black)
    f.box(x, 1.6, 0.075, 0.02, 0.05, 0.02)
  }
  // Rail that keeps visitors off the glass. The shop by the arch has none.
  if (i === 7) return
  f.use('plaster', 0x58616e)
  // It ends a hand's breadth past its last post. Two joined shops share the one between them.
  const [l, r] = [-w / 2 + (inside < 0 ? -0.05 : 0.05), w / 2 + (inside > 0 ? 0.05 : 0.27)]
  f.box((l + r) / 2, 0.75, 0.7, r - l, 0.07, 0.05, 0.006)
  for (const e of w > 3 ? [-1, 0, 1] : both)
    if (e !== inside || e > 0)
      f.box(e === inside ? w / 2 : e * (w / 2 - 0.1), 0, 0.655, 0.09, 0.9, 0.09, 0.006)
}
// Boards with a scalloped head close the gap to the next shop.
const dome = (x: number, y: number, r: number, from: number, to: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
  })
function gap(f: Form, w: number) {
  const h = w / 2
  f.use('plaster', paint.blue, 0.8)
  f.box(0, 0, -0.42, w, 2.45, 0.04)
  f.use('plaster', paint.blue)
  const right = [
    ...dome(h - 0.12, 1.49, 0.12, 0, 90, 4),
    ...dome(h * 0.48, 1.62, 0.085, 10, 125, 5),
    ...dome(0, 1.695, 0.088, 20, 90, 4),
  ]
  const left = right
    .slice(0, -1)
    .reverse()
    .map(([x, y]) => [-x, y])
  const hole = (x: number, y: number) => dome(x, y, 0.018, 0, 315, 7)
  const panel = () =>
    f.slab(
      [[-h, 0], [h, 0], ...right, ...left],
      -0.06,
      0.03,
      [hole(0, 1.575), ...both.flatMap((e) => [hole(e * h * 0.36, 1.545), hole(e * h * 0.68, 1.47)])],
      true,
    )
  f.standing(panel)
  f.use('plaster', paint.deep, 0.8)
  for (const x of [-0.27, -0.09, 0.09, 0.27])
    if (Math.abs(x) < h - 0.03) f.box(x, 0.02, -0.0295, 0.005, 1.4, 0.002)
  // Zinc trough where the two roofs meet.
  f.use('zinc', 0x55585c)
  f.box(0, 2.24, -1.2, Math.max(0.24, w - 0.3), 0.1, 3, 0.01)
}
export const gaps = [
  ...[0, 2, 3, 5].map((i) => {
    const [a, b] = [north[i], north[i + 1]],
      [l, r] = [a.x + a.w / 2, b.x - b.w / 2]
    return { x: (l + r) / 2, z: -8.3, turn: 0, w: r - l }
  }),
  ...[-16.75, -19.85, -13.4, -6.65].map((x) => ({ x, z: -8.3, turn: 0, w: x > -14 ? 0.6 : 0.64 })),
  ...[-19.8, -16.55, -13.35, -6.65, -3.6, -0.53, 2.57, 5.7, 8.85, 11.95, 15.05, 18.15, 21.15].map(
    (x) => ({
      x,
      z: 10.35,
      turn: 180,
      w: 0.62,
    }),
  ),
]
// The back of an end shop, on the street: blue boards over cream.
function rear(f: Form, s: Stall) {
  f.at(s.x, 0, s.z, s.turn, () =>
    f.at(0, 0, -s.d - 0.1, 180, () => {
      const g = [
        [-1.35, 1.82],
        [1.35, 1.82],
        [1.35, 2.35],
        [0, 4.42],
        [-1.35, 2.35],
      ]
      f.use('plaster', paint.blue, 1.05)
      f.standing(() => f.slab(g, 0, 0.04))
      f.use('plaster', paint.deep)
      joints(f, -1.35, 1.35, 1.82, (x) => 4.4 - 1.53 * Math.abs(x), 0.041, 0.18)
      for (const e of both) f.bar([0, 4.45, 0.05], [e * 1.42, 2.27, 0.05], 0.06, 0.07)
      // Scalloped hem.
      f.use('plaster', 0x55719c)
      for (let i = 0; i < 15; i++) f.slab(dome(-1.26 + i * 0.18, 1.83, 0.09, 180, 360, 5), 0.03, 0.03)
      f.use('plaster', paint.cream)
      f.box(0, 0, 0, 2.9, 1.82, 0.12)
    }),
  )
}
// The goods are a form of their own, which is left out from far away.
export function shopGoods(f: Form, side: 'north' | 'south') {
  for (const [i, s] of stalls.entries())
    if (s.z > 0 === (side === 'south'))
      f.at(s.x, 0, s.z, s.turn, () => {
        toys(f, Math.min(s.w - 0.4, 4), i)
      })
}
export function shops(f: Form, side: 'north' | 'south') {
  stalls.forEach((s, i) => {
    if (s.z > 0 !== (side === 'south')) return
    f.at(s.x, 0, s.z, s.turn, () => stall(f, s, i))
  })
  for (const g of gaps) if (g.z > 0 === (side === 'south')) f.at(g.x, 0, g.z, g.turn, () => gap(f, g.w))
  for (const s of ends) if (s.z > 0 === (side === 'south')) rear(f, s)
}
