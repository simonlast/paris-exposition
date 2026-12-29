import * as T from 'three'
import { raised, type Finish, type Form, type XYZ } from '../cours/form.ts'
import { jouetDeParis } from '../../kit/signs/jouet.ts'
import { shift } from '../../kit/signs/pen.ts'
import { mill, ring } from './plan.ts'
import { sheets } from './stalls.ts'
import { between, both, cap, cut, deck, finer, lip, paint, rounded, skin, uneven } from './parts.ts'

const sail = 0xdccb7c
// Board tree. Its two halves lean on one spine, and each edge is cut in long shallow
// scallops. The dark ones taper from low down to a blunt tip, the green ones are leaves,
// widest in the middle (A45675S, A47247).
export function cypress(
  f: Form,
  x: number,
  z: number,
  h: number,
  w: number,
  colour: number,
  turn: number,
  base = 0,
  leaf = colour !== fir.dark,
) {
  const side = (s: number) => {
    const n = Math.round((h - base) / 0.5)
    const line: number[][] = [[0, base]]
    for (let i = 0; i < n; i++) {
      const y = base + ((h - base) * i) / n,
        dy = (h - base) / n
      const wide = (t: number) =>
        (w / 2) *
        (leaf
          ? Math.pow(Math.sin(Math.PI * (0.13 + 0.83 * t)), 0.6)
          : Math.pow(Math.min(1, 0.1 + (0.9 * (1 - t)) / 0.72), 0.75))
      for (const k of [0, 0.35, 0.7, 0.95]) {
        const t = (i + k) / n
        line.push([s * (wide(t) - 0.04 * k * k + 0.025 * Math.sin(k * 3)), y + dy * k])
      }
    }
    line.push([0, h])
    return s > 0 ? line : line.reverse()
  }
  f.at(x, 0, z, turn, () => {
    f.at(0, 0, 0, 14, () => cut(f, colour, side(1), 0, 0.03))
    f.at(0, 0, 0, -14, () => cut(f, colour, side(-1), 0, 0.03))
    f.use('plaster', colour, 0.75)
    f.box(0, base, -0.03, 0.05, h - base - 0.2, 0.05)
  })
}
const fir = { dark: 0x59625c, mid: 0x6a7d55, pale: 0x76946a }

function boards(f: Form, l: number, r: number, y0: number, y1: number, z: number, step = 0.2) {
  for (let x = l + step; x < r - 0.02; x += step) f.box(x, y0, z, 0.007, y1 - y0, 0.003)
}
function window(f: Form, x: number, y: number, z: number, w: number, h: number) {
  f.use('plaster', 0x9db0c0)
  for (const e of both) f.box(x + e * (w / 2 + 0.03), y - 0.06, z + 0.02, 0.06, h + 0.12, 0.06, 0.006)
  for (const Y of [y - 0.06, y + h]) f.box(x, Y, z + 0.02, w, 0.06, 0.06, 0.006)
  // Gingham curtain behind the glass, gathered in soft folds: white, half
  // tone and full where the two sets of stripes cross.
  const cell = 0.024,
    n = 2 * Math.round(w / cell / 2),
    m = 2 * Math.round(h / cell / 2)
  const d = (k: number) =>
    z + 0.004 + 0.018 * Math.cos((k * cell * 2 * Math.PI) / 0.12 + 0.7 * Math.sin(k * cell * 7 + x))
  for (let i = 0; i < n; i++) {
    const a = x - w / 2 + (w * i) / n,
      b = a + w / n
    for (let j = 0; j < m; j++) {
      const c = y + (h * j) / m,
        e = c + h / m
      f.use('plaster', [0xe4dfcf, 0xc3c5c5, 0x9aa3ae][(i % 2) + (j % 2)])
      f.quad([a, c, d(i)], [b, c, d(i + 1)], [b, e, d(i + 1)], [a, e, d(i)])
    }
  }
  f.use('pane', 0xeef2ee)
  f.quad(
    [x - w / 2, y, z + 0.035],
    [x + w / 2, y, z + 0.035],
    [x + w / 2, y + h, z + 0.035],
    [x - w / 2, y + h, z + 0.035],
  )
}
// Door of blue boards with a curtained light (A47247).
function door(f: Form, y: number, w = 0.76, h = 2.36) {
  f.use('plaster', 0x9db0c0)
  for (const e of both) f.box(e * (w / 2 + 0.04), y, 0.03, 0.09, h + 0.08, 0.08, 0.008)
  f.box(0, y + h, 0.03, w + 0.16, 0.09, 0.08, 0.008)
  f.use('plaster', 0xa0b4c6)
  f.box(0, y, 0.015, w, h, 0.05)
  f.use('plaster', 0x7e93a9)
  boards(f, -w / 2, w / 2, y + 0.02, y + 0.95, 0.042, 0.14)
  window(f, 0, y + 1.08, 0.047, w - 0.2, h - 1.21)
  f.use('metal', 0x8c7a4a)
  f.lathe(
    w / 2 - 0.04,
    0.07,
    [
      [y + 0.98, 0],
      [y + 0.99, 0.022],
      [y + 1.02, 0.026],
      [y + 1.045, 0],
    ],
    8,
  )
}
function house(f: Form) {
  // The gable end looks east down the lawn (A47247).
  f.at(-4.75, 0, mill.z, -90, () => {
    const y = mill.y,
      half = 1.62,
      eave = 3,
      peak = 5.36,
      long = 3.6
    f.use('plaster', paint.white, 1.03)
    f.slab(
      [
        [-half, y],
        [half, y],
        [half, eave],
        [0, peak - 0.06],
        [-half, eave],
      ],
      -0.12,
      0.12,
      [],
    )
    for (const e of both) f.box(e * (half - 0.05), y, -long / 2 - 0.1, 0.1, eave - y, long)
    f.use('plaster', 0xc9c2b0)
    boards(f, -half, half, 1.72, eave, 0.001)
    f.use('plaster', 0xb87a5e)
    f.box(0, y, -0.02, 2 * half + 0.03, 1.08, 0.07)
    f.use('plaster', 0x8f4a37)
    boards(f, -half, half, y, y + 1.08, 0.016, 0.16)
    door(f, y)
    for (const e of both) window(f, e * 1.08, 1.86, 0.0, 0.52, 0.72)
    // Roof of felt over the gable, open at the tower.
    for (const e of both) {
      const X = half + 0.2,
        Y = peak - (X * (peak - eave)) / half
      const quad = (o: number, up: boolean) => {
        const p = [0, peak + o, 0.4] as const,
          q = [e * X, Y + o, 0.4] as const,
          r = [e * X, Y + o, -long] as const,
          t = [0, peak + o, -long] as const
        if (up === e > 0) f.quad(p, q, r, t)
        else f.quad(q, p, t, r)
      }
      sheets(f, e, X, 0.4, -long, 40, peak + 0.03, (peak - eave) / half)
      f.use('plaster', 0x8b8375)
      quad(0, false)
      f.use('plaster', paint.felt, 0.8)
      f.bar([0, peak + 0.03, 0.4], [e * X, Y + 0.03, 0.4], 0.02, 0.1)
      f.bar([e * X, Y + 0.03, 0.4], [e * X, Y + 0.03, -long], 0.03, 0.1)
    }
    // Wooden steps as wide as door and windows, each a tread over its riser.
    for (let i = 0; i < 4; i++) {
      const [z, top] = [0.16 + (3 - i) * 0.3, 0.155 * (i + 1)]
      f.use('stone', 0xa39a84)
      f.box(0, 0, z - 0.02, 3.06, top - 0.03, 0.3)
      f.use('stone', 0xbdb39c, f.vary(0.05))
      f.box(0, top - 0.035, z, 3.1, 0.035, 0.34, 0.008)
    }
  })
}
function tower(f: Form) {
  const { x, z, y } = mill
  const r = (h: number) => 2.0 - (0.62 * (h - y)) / 9.2
  const band = (a: number, b: number, colour: number) => {
    f.use('plaster', colour)
    const n = Math.max(1, Math.round((b - a) / 0.9))
    f.lathe(
      x,
      z,
      Array.from({ length: n + 1 }, (_, i) => [a + ((b - a) * i) / n, r(a + ((b - a) * i) / n)]),
      40,
    )
  }
  // Heights read on A47247 through its camera.
  band(y, 7.2, paint.white)
  band(7.2, 7.6, 0x93a3b3)
  band(7.6, 7.68, 0xc78a55)
  band(7.68, 8.08, 0x7f9a72)
  band(8.08, 9.8, paint.white)
  // Dark dome, a little more than half a ball.
  f.use('plaster', 0x79767a)
  const R = 1.7,
    c = 10.78
  const dome = [[9.6, 1.1]]
  for (let i = 0; i <= 16; i++) {
    const a = -0.62 + ((Math.PI / 2 + 0.62) * i) / 16
    dome.push([c + R * Math.sin(a), Math.max(0, R * Math.cos(a))])
  }
  f.lathe(x, z, dome, 40)
  // Four pierced sails on the east side.
  f.at(x + 1.85, 9.05, z, -90, () => {
    f.use('plaster', sail, 0.9)
    f.at(
      0,
      0,
      0,
      0,
      () =>
        f.lathe(
          0,
          0,
          [
            [-0.13, 0],
            [-0.13, 0.13],
            [0.13, 0.13],
            [0.13, 0],
          ],
          14,
        ),
      Math.PI / 2,
    )
    f.tube(
      [
        [0, 0, -0.75],
        [0, 0, 0.1],
      ],
      0.07,
      10,
    )
    for (let k = 0; k < 4; k++) {
      const a = ((k * 90 + 14) * Math.PI) / 180,
        co = Math.cos(a),
        si = Math.sin(a)
      const p = ([u, v]: number[]) => [u * co - v * si, u * si + v * co]
      const tip = Array.from({ length: 9 }, (_, i) => {
        const t = -1 + i / 4
        return [0.54 * -t, 3.2 + 0.09 * (1 - t * t)]
      })
      f.use('plaster', sail)
      f.slab(
        [[-0.4, 0.82], [0.4, 0.82], ...tip].map(p),
        0,
        0.05,
        [
          [
            [-0.1, 1.7],
            [0.1, 1.7],
            [0.1, 2.98],
            [-0.1, 2.98],
          ].map(p),
        ],
        true,
      )
      f.use('plaster', sail, 0.82)
      const [A, B] = [p([0, 0.1]), p([0, 1.5])]
      f.bar([A[0], A[1], -0.03], [B[0], B[1], -0.03], 0.11, 0.05)
      for (const v of [1.12, 3.05]) {
        const [C, D] = [p([-0.4, v]), p([0.4, v])]
        f.bar([C[0], C[1], -0.02], [D[0], D[1], -0.02], 0.07, 0.03)
      }
    }
  })
}
// The crown of a roof, from its lip to the top.
function cloth(
  f: Form,
  outline: readonly (readonly number[])[],
  middle: readonly number[],
  steps: readonly (readonly [number, number, number])[],
) {
  const line = [...outline].reverse()
  skin(
    f,
    steps.map(([inward, out, y], i) =>
      line.map(([x, z], j) => {
        const dx = x - middle[0],
          dz = z - middle[1],
          k = 1 - inward + out / Math.hypot(dx, dz)
        const calm = Math.min(1, i / 2) * Math.min(1, (1 - inward) * 3)
        const sag =
          0.024 * uneven(x * 0.8 + z * 0.5 + i * 0.4, middle[0]) +
          0.007 * uneven(z * 2.7 - x * 1.9 - i, 5)
        return [middle[0] + dx * k, y + calm * sag, middle[1] + dz * k] as const
      }),
    ),
    true,
    // Soiled in slow clouds, and darker in runs down from the top.
    (i, j) => {
      const [x, z] = line[j],
        k = 1 - steps[i][0],
        [u, v] = [middle[0] + (x - middle[0]) * k, middle[1] + (z - middle[1]) * k]
      const cloud = uneven(u * 1.3 + v * 0.7, 3) * uneven(v * 1.6 - u * 0.5, 8),
        run = uneven(j * 1.7, 11) * Math.min(1, 4 * steps[i][0])
      return between(paint.felt, paint.felt, 0, 1 + 0.22 * cloud + 0.06 * run)
    },
  )
}
// Fascia, rolled lip and swelling crown of one felt roof.
export function toadstool(
  f: Form,
  outline: number[][],
  middle: number[],
  y: number,
  crown: readonly (readonly [number, number, number])[],
  band = 0.2,
  soft = false,
) {
  // Smooth cream paint, still fresh in the summer (A47224S): stains made concrete of it.
  f.use('gypsum', 0xddd6bf)
  deck(f, outline, y, y, true)
  f.use('gypsum', 0xe8dfb8)
  cap(f, outline, middle, [
    [0, 0, y],
    [0, 0.02, y + band],
  ])
  // Rolled reed, bound and uneven.
  lip(f, outline, y + band - 0.01, middle[0], soft)
  // Cloth over a light frame: it sags between the ribs, and its sheets lap in level rings.
  f.use('plaster', paint.felt, 1.04)
  const steps = [[0, 0, y + band + 0.335] as const, ...crown]
  const dense = steps.flatMap((a, i) => {
    const b = steps[i + 1]
    if (!b) return [a]
    const n = Math.max(1, Math.round(Math.hypot((b[0] - a[0]) * 3, b[2] - a[2]) / 0.22))
    return Array.from(
      { length: n },
      (_, k) =>
        a.map((v, m) => v + ((b[m] - v) * k) / n) as unknown as readonly [number, number, number],
    )
  })
  const line = finer(outline, 0.3)
  cloth(f, line, middle, dense)
}
// Lifts whatever is drawn inside, by a height that depends on x.
function raise(f: Form, lift: (x: number) => number, draw: () => void) {
  const before = new Map([...f.parts].map(([k, part]) => [k, part.count]))
  draw()
  for (const [k, { p, count }] of f.parts)
    for (let i = before.get(k) ?? 0; i < count; i++) p[3 * i + 1] += lift(p[3 * i])
}
// Window with a head of three straight sides, cream like its wall (A47196S).
function pointed(f: Form, sill: number, w: number, h: number) {
  const head = (k: number) => [
    [w / 2 + k, sill - k],
    [w / 2 + k, sill + h * 0.72],
    [w * 0.22, sill + h + k],
    [-w * 0.22, sill + h + k],
    [-w / 2 - k, sill + h * 0.72],
    [-w / 2 - k, sill - k],
  ]
  f.use('plaster', 0xe4dbba)
  f.slab(head(0.055), 0, 0.03, [head(0)], true)
  f.use('plaster', 0x3b3833)
  f.slab(head(0), 0, 0.004)
  f.use('pane', 0xeef2ee)
  f.slab(head(0), 0.012, 0.002)
  f.use('plaster', 0xe4dbba)
  f.box(0, sill, 0.014, 0.035, h, 0.024)
}
// Oval board on two chains under the porch. Only its first line can be read (A47196S).
function oval(f: Form, side: number) {
  f.use('plaster', 0xddd0a4)
  const line = Array.from({ length: 36 }, (_, i) => [
    0.36 * Math.cos((i * Math.PI) / 18),
    2.96 + 0.17 * Math.sin((i * Math.PI) / 18),
  ])
  f.at(0.42 * side, 0, 0, 0, () => {
    f.slab(line, -0.012, 0.024, [], true)
    f.use('metal', 0x5a5346)
    for (const s of both) f.box(s * 0.2, 3.09, 0, 0.008, 0.2, 0.008)
    f.use('plaster', 0x4a3a2c)
    const name = jouetDeParis()
    raised(f, shift(name, 0, 2.995), 0.012, 0.0135)
    f.at(0, 0, 0, 180, () => raised(f, shift(name, 0, 2.995), 0.012, 0.0135))
  })
}
function shop(f: Form) {
  // Long low house behind the tower, under a felt hood on columns.
  const { left, far, near, y } = mill
  const r = -9.8
  f.use('plaster', paint.cream)
  f.box((left + r) / 2, y, (far + near) / 2 + 0.02, r - left, 2.35, near - far - 0.5, 0.01)
  f.box(-11.3, y + 2.3, (far + near) / 2 + 0.02, 3, 0.45, near - far - 0.5)
  f.box(-14, y + 2.3, (far + near) / 2 + 0.02, 1.6, 0.17, near - far - 0.5)
  f.box(-12.95, y + 2.3, (far + near) / 2 + 0.02, 0.5, 0.33, near - far - 0.5)
  f.use('plaster', 0xbdb498)
  for (const e of both) {
    const z = (far + near) / 2 + 0.02 + e * ((near - far) / 2 - 0.25)
    for (let x = left + 0.22; x < r; x += 0.22) f.box(x, y, z, 0.007, 2.35, 0.004)
    f.at(-11.6, 0, z, e > 0 ? 0 : 180, () => pointed(f, 1.7, 0.95, 1.06))
    f.at(-12.95, 0, z, 90, () => oval(f, e))
  }
  const line = [...rounded(-19.6, -9.6, far - 0.55, near + 0.55, 2.2, 7)].map(([x, z], i) => [
    x,
    z + 0.14 * Math.sin(i * 1.13) * Math.sign(z - 0.95),
  ])
  // Over the shop the roof stands 0.35 m higher than over the porch, and slopes down between them.
  const lift = (x: number) => 0.35 * T.MathUtils.smoothstep(x, -13.6, -12.7)
  raise(f, lift, () =>
    toadstool(f, line, [-13.8, 0.95], 3.08, [
      [0.18, 0, 4.0],
      [0.4, 0, 4.45],
      [0.6, 0, 4.72],
      [0.8, 0, 4.85],
      [1, 0, 4.9],
    ]),
  )
  // Eyebrow dormer and a round chimney pot of the same felt.
  for (const e of both) {
    f.use('plaster', paint.roll)
    skin(
      f,
      [0, 1].map((t) =>
        Array.from({ length: 13 }, (_, i) => {
          const a = (i * Math.PI) / 12
          return [
            -12.4 - e * 0.62 * Math.cos(a),
            4.0 + 0.95 * Math.sin(a),
            0.95 + e * (2.35 - 1.7 * t),
          ] as const
        }),
      ),
    )
    f.use('plaster', 0xe8e2cf)
    f.at(-12.4, 0, 0.95 + e * 2.22, e > 0 ? 0 : 180, () => {
      const half = Array.from({ length: 13 }, (_, i) => {
        const a = (i * Math.PI) / 12
        return [0.6 * Math.cos(a), 4.0 + 0.92 * Math.sin(a)]
      })
      f.slab(half, 0, 0.03)
      f.use('glass', 0x4d5a5c)
      f.slab(
        half.map(([x, q]) => [x * 0.55, 4.05 + (q - 4) * 0.62]),
        0.032,
        0.01,
      )
    })
  }
  // Porch on banded columns over the half round steps (plan I.127).
  for (const [x, z] of [
    [-18.2, -1.55],
    [-18.2, 3.3],
  ])
    column(f, x, z, 0.32, y, 3.1)
  const arc = (k: number) => {
    const n = 20
    return [
      ...Array.from({ length: n + 1 }, (_, i) => {
        const a = Math.PI / 2 + (Math.PI * i) / n
        return [-18.3 + k * Math.cos(a), 0.95 + k * Math.sin(a)]
      }),
      [-14.7, 0.95 - k],
      [-14.7, 0.95 + k],
    ]
  }
  f.use('stone', 0xbdb39c)
  for (let i = 0; i < 4; i++) deck(f, arc(4.1 - i * 0.29), 0, 0.155 * (i + 1))
  // Shop front under the porch, with a painted band.
  f.at(left - 0.01, 0, 0.95, 90, () => {
    // No plate shows this side. The door repeats the one in the gable.
    door(f, y, 1.0, 1.98)
    for (const e of both) window(f, e * 1.75, y + 0.8, 0.01, 1.3, 1.15)
    for (const [Y, c] of [
      [2.86, 0xa0b4c6],
      [2.76, 0xb8664c],
      [2.66, 0xd8b56a],
    ] as const) {
      f.use('plaster', c)
      f.box(0, Y, 0.012, 5.8, 0.085, 0.02)
    }
  })
}
export function column(
  f: Form,
  x: number,
  z: number,
  r: number,
  y0: number,
  y1: number,
  bands?: number[][],
  finish: Finish = 'plaster',
) {
  const list = bands ?? [
    [y0 + 0.45, y0 + 0.6, paint.green],
    [y1 - 0.62, y1 - 0.42, 0x6f9477],
    [y1 - 0.42, y1 - 0.36, 0xd3bd6c],
  ]
  let y = y0
  for (const [a, b, colour] of list) {
    f.use(finish, paint.white, 1.04)
    f.lathe(
      x,
      z,
      [
        [y, r],
        [a, r],
      ],
      32,
    )
    f.use(finish, colour)
    f.lathe(
      x,
      z,
      [
        [a, r],
        [b, r],
      ],
      32,
    )
    y = b
  }
  f.use(finish, paint.white, 1.04)
  f.lathe(
    x,
    z,
    [
      [y, r],
      [y1, r],
    ],
    32,
  )
}
export function windmill(f: Form) {
  house(f)
  tower(f)
  shop(f)
  const { far, near, y } = mill
  // Platform, its board screen and the dark rail along both banks.
  f.use('stone', 0xb9ad94)
  f.box(-9.9, 0, (far + near) / 2, 9.9, y, near - far)
  for (const e of both)
    f.at(0, 0, 0.95, 0, () => {
      // A boarded door by the house, then a fence to the corner of the shop, and the dark rail before
      // both (A47196S; A47247 shows the other side).
      const cream = 0xddd3ae,
        [x0, z0] = [-5.9, 2.78 * e],
        [x1, z1] = [-9.8, 3.08 * e],
        long = Math.hypot(x1 - x0, z1 - z0),
        high = 1.76
      const planks = (l: number, h: number, front: number) => {
        for (let x = -l / 2 + 0.16; x < l / 2 - 0.05; x += 0.165) {
          f.use('plaster', 0xa89f7c)
          f.box(x, y + 0.02, front, 0.007, h - 0.04, 0.003)
        }
      }
      f.at((x0 + x1) / 2, 0, (z0 + z1) / 2, (-Math.atan2(z1 - z0, x0 - x1) * 180) / Math.PI, () => {
        f.use('plaster', cream)
        f.box(0, y, 0, long, high, 0.05)
        f.box(0, y + high, 0, long + 0.03, 0.045, 0.11, 0.006)
        for (const s of both) planks(long, high, s * 0.026)
      })
      f.at(x0, 0, e * 2.24, -90, () => {
        f.use('plaster', cream, 1.03)
        f.box(0, y + 0.03, 0, 1.06, high - 0.03, 0.045)
        f.box(0, y + high, 0, 1.12, 0.045, 0.11, 0.006)
        for (const s of both) {
          f.use('plaster', cream, 1.06)
          f.box(s * 0.5, y, 0.03, 0.09, high, 0.03, 0.004)
          planks(0.9, high, s * 0.024)
        }
      })
      f.use('plaster', 0x5f6770)
      const Z = e * 3.18
      const post = (x: number, z: number) => f.box(x, y - 0.1, z, 0.17, 1.06, 0.17, 0.012)
      post(-4.65, e * 2.2)
      for (const x of [-4.65, -7.1, -9.5]) post(x, Z)
      for (const Y of [y + 0.32, y + 0.72]) {
        f.box(-7.08, Y, Z, 4.8, 0.12, 0.06, 0.01)
        f.box(-4.65, Y, e * 2.69, 0.06, 0.12, 0.9, 0.01)
      }
      // Board trees between the fence and the tower.
      cypress(f, -9.2, e * 2.42, 7.6, 0.95, fir.dark, -84, y)
      cypress(f, -7, e * 2.32, 4.95, 0.95, fir.mid, -97, y)
      // Close to the tower stands a dark one on the south side (A47247) and a pale one on the north (A47196S).
      if (e > 0) cypress(f, -6.2, 2.24, 4.95, 0.66, fir.dark, -78, y, true)
      else cypress(f, -7.35, -2.3, 3.9, 0.8, fir.pale, -78, y)
    })
}
// Heights over the step, read on the eastern column in A47196S.
const bowBands = [
  [0.001, 0.28, 0x8d9caa],
  [0.29, 0.5, 0xcdbd72],
  [0.502, 0.535, 0x9aa3a4],
  [2.48, 2.655, 0x7f9f7c],
]
// Round shop in the middle of each long side: a bow between two columns.
export function rotunda(f: Form, side: number) {
  f.at(-10, 0, side < 0 ? -8.3 : 10.35, side < 0 ? 0 : 180, () => {
    f.use('plaster', paint.white)
    f.box(0, 0, -1.4, 5.9, 3.05, 2.6, 0.01)
    const bow = (r: number, o: number) =>
      Array.from({ length: 25 }, (_, i) => {
        const t = -1 + i / 12
        return [-t * r, o + 1.0 * Math.sqrt(Math.max(0, 1 - t * t * 0.96))]
      })
    f.use('stone', 0xc4b99f)
    deck(f, [[-3.1, -0.2], [3.1, -0.2], ...bow(3.1, 0.62)], 0, 0.16)
    deck(f, [[-2.8, -0.2], [2.8, -0.2], ...bow(2.8, 0.32)], 0, 0.32)
    // Three lights with the display behind them.
    f.use('plaster', paint.white)
    f.box(0, 0.3, 0.02, 5.6, 0.72, 0.2, 0.01)
    f.box(0, 2.35, 0.02, 5.6, 0.75, 0.2, 0.01)
    for (const x of [-2.55, -0.95, 0.95, 2.55]) f.box(x, 1, 0.02, x * x > 3 ? 0.6 : 0.36, 1.4, 0.2, 0.01)
    f.use('pane', 0xeef2ee)
    for (const x of [-1.68, 0, 1.68])
      f.quad([x - 0.74, 1, 0.05], [x + 0.74, 1, 0.05], [x + 0.74, 2.36, 0.05], [x - 0.74, 2.36, 0.05])
    for (const e of both)
      column(
        f,
        e * 2.05,
        0.62,
        0.33,
        0.32,
        3.1,
        bowBands.map(([a, b, c]) => [0.32 + a, 0.32 + b, c]),
      )
    // Bands of the columns run on over the wall beside them (A47196S).
    for (const e of both)
      for (const [a, b, colour] of bowBands) {
        f.use('plaster', colour)
        f.box(e * 2.62, 0.32 + a, 0.123, 0.5, b - a, 0.006)
      }
    const top = [0.6, -1.5]
    const crown = [
      [0.15, 0, 3.8],
      [0.33, 0, 4.08],
      [0.46, 0, 4.7],
      [0.6, 0, 5.35],
      [0.74, 0, 5.8],
      [0.88, 0, 6.05],
      [1, 0, 6.12],
    ] as const
    const line = [
      ...Array.from({ length: 41 }, (_, i) => {
        const a = (i * Math.PI) / 40
        return [3.25 * Math.cos(a), 0.35 + (1.25 + 0.19 * Math.cos(a * 6)) * Math.sin(a)]
      }),
      ...[-1, -2, -2.8].map((z) => [-3.25, z]),
      ...[-2, -1, 0, 1, 2].map((x) => [x, -2.95]),
      ...[-2.8, -2, -1].map((z) => [3.25, z]),
    ]
    toadstool(f, line, top, 3.06, crown, 0.22, true)
    // Pale band sewn over the hump (A47245S).
    f.use('plaster', 0xebe7dc)
    const from = [-3.05, 0.1]
    const rib = crown.map(([t, , y]) => [
      from[0] + (top[0] - from[0]) * t,
      y + 0.05,
      from[1] + (top[1] - from[1]) * t,
    ])
    for (let i = 1; i < rib.length; i++) {
      const [a, b] = [rib[i - 1], rib[i]] as unknown as [XYZ, XYZ]
      f.bar(a, b, 0.32, 0.17)
    }
  })
}
// Wall behind the shops. On the street it rises into the board with the name.
export function wall(f: Form) {
  for (const line of ring)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1],
        [c, d] = line[i],
        l = Math.hypot(c - a, d - b)
      const east = Math.min(a, c) > 25 && b < 0
      f.at((a + c) / 2, 0, (b + d) / 2, (Math.atan2(d - b, c - a) * 180) / Math.PI, () => {
        const low = east ? 2.15 : 2.4
        f.use('plaster', paint.cream)
        f.box(0, 0, 0, l + 0.05, low, 0.14)
        f.use('plaster', 0xc4bb9c)
        for (let x = -l / 2 + 0.3; x < l / 2; x += 0.3)
          for (const e of both) f.box(x, 0.02, e * 0.0705, 0.006, low - 0.04, 0.003)
        f.use('zinc', 0x6d6a64)
        f.box(0, low, 0, l + 0.1, 0.045, 0.3, 0.008)
        if (!east) return
        f.use('plaster', paint.cream, 1.04)
        f.box(0, low + 0.045, 0, l + 0.05, 3.12 - low, 0.12)
        f.use('plaster', 0xb9b096)
        f.box(0, 3.16, 0, l + 0.06, 0.05, 0.17, 0.006)
      })
    }
  cypress(f, 29, -5.95, 7.5, 1.2, fir.dark, -90, 1)
  cypress(f, 28.8, -6.85, 5.2, 1.15, fir.mid, -96, 1)
  cypress(f, 28.6, -8.0, 5.75, 0.8, fir.mid, -84, 1)
}
