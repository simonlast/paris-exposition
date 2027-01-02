import { raised, type Form, type XYZ } from '../cours/form.ts'
import { turfed } from '../../plants/gardens.ts'
import { paper } from '../../kit/paintings.ts'
import { gateName, jumeau, societe, villageName } from '../../kit/signs/jouet.ts'
import { shift } from '../../kit/signs/pen.ts'
import { arch, archPapers, leaf, shutters } from './arches.ts'
import { column, toadstool, windmill } from './mill.ts'
import {
  arches,
  columns,
  ends,
  great,
  basket,
  lamps,
  mill,
  pickets as fences,
  platform,
  stalls,
} from './plan.ts'
import {
  between,
  both,
  cut,
  deck,
  doll,
  finer,
  hoops,
  paint,
  pickets,
  rounded,
  skin,
  smooth,
  uneven,
} from './parts.ts'
import { gaps } from './stalls.ts'

const ink = 0x3c4660

// Blue tapered mast with four yellow arms (A47247).
function lamp(f: Form, x: number, z: number) {
  f.at(x, 0, z, 0, () => {
    const mast = (y0: number, y1: number, a: number, b: number, colour: number) => {
      f.use('plaster', colour)
      const p = (s: number, y: number, i: number): XYZ => {
        const k = [
          [-1, 1],
          [1, 1],
          [1, -1],
          [-1, -1],
        ][i % 4]
        return [(k[0] * s) / 2, y, (k[1] * s) / 2]
      }
      for (let i = 0; i < 4; i++)
        f.standing(() => f.quad(p(a, y0, i), p(a, y0, i + 1), p(b, y1, i + 1), p(b, y1, i)))
    }
    f.use('plaster', 0xd8cda2)
    f.box(0, 0, 0, 0.66, 0.16, 0.66, 0.012)
    f.use('plaster', paint.yellow)
    for (const [y, w] of [
      [0.16, 0.42],
      [0.25, 0.37],
      [0.34, 0.42],
      [0.42, 0.35],
    ])
      f.box(0, y, 0, w, 0.085, w, 0.018)
    mast(0.5, 3.24, 0.29, 0.215, 0x8b98a3)
    mast(3.36, 4.78, 0.205, 0.165, 0x8b98a3)
    mast(4.92, 5.3, 0.15, 0.13, 0x68779a)
    mast(5.3, 5.5, 0.13, 0.0, 0x68779a)
    f.use('plaster', paint.yellow)
    for (const y of [3.2, 3.29, 3.38])
      f.box(0, y, 0, y === 3.29 ? 0.25 : 0.29, 0.07, y === 3.29 ? 0.25 : 0.29, 0.016)
    for (const y of [4.74, 4.83, 4.92])
      f.box(0, y, 0, y === 4.83 ? 0.2 : 0.235, 0.07, y === 4.83 ? 0.2 : 0.235, 0.014)
    for (let k = 0; k < 4; k++)
      f.at(0, 0, 0, k * 90, () => {
        // Arm sawn from a board: up from the mast, over, and down in a scroll.
        const line = smooth(
          [
            [0.07, 4.93],
            [0.2, 5.14],
            [0.42, 5.13],
            [0.58, 4.86],
            [0.74, 4.63],
            [0.94, 4.6],
            [1.1, 4.62],
          ],
          2,
          true,
        )
        const top: number[][] = [],
          low: number[][] = []
        line.forEach(([x, y], i) => {
          const a = line[Math.max(0, i - 1)],
            b = line[Math.min(line.length - 1, i + 1)],
            l = Math.hypot(b[0] - a[0], b[1] - a[1])
          const nx = -(b[1] - a[1]) / l,
            ny = (b[0] - a[0]) / l,
            t = 0.062 - (0.022 * i) / line.length
          top.push([x + nx * t, y + ny * t])
          low.push([x - nx * t, y - ny * t])
        })
        cut(f, paint.yellow, [...low, ...top.reverse()], -0.03, 0.06)
        f.use('plaster', paint.yellow, 1.05)
        const ball = Array.from({ length: 9 }, (_, i) => {
          const a = -Math.PI / 2 + (i * Math.PI) / 8
          return [4.72 + 0.055 * Math.sin(a), 0.055 * Math.cos(a)]
        })
        f.lathe(1.0, 0, ball, 12)
        // Lantern: dark hipped lid, yellow frame, clear glass.
        const X = 1.0,
          t = 4.5,
          w = 0.33,
          h = 0.3
        f.use('zinc', 0x62666a)
        const lid: XYZ[] = [
          [X - 0.27, t, 0.27],
          [X + 0.27, t, 0.27],
          [X + 0.27, t, -0.27],
          [X - 0.27, t, -0.27],
        ]
        for (let i = 0; i < 4; i++) f.tri(lid[i], lid[(i + 1) % 4], [X, t + 0.13, 0])
        f.quad(lid[3], lid[2], lid[1], lid[0])
        f.use('plaster', paint.yellow)
        for (const y of [t - 0.03, t - h - 0.02]) {
          for (const e of both) {
            f.box(X, y, (e * w) / 2, w + 0.03, 0.03, 0.03)
            f.box(X + (e * w) / 2, y, 0, 0.03, 0.03, w)
          }
        }
        for (const a of both)
          for (const b of both) f.box(X + (a * w) / 2, t - h, (b * w) / 2, 0.026, h, 0.026)
        f.use('zinc', 0x8d8d86)
        f.box(X, t - h - 0.02, 0, w, 0.012, w)
        f.lathe(
          X,
          0,
          [
            [t - h, 0.012],
            [t - h + 0.1, 0.012],
          ],
          6,
        )
        f.use('glass', 0xe8e3d2)
        f.lathe(
          X,
          0,
          [
            [t - h + 0.1, 0.02],
            [t - h + 0.15, 0.04],
            [t - h + 0.2, 0.03],
            [t - h + 0.225, 0],
          ],
          10,
        )
        f.use('pane', 0xeef0ea)
        const g = w / 2 - 0.004
        for (let i = 0; i < 4; i++)
          f.at(X, 0, 0, i * 90, () =>
            f.quad([-g, t - h, g], [g, t - h, g], [g, t - 0.03, g], [-g, t - 0.03, g]),
          )
      })
  })
}

// Show cases of the Société française des bébés et jouets and of Jumeau, on a low platform under one
// felt roof. Measured on A47186S and A47224S together with tools/toyCase.py. A narrow end case
// stands between two banded piers, and the long cases reach further out on both sides of it.
const cases = {
  left: 8.9,
  right: 14.45,
  far: -0.78,
  near: 2.38,
  pier: [14.54, 0.97],
  end: 14.5,
} as const
const showcase = () => {
  const c = cases,
    long = c.right - c.left,
    x0 = c.left + long / 2,
    end = 2 * c.pier[1] - 0.4
  const front = [
    [x0, c.near - 0.16, 0, long - 0.3],
    [x0, c.far + 0.16, 180, long - 0.3],
    [c.end - 0.14, (c.far + c.near) / 2, -90, end - 0.1],
  ] as const
  return { long, x0, end, front }
}
// A step of rough cement: worn paler along its edge, a fine joint a hand behind it, a stained riser,
// and on the lower tread the earth that shoes leave (A47224S, A47186S). Where each stain lies is ours.
function cement(
  f: Form,
  [l, r, far, near]: readonly [number, number, number, number],
  c: number,
  y0: number,
  y1: number,
  tread = 0,
) {
  // The same points for every distance in from the edge.
  const outer = finer(rounded(l, r, far, near, c, 3), 0.16).reverse()
  const hold = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
  const at = (d: number) =>
    outer.map(([x, z]) => {
      const [u, v] = [hold(x, l + c, r - c), hold(z, far + c, near - c)]
      if (d >= c) return [hold(u, l + d, r - d), hold(v, far + d, near - d)]
      return [u + ((x - u) * (c - d)) / c, v + ((z - v) * (c - d)) / c]
    })
  const [clean, grey, earth] = [0xd0c8b7, 0xa89f8f, 0x7b6f5e]
  const cloud = (x: number, z: number) =>
    0.5 +
    0.5 * uneven(x * 1.9 + z * 0.8, 2) * Math.sign(uneven(z * 0.9 - x * 0.3, 7)) +
    0.28 * uneven(z * 6.3 - x * 4.1, 5)
  const dust = (x: number, z: number, d: number) => {
    const t = Math.min(1, Math.max(0, cloud(x, z)))
    if (!tread) return between(clean, grey, 0.12 + 0.42 * t)
    // Earth gathers in the corner under the next riser.
    const deep = Math.min(1, Math.max(0, (d - 0.05) / 0.22))
    return between(clean, earth, Math.min(1, 0.2 + deep * (0.35 + 0.65 * t)))
  }
  f.use('stone', clean)
  const rise = [y0, y0 + 0.35 * (y1 - y0), y1 - 0.012].map((y) =>
    at(0).map(([x, z]) => [x, y, z] as const),
  )
  skin(f, rise, true, (row, i) => {
    const [x, , z] = rise[0][i],
      t = Math.min(1, Math.max(0, cloud(x * 1.7, z * 1.7 + 4)))
    return between(row > 1 ? clean : grey, row ? grey : earth, 0.3 + 0.5 * t)
  })
  const ins = [0, 0.012, 0.04, 0.07, 0.0755, 0.0795, 0.085, 0.15, 0.25, 0.37, 0.5].filter(
      (d) => !tread || d <= tread,
    ),
    flat = ins.map((d) => at(d).map(([x, z]) => [x, d ? y1 : y1 - 0.012, z] as const))
  skin(f, flat, true, (row, i) => {
    const [x, , z] = flat[row][i],
      d = ins[row],
      seam = d > 0.072 && d < 0.082
    const c = dust(x, z, d)
    return seam ? (c.map((v) => v * 0.45) as unknown as typeof c) : c
  })
  if (tread) return
  // The seam to the middle can't gape: the slab goes on just beneath.
  f.use('stone', clean, 0.8)
  deck(f, rounded(l + 0.4, r - 0.4, far + 0.4, near - 0.4, 0.02, 1), y1 - 0.02, y1 - 0.006)
  const [a, b, e, g] = [l + 0.5, r - 0.5, far + 0.5, near - 0.5],
    n = Math.round((b - a) / 0.2),
    m = Math.round((g - e) / 0.2)
  const field = Array.from({ length: m + 1 }, (_, j) =>
    Array.from({ length: n + 1 }, (_, i) => [a + ((b - a) * i) / n, y1, g - ((g - e) * j) / m] as const),
  )
  skin(f, field, false, (j, i) => dust(field[j][i][0], field[j][i][2], 1))
}
function pavilion(f: Form) {
  const { left, right, far, near, y } = platform
  cement(f, [left - 0.32, right + 0.18, far - 0.32, near + 0.32], 0.3, 0, y / 2, 0.5)
  cement(f, [left, right, far, near], 0.25, y / 2, y)
  const under = 3.44
  const bands = [
    [0.67, 0.71, 0x7d8f74],
    [0.72, 0.83, 0xbd8159],
    [0.83, 0.93, 0xc9b06a],
    [0.935, 0.957, 0x7b8894],
    [2.94, 3, 0x75828f],
    [3.03, 3.21, 0xb7a154],
  ]
  for (const [x, z] of columns) column(f, x, z, 0.53, y, under, bands, 'gypsum')
  toadstool(
    f,
    rounded(left - 0.25, right + 1.35, far - 0.75, near + 0.75, 2.1, 8),
    [11.85, 0.8],
    under,
    [
      [0.1, 0, 4.32],
      [0.2, 0, 4.7],
      [0.34, 0, 5.15],
      [0.52, 0, 5.52],
      [0.72, 0, 5.74],
      [0.88, 0, 5.82],
      [1, 0, 5.84],
    ],
  )
  // Joints of the ceiling's boards (A47224S, A47198S).
  f.use('plaster', 0x9c9686)
  for (let x = left + 1.6; x < right - 0.6; x += 1.52)
    f.box(x, under - 0.003, (far + near) / 2, 0.009, 0.003, near - far + 1.4)
  for (const z of [far + 0.9, (far + near) / 2, near - 0.9])
    f.box((left + right) / 2 + 0.4, under - 0.003, z, right - left + 0.6, 0.003, 0.009)
  // Boarding hidden over the ceiling. Without its thickness the sun leaks in along the tops of the
  // walls, as a row of bright teeth.
  f.use('wood', 0x6b5a45)
  deck(
    f,
    rounded(left - 0.1, right + 1.1, far - 0.55, near + 0.55, 1.95, 6),
    under + 0.03,
    under + 0.19,
    true,
  )
  const c = cases,
    mid = (c.far + c.near) / 2
  // Banded piers on both sides of the end case.
  for (const e of both) {
    const [x, off] = c.pier,
      z = mid + e * off
    let q = y
    for (const [a, b, colour] of [
      [y, 0.6, 0x74818d],
      [0.63, 0.74, 0xbd7a56],
      [0.77, 0.81, 0xc3a75c],
      [2.93, 2.965, 0xb7a154],
      [2.985, 3.1, 0xb56a50],
      [3.13, 3.31, 0x5f6e7f],
    ]) {
      f.use('gypsum', paint.cream, 1.05)
      if (a > q) f.box(x, q, z, 0.4, a - q, 0.4)
      f.use('gypsum', colour)
      f.box(x, a, z, 0.4, b - a, 0.4)
      q = b
    }
    f.use('gypsum', paint.cream, 1.05)
    f.box(x, q, z, 0.4, under - q, 0.4)
  }
  // Walls of upright boards, whose joints show close to.
  const boards = (w: number, low: number, high: number) => {
    f.use('gypsum', 0xc4bba6)
    for (let u = -w / 2 + 0.11; u < w / 2 - 0.03; u += 0.11)
      f.quad([u, low, 0.0008], [u + 0.003, low, 0.0008], [u + 0.003, high, 0.0008], [u, high, 0.0008])
  }
  const side = (
    x: number,
    z: number,
    turn: number,
    w: number,
    [sill, head]: readonly [number, number],
    lights: readonly (readonly [number, number])[],
  ) =>
    f.at(x, 0, z, turn, () => {
      f.use('gypsum', paint.cream)
      f.box(0, y, -0.08, w, sill - y, 0.16)
      f.box(0, head, -0.08, w, under - head, 0.16)
      // Posts between the panes, flush with the wall.
      let q = -w / 2
      for (const [a, b] of [...lights, [w / 2, w / 2]]) {
        f.box((q + a) / 2, sill, -0.08, a - q, head - sill, 0.16)
        q = b
      }
      // A thin frame just behind the face, then the pane.
      f.use('plaster', 0xd8cfb8)
      for (const [a, b] of lights) {
        for (const h of [sill, head - 0.018]) f.box((a + b) / 2, h, -0.035, b - a, 0.018, 0.05)
        for (const u of [a + 0.009, b - 0.009]) f.box(u, sill, -0.035, 0.018, head - sill, 0.05)
      }
      f.use('pane', 0xeef2ee)
      for (const [a, b] of lights)
        f.quad([a, sill, -0.045], [b, sill, -0.045], [b, head, -0.045], [a, head, -0.045])
      f.use('plaster', 0x6b645a)
      f.box(0, sill - 0.03, -0.45, w - 0.1, 0.03, 0.6)
      boards(w, y, sill - 0.02)
    })
  const { long, x0, end } = showcase()
  // Flat brown letters of paint.
  const lettering = 0x6a5a4e
  for (const [z, turn] of [
    [c.near, 0],
    [c.far, 180],
  ] as const) {
    const panes = [
      [-long / 2 + 0.13, -0.12],
      [0.12, long / 2 - 0.13],
    ] as const
    side(x0, z, turn, long, [1.144, 2.749], panes)
    f.at(x0, 0, z, turn, () => {
      f.use('plaster', lettering)
      raised(f, societe(), 0.0004, 0.0016)
    })
  }
  // Narrow wall between a pier and the corner, with a small green box (A47224S).
  for (const e of both)
    f.at(c.right, 0, mid + e * 1.36, -90, () => {
      f.use('plaster', paint.cream)
      f.box(0, y, -0.08, 0.44, under - y, 0.16)
      boards(0.44, y, under)
      f.use('plaster', paint.green)
      const x = e * -0.02
      f.lathe(
        x,
        0.09,
        [
          [1.72, 0],
          [1.72, 0.1],
          [2.0, 0.135],
        ],
        4,
      )
      f.box(x, 1.99, 0.09, 0.26, 0.025, 0.2, 0.006)
    })
  // The end case. Its name board ends in a joint above the pane, and a board lies on its sill.
  side(c.end, mid, -90, end, [1.12, 2.72], [[-end / 2 + 0.055, end / 2 - 0.055]])
  f.at(c.end, 0, mid, -90, () => {
    f.use('plaster', 0x8d8570)
    f.quad(
      [-end / 2, 2.822, 0.0008],
      [end / 2, 2.822, 0.0008],
      [end / 2, 2.828, 0.0008],
      [-end / 2, 2.828, 0.0008],
    )
    f.use('plaster', 0xeee6cf)
    f.box(0, 1.06, 0.03, end, 0.06, 0.26, 0.006)
    f.use('plaster', lettering)
    raised(f, jumeau(), 0.0004, 0.0016)
  })
  // The far end is on no plate: a plain wall of the same boards.
  f.at(c.left, 0, mid, 90, () => {
    const w = c.near - c.far
    f.use('plaster', paint.cream)
    f.box(0, y, -0.08, w, under - y, 0.16)
    boards(w, y, under)
  })
  // Shelf round the inside with a white toy fence before the dolls.
  const { front } = showcase()
  for (const [x, z, turn, w] of front)
    f.at(x, 0, z, turn, () => {
      f.use('plaster', paint.white, 1.05)
      for (const h of [1.2, 1.29]) f.box(0, h, 0, w, 0.012, 0.01)
      for (let u = -w / 2 + 0.02; u < w / 2; u += 0.065) f.box(u, 1.16, 0.006, 0.022, 0.18, 0.008)
    })
  // Dolls' houses stand among them.
  const house = (x: number, z: number, turn: number, k: number) =>
    f.at(x, 1.15, z, turn, () => {
      f.use('plaster', 0xe3dac6)
      f.box(0, 0, 0, 0.5 * k, 0.4 * k, 0.34 * k, 0.004)
      f.slab(
        [
          [-0.25 * k, 0.4 * k],
          [0.25 * k, 0.4 * k],
          [0, 0.66 * k],
        ],
        -0.17 * k,
        0.34 * k,
        [],
        true,
      )
      f.use('plaster', 0x8b7f6c)
      for (const e of both)
        f.at(0, 0, 0, e > 0 ? 0 : 180, () => {
          f.quad(
            [0, 0.69 * k, 0.21 * k],
            [0.31 * k, 0.365 * k, 0.21 * k],
            [0.31 * k, 0.365 * k, -0.21 * k],
            [0, 0.69 * k, -0.21 * k],
          )
          f.quad(
            [0, 0.665 * k, -0.21 * k],
            [0.31 * k, 0.34 * k, -0.21 * k],
            [0.31 * k, 0.34 * k, 0.21 * k],
            [0, 0.665 * k, 0.21 * k],
          )
        })
      f.box(0.12 * k, 0.52 * k, -0.06 * k, 0.06 * k, 0.22 * k, 0.06 * k)
      f.use('plaster', 0x5f7f92)
      f.box(0, 0, 0.17 * k, 0.09 * k, 0.2 * k, 0.012)
      for (const e of both) f.box(e * 0.15 * k, 0.13 * k, 0.17 * k, 0.09 * k, 0.12 * k, 0.012)
      f.use('plaster', 0xf1ece0)
      for (const e of both) {
        f.box(e * 0.15 * k, 0.186 * k, 0.178 * k, 0.09 * k, 0.008, 0.008)
        f.box(e * 0.15 * k, 0.13 * k, 0.178 * k, 0.008, 0.12 * k, 0.008)
        f.box(e * 0.15 * k, 0.115 * k, 0.18 * k, 0.11 * k, 0.012, 0.02)
      }
    })
  for (const [z, turn] of [
    [c.near - 0.62, 0],
    [c.far + 0.62, 180],
  ]) {
    house(x0 + 0.55, z, turn, 1.25)
    house(x0 - 1.7, z, turn, 0.85)
  }
}
// The dolls are a form of their own, which is left out from far away.
export function dolls(f: Form) {
  const { x0, front } = showcase()
  for (const [x, z, turn, w] of front)
    f.at(x, 0, z, turn, () => {
      for (const [back, s] of [
        [0.16, 0.42],
        [0.46, 0.68],
      ])
        for (let u = -w / 2 + 0.15; u < w / 2 - 0.1; u += 0.27 + 0.16 * f.random()) {
          const at = turn === 180 ? x0 - u : x0 + u
          // Leave room for the houses in the back row.
          if (
            back > 0.3 &&
            turn !== -90 &&
            (Math.abs(at - x0 - 0.55) < 0.5 || Math.abs(at - x0 + 1.7) < 0.38)
          )
            continue
          doll(f, u, 1.15, -back, s * f.vary(0.18), 0)
        }
    })
}

// Figures sawn from board and painted, traced from A47245S and A47198S.
type Shape = readonly [colour: number, points: string]
const read = (s: string) => s.split(' ').map((p) => p.split(',').map(Number))
type Check = { pale: number; dark: number; points: string; lean: number }
const chequer = (pale: number, dark: number, points: string, lean: number): Check => ({
  pale,
  dark,
  points,
  lean,
})
const walker: Shape[] = [
  [0xb5a93f, '472,1152 505,1168 440,1250 467,1300 455,1306 398,1252'],
  [0xb5a93f, '560,1172 595,1155 640,1280 688,1268 692,1290 640,1312 622,1312'],
  [0xd9dde0, '488,1090 530,1090 548,1105 508,1168 470,1142'],
  [0xd9dde0, '526,1088 580,1090 598,1152 560,1172'],
  [0xd6b98a, '418,1040 434,1056 400,1084 388,1076'],
  [0xd6b98a, '664,1044 697,1080 684,1101 650,1072'],
  [
    0x57804a,
    '478,965 470,975 415,1038 432,1056 462,1028 458,1082 624,1093 624,1040 652,1068 664,1042 620,990 612,955 590,920 560,903 522,903 498,922',
  ],
  [0xe6ddcc, '512,864 571,860 570,886 552,902 530,902 514,888'],
  [0xb0603a, '512,864 545,861 528,882 516,884'],
  [ink, '513,797 556,795 560,850 584,848 584,859 514,862'],
]
const girl: Shape[] = [
  [0xd6b98a, '920,988 934,990 975,1048 960,1064 936,1040'],
  [0xd6b98a, '1064,1132 1128,1178 1118,1200 1050,1158'],
  [0xd6b98a, '880,1232 894,1248 874,1268 856,1256'],
  [0xd6b98a, '1032,1262 1058,1288 1040,1308 1016,1280'],
  [0xd9c96b, '848,1252 872,1268 906,1306 878,1328 822,1282'],
  [0xd9c96b, '1086,1258 1112,1278 1112,1300 1072,1334 1040,1312 1070,1290'],
  [ink, '940,1142 1046,1238 1018,1282 966,1236 912,1266 886,1230 924,1192 916,1180'],
  [0xe2d2a8, '1000,1050 1022,1034 1046,1036 1061,1056 1060,1082 1042,1102 1016,1100 1000,1078'],
  [0xcfae4e, '1000,1072 1000,1050 1022,1034 1048,1037 1058,1052 1034,1064 1020,1058 1010,1076'],
]
const boy: Shape[] = [
  [0xd6b98a, '1346,1140 1348,1164 1274,1172 1268,1154'],
  [0xd6b98a, '1484,1158 1552,1184 1546,1206 1476,1180'],
  [0xb56a42, '1384,1212 1450,1212 1528,1258 1508,1302 1414,1254 1312,1296 1294,1254'],
  [0x8a9cb8, '1264,1258 1294,1246 1304,1272 1276,1280'],
  [0x8a9cb8, '1512,1284 1534,1292 1526,1318 1504,1306'],
  [0xd9c96b, '1230,1270 1262,1256 1300,1328 1294,1342 1258,1338'],
  [0xd9c96b, '1546,1260 1580,1258 1592,1290 1586,1326 1560,1352 1524,1340 1546,1316'],
  [0xdcb878, '1379,1080 1394,1060 1424,1057 1444,1076 1445,1102 1430,1122 1396,1122 1381,1106'],
  [0xb0653c, '1379,1086 1392,1062 1416,1056 1432,1062 1412,1086 1398,1090 1404,1122 1390,1118'],
]
const holes: Shape[] = [
  [0x3a3a30, '876,1276 888,1290 874,1304 862,1290'],
  [0x3a3a30, '1078,1276 1090,1290 1078,1304 1064,1290'],
  [0x3a3a30, '1282,1290 1296,1302 1276,1308 1268,1298'],
]
function figure(f: Form, shapes: Shape[], place: (p: number[]) => number[], z: number) {
  shapes.forEach(([colour, s], i) => {
    const line = read(s).map(place)
    cut(f, colour, line, z, 0.014 + i * 0.0012)
    // White parts carry a thin painted outline, or they would vanish on white.
    if ((colour & 255) < 0xd0) return
    f.use('plaster', 0x7d8494)
    const front = z + 0.0148 + i * 0.0012
    line.forEach((p, k) => {
      const q = line[(k + 1) % line.length]
      f.bar([p[0], p[1], front], [q[0], q[1], front], 0.007, 0.001)
    })
  })
}
// Checks and stripes lie on their own thin boards.
function checks(
  f: Form,
  { pale, dark, points, lean }: Check,
  place: (p: number[]) => number[],
  z: number,
) {
  const outline = read(points)
  cut(f, dark, outline.map(place), z, 0.022)
  const inside = (x: number, y: number) => {
    let odd = false
    outline.forEach(([a, b], i) => {
      const [c, d] = outline[(i + 1) % outline.length]
      if (b > y !== d > y && x < a + ((c - a) * (y - b)) / (d - b)) odd = !odd
    })
    return odd
  }
  const xs = outline.map((p) => p[0]),
    ys = outline.map((p) => p[1])
  const m = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]
  f.use('plaster', pale)
  for (let i = -9; i <= 9; i++)
    for (let j = -9; j <= 9; j++) {
      const co = Math.cos(lean),
        si = Math.sin(lean),
        p = (a: number, b: number) => [m[0] + a * co - b * si, m[1] + a * si + b * co],
        s = 13.5,
        h = 4.3
      const q = [
        p(i * s - h, j * s - h),
        p(i * s + h, j * s - h),
        p(i * s + h, j * s + h),
        p(i * s - h, j * s + h),
      ]
      if (q.every(([x, y]) => inside(x, y))) f.slab(q.map(place), z + 0.0205, 0.0035)
    }
}
function gardenFences(f: Form) {
  for (const [i, { from, to }] of fences.entries()) {
    const l = Math.hypot(to[0] - from[0], to[1] - from[1])
    const turn = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI
    f.at((from[0] + to[0]) / 2, 0, (from[1] + to[1]) / 2, turn, () =>
      pickets(f, -l / 2, l / 2, i ? 1.3 : 1.05, 0.215, 0.077),
    )
  }
  // 1,000 px of A47245S span 2.7 m at the fence, and the grass is at y 1310.
  const s = 0.0027
  f.at(1.45, 0, 1.86, -1, () => {
    const place = ([x, y]: number[]) => [(x - 940) * s, (1318 - y) * s]
    figure(f, walker, place, 0.02)
    figure(f, girl, place, 0.02)
    figure(f, boy, place, 0.02)
    checks(
      f,
      chequer(
        0xeae2d2,
        0xb96a3e,
        '978,1064 1008,1096 1060,1136 1046,1158 1022,1146 986,1184 944,1142 972,1112 956,1080',
        0.72,
      ),
      place,
      0.02,
    )
    checks(
      f,
      chequer(
        0xe8e6de,
        0x8398bb,
        '1346,1140 1384,1130 1392,1122 1440,1122 1448,1140 1484,1156 1476,1178 1450,1168 1450,1212 1384,1212 1384,1164 1348,1162',
        0,
      ),
      place,
      0.02,
    )
    figure(f, holes, place, 0.024)
    f.use('plaster', 0x7d95b8)
    for (const [a, b] of [
      [
        [494, 1094],
        [476, 1134],
      ],
      [
        [508, 1096],
        [488, 1148],
      ],
      [
        [522, 1098],
        [500, 1158],
      ],
      [
        [538, 1096],
        [564, 1164],
      ],
      [
        [552, 1094],
        [576, 1160],
      ],
      [
        [566, 1094],
        [588, 1154],
      ],
    ]) {
      const [p, q] = [place(a), place(b)]
      f.bar([p[0], p[1], 0.036], [q[0], q[1], 0.036], 0.012, 0.012)
    }
    // Seams of the coat and gilt lines on the hat.
    for (const [a, b, c, w] of [
      [[545, 925], [618, 996], 0x2f3b2a, 0.006],
      [[526, 948], [626, 1048], 0x2f3b2a, 0.006],
      [[470, 975], [462, 1028], 0x2f3b2a, 0.006],
      [[535, 797], [534, 836], 0xc7a63a, 0.007],
      [[516, 836], [558, 834], 0xc7a63a, 0.007],
    ] as const) {
      f.use('plaster', c)
      const [p, q] = [place([...a]), place([...b])]
      f.bar([p[0], p[1], 0.05], [q[0], q[1], 0.05], 0.006, w)
    }
  })
  // The man with the slate and his geese. The plate shows the
  // fence at 43 degrees, so its pixels are wider than they are high.
  f.at(20.55, 0, -0.36, 5.5, () => {
    const k = 0.0032
    const at =
      (x0: number, y0: number, sx: number, sy: number) =>
      ([x, y]: number[]) => [(x - x0) * sx, (y0 - y) * sy]
    const man = at(820, 1318, 0.0043, 0.0033)
    figure(
      f,
      [
        [0xb9a43a, '787,1282 862,1282 862,1318 787,1326'],
        [0x3f4a72, '804,1210 822,1210 822,1290 804,1290'],
        [0xe4ded0, '776,975 776,830 790,812 830,812 846,880 906,903 818,970'],
        [
          0xb0603a,
          '776,976 860,972 868,920 888,922 888,1030 912,1080 896,1098 876,1072 886,1222 778,1204',
        ],
        [ink, '802,970 860,970 862,1010 854,1054 882,1100 884,1196 802,1188'],
        [0xe4ded0, '798,782 836,776 846,792 836,816 826,820 826,836 802,834'],
        [0x3b3228, '796,788 818,780 814,798 800,802'],
        [0xd3b95c, '757,802 784,768 786,700 804,686 828,704 832,752 868,768'],
      ],
      man,
      0.02,
    )
    f.use('plaster', 0x7f92b8)
    for (const [x, y] of [
      [790, 846],
      [816, 862],
      [788, 896],
      [842, 868],
      [792, 936],
      [812, 924],
      [838, 836],
    ]) {
      const p = Array.from({ length: 10 }, (_, i) =>
        man([x + 9 * Math.cos((i * Math.PI) / 5), y + 12 * Math.sin((i * Math.PI) / 5)]),
      )
      f.slab(p, 0.034, 0.004)
    }
    f.use('plaster', 0x7f92b8)
    for (const y of [1222, 1242, 1262])
      f.slab(
        [
          [792, y],
          [820, y],
          [820, y + 11],
          [792, y + 11],
        ].map(man),
        0.036,
        0.003,
      )
    f.use('plaster', 0x2f2d2c)
    for (const [a, b] of [
      [
        [798, 855],
        [820, 922],
      ],
      [
        [820, 922],
        [848, 902],
      ],
      [
        [778, 880],
        [818, 970],
      ],
      [
        [818, 970],
        [906, 903],
      ],
    ]) {
      const [p, q] = [man(a), man(b)]
      f.bar([p[0], p[1], 0.04], [q[0], q[1], 0.04], 0.006, 0.006)
    }
    // Goose traced once, the second on the plate being the clearest.
    const body = smooth(
      read(
        '1300,1274 1330,1290 1380,1296 1440,1284 1480,1240 1504,1180 1520,1140 1530,1124 1552,1122 1562,1140 1550,1172 1532,1210 1520,1270 1500,1340 1470,1390 1420,1412 1370,1400 1330,1350',
      ),
      2,
    )
    for (const x of [1.05, 2.15, 3.2]) {
      const goose = at(1420 - x / k, 1450, k, 0.0025)
      cut(f, 0xe2ddce, body.map(goose), 0.05, 0.02)
      cut(f, 0xb9963c, read('1549,1130 1588,1164 1540,1174').map(goose), 0.052, 0.022)
      cut(
        f,
        0xb9963c,
        read('1392,1372 1412,1376 1410,1430 1454,1440 1450,1452 1390,1446').map(goose),
        0.052,
        0.022,
      )
      const p = goose([1530, 1143])
      for (const [r, colour, front] of [
        [0.021, 0x5a6a84, 0.07],
        [0.015, 0xc3ccd4, 0.0712],
        [0.007, 0x3f4b60, 0.0724],
      ]) {
        f.use('plaster', colour)
        f.slab(
          Array.from({ length: 12 }, (_, i) => [
            p[0] + r * Math.cos((i * Math.PI) / 6),
            p[1] + 1.15 * r * Math.sin((i * Math.PI) / 6),
          ]),
          front,
          0.003,
        )
      }
    }
  })
}
const lawns = {
  west: rounded(-1.35, 4.6, -2.2, 5.2, 1, 5),
  east: rounded(19.2, 25.6, -2.5, 3.3, 1, 5),
}
const bank = (x: number, z: number) => {
  const d = Math.max(mill.far - z, z - mill.near)
  return Math.max(0.02, Math.min(mill.y - 0.03, mill.y * (1 - (d - 0.05) / 1.0)))
}
const banks = [
  [-14.4, -4.6, mill.far - 1, mill.far - 0.02],
  [-14.4, -4.6, mill.near + 0.02, mill.near + 1],
] as const
// The turf runs on round the corners to the steps of the house (A47247).
const corners = [
  [mill.far - 0.02, mill.z - 1.6],
  [mill.z + 1.6, mill.near + 0.02],
] as const
export function lawnBlades() {
  for (const line of Object.values(lawns)) turfed(line, () => 0.05)
  // Level strips up the slope. Leaning blades would catch the full sun and turn white.
  for (const [l, r, a, b] of banks)
    for (let z = a; z < b - 0.17; z += 0.165) {
      const y = bank(l, z + 0.17) + 0.02
      turfed(
        [
          [l, z],
          [r, z],
          [r, z + 0.34],
          [l, z + 0.34],
        ],
        () => y,
        { tile: 0.339 },
      )
    }
  for (const [a, b] of corners)
    for (let x = -4.94; x < -3.7; x += 0.165) {
      const y = Math.max(0.02, Math.min(mill.y - 0.03, mill.y * (1 - (x + 4.72)))) + 0.01
      turfed(
        [
          [x, a],
          [x + 0.34, a],
          [x + 0.34, b],
          [x, b],
        ],
        () => y,
        { tile: 0.339 },
      )
    }
  for (const [l, r, a, b] of banks)
    for (const [x, e] of [
      [l, -1],
      [r, 1],
    ])
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 5 - i; j++) {
          const [out, off] = [i * 0.17, j * 0.17]
          const u = e > 0 ? x + out : x - out - 0.34,
            v = b < 0 ? b - off - 0.34 : a + off
          const y = Math.max(0.02, (mill.y - 0.04) * (0.8 - out - off) + 0.02)
          turfed(
            [
              [u, v],
              [u + 0.34, v],
              [u + 0.34, v + 0.34],
              [u, v + 0.34],
            ],
            () => y,
            { tile: 0.339 },
          )
        }
}

export function court(f: Form) {
  pavilion(f)
  for (const [x, z] of lamps) lamp(f, x, z)
  // Basket of iron slats that open like a sheaf.
  f.use('metal', 0x3a3a34)
  const slat = [
    [0.17, 0.04],
    [0.15, 0.4],
    [0.17, 0.62],
    [0.27, 0.8],
  ]
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10
    const p = slat.map(([r, y]): XYZ => [basket[0] + r * Math.cos(a), y, basket[1] + r * Math.sin(a)])
    for (let j = 1; j < p.length; j++) f.bar(p[j - 1], p[j], 0.022, 0.006)
  }
  for (const [r, y] of slat.slice(0, 3))
    f.lathe(
      basket[0],
      basket[1],
      [
        [y - 0.012, r + 0.004],
        [y + 0.012, r + 0.004],
      ],
      20,
    )
  f.use('stone', 0x59643a)
  for (const line of Object.values(lawns)) deck(f, line, -0.05, 0.05)
  for (const [l, r, a, b] of banks) {
    const north = b < 0
    f.use('stone', 0x59643a)
    const p = (x: number, y: number, z: number): XYZ => [x, y, z]
    const [zl, zh] = north ? [a, b] : [b, a]
    if (north) f.quad(p(r, 0, zl), p(l, 0, zl), p(l, mill.y - 0.04, zh), p(r, mill.y - 0.04, zh))
    else f.quad(p(l, 0, zl), p(r, 0, zl), p(r, mill.y - 0.04, zh), p(l, mill.y - 0.04, zh))
    // Both ends fall away like the front.
    for (const [x, e] of [
      [l, -1],
      [r, 1],
    ]) {
      const [a, b, c] = [p(x, 0, zl), p(x + e, 0, zh), p(x, mill.y - 0.04, zh)]
      if (e > 0 === north) f.tri(b, a, c)
      else f.tri(a, b, c)
    }
    hoops(
      f,
      [
        [l - 1, zh],
        [l, zl],
        [r, zl],
        [r + 1, zh],
      ],
      0.36,
      0.14,
    )
  }
  for (const [a, b] of corners) {
    const h = mill.y - 0.04
    f.use('stone', 0x59643a)
    f.quad([-4.96, h, a], [-4.96, h, b], [-4.6, h, b], [-4.6, h, a])
    f.quad([-4.6, h, a], [-4.6, h, b], [-3.6, 0, b], [-3.6, 0, a])
    // Towards the steps it ends in a low cheek.
    const [z, s] = a < 0 ? [b, 1] : [a, -1]
    const cheek: XYZ[] = [
      [-4.6, 0, z],
      [-3.6, 0, z],
      [-4.6, h, z],
    ]
    if (s > 0) f.tri(cheek[0], cheek[1], cheek[2])
    else f.tri(cheek[1], cheek[0], cheek[2])
    hoops(
      f,
      [
        [-3.6, a < 0 ? a : b],
        [-3.6, z],
      ],
      0.36,
      0.14,
    )
  }
  for (const line of Object.values(lawns)) hoops(f, [...line, line[0]], 0.32, 0.13)
  gardenFences(f)
}

export function entrances(f: Form) {
  const { north, east } = arches
  f.at(north.x, 0, north.z, north.turn, () => {
    arch(f)
    shutters(f)
  })
  f.at(east.x, 0, east.z, east.turn, () => {
    arch(f)
    // Way in on the left and way out on the right, with a fence between them.
    for (const [x, word] of [
      [-1.47, 'ENTRÉE'],
      [1.32, 'SORTIE'],
    ] as const) {
      leaf(f, x, -0.42, 0.9, 2.1)
      f.use('plaster', 0xc9693f)
      const plate = (e: number) => [
        [e * 0.31, 1.51],
        [e * 0.375, 1.61],
        [e * 0.375, 1.71],
        [e * 0.31, 1.81],
      ]
      f.slab(
        [...plate(1), ...plate(-1).reverse()].map(([a, b]) => [x + a, b]),
        -0.4,
        0.02,
      )
      f.use('plaster', 0xf0e9da)
      raised(f, shift(gateName(word), x, 1.579), -0.38, -0.376)
    }
    f.at(0.5, 0, -1.25, 65, () => pickets(f, -0.8, 0.8, 1.15, 0.155, 0.08))
  })
  // Name on the wall beside the way in (A45675S).
  f.at(30.62, 0, 0, -90, () => {
    const { fill, edge } = villageName()
    f.use('plaster', 0xc2703f)
    raised(f, shift(fill, 0, 2.32), 0, 0.004)
    f.use('plaster', 0x4a2a20)
    raised(f, shift(edge, 0, 2.32), 0, 0.008)
  })
  // Iron railing on a stone kerb along the pavement.
  const line = [
    [31.2, -4.25],
    [31.3, -6.4],
    [31.2, -8.2],
    [30.7, -10],
    [29.6, -11.8],
  ]
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1],
      [c, d] = line[i],
      l = Math.hypot(c - a, d - b)
    f.at((a + c) / 2, 0, (b + d) / 2, (Math.atan2(d - b, c - a) * 180) / Math.PI, () => {
      f.use('stone', 0xb8b0a0)
      f.box(0, 0, 0, l + 0.05, 0.16, 0.34, 0.012)
      f.use('metal', 0x2c2c2c)
      for (const y of [0.24, 0.92, 1.08]) f.box(0, y, 0, l, 0.026, 0.03)
      const n = Math.round(l / 0.13)
      for (let k = 0; k <= n; k++) {
        const x = -l / 2 + (l * k) / n,
          tall = k % 3 === 0
        f.box(x, 0.16, 0, 0.018, tall ? 1.02 : 0.93, 0.018)
        if (tall)
          f.lathe(
            x,
            0,
            [
              [1.17, 0.012],
              [1.2, 0.022],
              [1.22, 0.012],
              [1.32, 0],
            ],
            6,
          )
        else if (k % 3 === 1)
          f.tube(
            Array.from({ length: 11 }, (_, m) => {
              const t = (m / 10) * 1.6 * Math.PI,
                r = 0.055 - 0.003 * m
              return [x + 0.065 + r * Math.cos(t), 0.99 + r * Math.sin(t), 0] as const
            }),
            0.006,
            4,
          )
      }
    })
  }
}
export { windmill }

// Pictures cut from one sheet, 1,024 px square: painted medallions, the shop
// displays, the scrolls on the end gables and the flower of the passages.
const sheet = (x: number, y: number, w: number, h: number) =>
  [x / 1024, 1 - (y + h) / 1024, (x + w) / 1024, 1 - y / 1024] as const
const medal = [0, 1, 2, 3, 4].map((i) => sheet(i * 204 + 1, 1, 198, 282))
const view = [0, 1, 2, 3, 5].map((i) =>
  sheet((i % 2) * 404 + 2, 292 + Math.floor(i / 2) * 244, 396, 236),
)
const scroll = sheet(814, 292, 196, 196),
  flower = sheet(814, 496, 196, 196)
// Medallions seen on the plates by shop. The other shops repeat them.
const seen: Record<number, number> = { 5: 0, 4: 1, 3: 2, 1: 3, 7: 4 }
const shown: Record<number, number> = { 5: 0, 4: 2, 3: 3, 6: 1 }
export function pictures() {
  const at: number[] = [],
    uv: number[] = [],
    index: number[] = []
  // Middle of a picture on a front whose frame is x, z and turn.
  const hang = (
    s: { x: number; z: number; turn: number },
    x: number,
    y: number,
    z: number,
    outline: number[][],
    [u0, v0, u1, v1]: readonly number[],
  ) => {
    const b = (s.turn * Math.PI) / 180,
      co = Math.cos(b),
      si = Math.sin(b)
    const w = Math.max(...outline.map((p) => p[0])),
      h = Math.max(...outline.map((p) => p[1]))
    const from = at.length / 3
    for (const [p, q] of outline) {
      const X = x + p
      at.push(s.x + X * co - z * si, y + q, s.z + X * si + z * co)
      uv.push(u0 + ((u1 - u0) * (p / w + 1)) / 2, v0 + ((v1 - v0) * (q / h + 1)) / 2)
    }
    for (let i = 1; i < outline.length - 1; i++) index.push(from, from + i, from + i + 1)
  }
  const oval = Array.from({ length: 36 }, (_, i) => [
    0.34 * Math.cos((i * Math.PI) / 18),
    0.53 * Math.sin((i * Math.PI) / 18),
  ])
  const box = (w: number, h: number) => [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ]
  stalls.forEach((s, i) => {
    const wide = s === great
    hang(s, 0, 3.48, -0.112, oval, medal[seen[i] ?? (i * 3 + (i >> 2)) % 5])
    const v = view[shown[i] ?? (i * 2 + (i >> 1)) % 5]
    if (wide) for (const e of both) hang(s, e * 1.05, 1.52, -0.6, box(2.05, 1.66), view[e > 0 ? 2 : 1])
    else hang(s, 0, 1.52, -0.6, box(s.w - 0.25, 1.66), v)
  })
  for (const g of gaps) hang(g, 0, 1.24, -0.026, box(0.31, 0.31), flower)
  for (const s of ends) {
    // Back wall of the end shops, on the street.
    const b = (s.turn * Math.PI) / 180
    const o = {
      x: s.x + Math.sin(b) * (s.d + 0.1),
      z: s.z - Math.cos(b) * (s.d + 0.1),
      turn: s.turn + 180,
    }
    hang(o, 0, 3.2, 0.046, box(0.72, 0.72), scroll)
  }
  for (const [z, turn] of [
    [-8.3, 0],
    [10.35, 180],
  ])
    for (const e of [-1, 0, 1])
      hang({ x: -10, z, turn }, e * 1.68, 1.68, -0.09, box(1.5, 1.36), view[(e + 2 + turn / 90) % 5])
  paper('jouet-1', at, uv, index, { tone: 0x8f8a80 })
}
export { archPapers }
