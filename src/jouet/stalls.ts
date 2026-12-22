import { letters, type Form } from '../cours/form.ts'
import { ends, great, stalls, type Stall } from './plan.ts'
import { both, doll, paint } from './parts.ts'

// One toy shop after A47188S and A47198S. Its frame has +z out to the visitor
// and its origin on the ground below the middle of the window.
const sill = 0.68,
  peak = 4.43,
  verge = 0.24,
  slope = 1.5,
  half = 1.42
// Names that can be read on the plates. The others stay blank.
const names: Record<number, string> = {
  5: 'MME CONSUELO FOULD - MME DEVERIN',
  4: 'LOUXEL',
  7: 'MARGA VASQUEZ',
  6: 'FEDERATION',
}

// Bowed brackets like fish, with a square notch at each end, hold the awning.
const fish = (() => {
  const edge = (side: number) =>
    Array.from({ length: 11 }, (_, i) => {
      const t = i / 10,
        bow = 0.035 * Math.sin(Math.PI * t),
        w = side * (0.028 + 0.042 * Math.pow(Math.sin(Math.PI * t), 0.9))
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
// Skittles, balls, bricks, drums and a cart on the shelf behind the glass.
function toys(f: Form, w: number, y: number, far: number) {
  const reds = [0x8f4634, 0xb8944a, 0x4a5f7c, 0x56705a, 0xcfc4aa, 0x7a5638, 0xa88968]
  const pick = () => reds[Math.floor(f.random() * reds.length)]
  let x = -w / 2 + 0.16
  while (x < w / 2 - 0.12) {
    const kind = Math.floor(f.random() * 6.6),
      z = far - 0.13 * f.random()
    if (kind === 0) {
      const r = 0.045 + 0.05 * f.random()
      f.use('plaster', pick())
      const dome = Array.from({ length: 9 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 8
        return [y + r + r * Math.sin(a), r * Math.cos(a)]
      })
      f.lathe(x, z, dome.slice(0, 5), 14)
      f.use('plaster', pick())
      f.lathe(x, z, dome.slice(4), 14)
      x += 2 * r + 0.06
    } else if (kind === 1) {
      for (let i = 0; i < 4; i++) {
        const X = x + i * 0.06,
          Z = z + (i % 2) * 0.06
        f.use('plaster', i % 2 ? 0xe6dcc4 : 0xd8b27a)
        f.lathe(
          X,
          Z,
          [
            [y, 0.018],
            [y + 0.05, 0.028],
            [y + 0.11, 0.013],
            [y + 0.13, 0.019],
            [y + 0.155, 0.012],
            [y + 0.16, 0],
          ],
          9,
        )
        f.use('plaster', 0xb4482f)
        f.lathe(
          X,
          Z,
          [
            [y + 0.1, 0.0165],
            [y + 0.115, 0.0165],
          ],
          9,
        )
      }
      x += 0.29
    } else if (kind === 2) {
      let h = y
      for (let i = 0; i < 3; i++) {
        const s = 0.1 - i * 0.02
        f.use('plaster', pick())
        f.at(x, h, z, f.random() * 50, () => f.box(0, 0, 0, s, s, s, 0.004))
        h += s
      }
      x += 0.17
    } else if (kind === 3) {
      f.use('plaster', pick())
      f.lathe(
        x + 0.03,
        z,
        [
          [y, 0.075],
          [y + 0.1, 0.075],
        ],
        16,
      )
      f.use('plaster', 0xe6dcc4)
      f.lathe(
        x + 0.03,
        z,
        [
          [y, 0.08],
          [y + 0.014, 0.08],
          [y + 0.014, 0.075],
          [y + 0.086, 0.075],
          [y + 0.086, 0.08],
          [y + 0.1, 0.08],
          [y + 0.1, 0],
        ],
        16,
      )
      x += 0.22
    } else if (kind === 4) {
      // Horse on wheels, cut from board.
      f.use('plaster', 0xe6dcc4)
      f.slab(
        [
          [x, y + 0.05],
          [x + 0.02, y + 0.05],
          [x + 0.03, y + 0.1],
          [x + 0.11, y + 0.1],
          [x + 0.12, y + 0.05],
          [x + 0.14, y + 0.05],
          [x + 0.14, y + 0.15],
          [x + 0.16, y + 0.2],
          [x + 0.2, y + 0.19],
          [x + 0.2, y + 0.215],
          [x + 0.16, y + 0.25],
          [x + 0.14, y + 0.245],
          [x + 0.1, y + 0.17],
          [x + 0.02, y + 0.165],
          [x - 0.02, y + 0.12],
          [x - 0.01, y + 0.1],
        ],
        z,
        0.022,
        [],
        true,
      )
      f.use('plaster', pick())
      f.box(x + 0.07, y + 0.035, z + 0.01, 0.2, 0.016, 0.07)
      f.box(x + 0.07, y, z + 0.01, 0.16, 0.035, 0.05, 0.01)
      x += 0.28
    } else {
      doll(f, x + 0.05, y, z, 0.3 * f.vary(0.2), 0)
      x += 0.24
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
function stall(f: Form, s: Stall, i: number) {
  const w = s.w,
    k = w / 2 / 1.225
  const back = -s.d
  const roofAt = (x: number) => peak - (slope * Math.abs(x)) / k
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
    const x = e * (w / 2 - 0.09)
    f.use('plaster', paint.white)
    f.box(x, sill, 0, 0.18, 1.67 - sill, 0.13, 0.006)
    f.use('plaster', paint.black)
    f.box(x, 1.67, 0, 0.184, 0.06, 0.134)
    f.use('plaster', paint.deep)
    f.box(x, 1.73, 0, 0.18, 0.84, 0.13, 0.006)
    bracket(f, x)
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
  // A step at the back holds a second row.
  f.use('plaster', 0x4a4a55)
  f.box(0, sill, -0.5, w - 0.34, 0.24, 0.26)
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
        [-half * k + 0.02, top - 0.26],
        [half * k - 0.02, top - 0.26],
        [half * k - 0.02, roofAt(half * k)],
        [0, peak - 0.03],
        [-half * k + 0.02, roofAt(half * k)],
      ],
      g - 0.03,
      0.03,
    )
  f.standing(gable)
  f.use('plaster', paint.deep)
  joints(f, -w / 2, w / 2, top, (x) => roofAt(x) - 0.03, g + 0.001)
  // Awning of felt with an uneven lip and clipped corners.
  f.use('plaster', paint.felt, 1.08)
  const lip = Array.from({ length: 9 }, (_, j) => {
    const t = j / 8
    return [(t - 0.5) * 2.78 * k, 2.3 + 0.018 * Math.sin(j * 2.3 + i) + 0.012 * f.random()] as const
  })
  for (let j = 0; j < 8; j++) {
    const [a, y] = lip[j],
      [b, Y] = lip[j + 1]
    const q = (x: number) => Math.max(-1.24 * k, Math.min(1.24 * k, x * 0.92))
    f.quad([a, y, 0.56], [b, Y, 0.56], [q(b), 2.72, g], [q(a), 2.72, g])
    f.quad([q(a), 2.69, g], [q(b), 2.69, g], [b, Y - 0.03, 0.56], [a, y - 0.03, 0.56])
    f.quad([a, y - 0.03, 0.56], [b, Y - 0.03, 0.56], [b, Y, 0.56], [a, y, 0.56])
  }
  for (const e of both) {
    const a = lip[e < 0 ? 0 : 8],
      x = e * 1.24 * k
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
      const t = names[i]
      f.use('plaster', 0xa34a33)
      letters(f, t, 0, 0.026, 0.012, Math.min(1.0, t.length * 0.055), 0.068, 0.0085, 0.003)
    }
  })
  // Two slopes of felt over blue boards, edged with a blue verge.
  const z0 = verge,
    z1 = back - 0.12,
    ey = roofAt(half * k),
    ex = half * k
  for (const e of both) {
    const quad = (y: number, up: boolean, a: number, b: number) => {
      const p = [0, peak + y, a] as const,
        q = [e * ex, ey + y, a] as const,
        r = [e * ex, ey + y, b] as const,
        t = [0, peak + y, b] as const
      if (up === e > 0) f.quad(p, q, r, t)
      else f.quad(q, p, t, r)
    }
    // Sheets of felt lap each other from the eave up.
    f.use('plaster', paint.felt, f.vary(0.05))
    quad(0.045, true, z0, z1)
    f.use('plaster', paint.felt, 0.88)
    for (const t of [0.36, 0.7]) {
      const x = e * ex * t,
        y = peak + (ey - peak) * t + 0.05
      f.bar([x, y, z0], [x, y, z1], 0.012, 0.012)
    }
    f.use('plaster', paint.deep)
    quad(0, false, z0, g - 0.03)
    for (let z = z0 - 0.17; z > g; z -= 0.17)
      f.bar([0, peak - 0.004, z], [e * ex, ey - 0.004, z], 0.006, 0.004)
    f.use('plaster', paint.blue)
    f.bar([0, peak + 0.01, z0], [e * ex, ey + 0.01, z0], 0.03, 0.09)
    f.box(e * ex, ey - 0.02, (z0 + z1) / 2, 0.03, 0.07, z0 - z1)
  }
  // Ridge crest, a leaning fin in black and white.
  const n = 19,
    fin = (t: number) => 0.06 + 0.27 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.04 + t * 0.96)), 0.7)
  for (let j = 0; j < n; j++) {
    f.use('plaster', j % 2 ? 0xe9e6dc : 0x2c2b2b)
    const a = j / n,
      b = (j + 1) / n,
      lean = 0.06
    const Z = (t: number, h: number) =>
      z0 - 0.02 + (z1 - z0) * Math.min(1, Math.max(0, t - h * lean * 0.6))
    const [p, q] = [fin(a), fin(b)]
    for (const e of both) {
      const x = e * 0.016
      const A = [x, peak, Z(a, 0)] as const,
        B = [x, peak, Z(b, 0)] as const,
        C = [x, peak + q, Z(b, 1)] as const,
        D = [x, peak + p, Z(a, 1)] as const
      if (e > 0) f.quad(A, B, C, D)
      else f.quad(B, A, D, C)
    }
    f.quad(
      [-0.016, peak + p, Z(a, 1)],
      [0.016, peak + p, Z(a, 1)],
      [0.016, peak + q, Z(b, 1)],
      [-0.016, peak + q, Z(b, 1)],
    )
  }
  // Tapered green flower boxes on the posts.
  for (const e of both) {
    const x = e * (w / 2 - 0.09)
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
  f.use('plaster', 0x3d4c68)
  f.box(0, 0.75, 0.7, w - 0.1, 0.07, 0.045, 0.006)
  for (const e of w > 3 ? [-1, 0, 1] : both)
    f.box(e * (w / 2 - 0.12), 0, 0.66, 0.085, 0.86, 0.085, 0.006)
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
  f.box(0, 2.24, -1.2, 0.34, 0.1, 3, 0.01)
}
export const gaps = [
  ...[5.97, 9.06, 12.18, 15.3, 18.41, 21.51].map((x) => ({ x, z: -8.3, turn: 0, w: 0.64 })),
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
  for (const s of stalls)
    if (s.z > 0 === (side === 'south'))
      f.at(s.x, 0, s.z, s.turn, () => {
        toys(f, s.w - 0.36, sill + 0.04, -0.1)
        toys(f, s.w - 0.4, sill + 0.24, -0.42)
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
