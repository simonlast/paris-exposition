import { Form, letters } from '../cours/form.ts'
import { both, grille, hall, turnstile } from './parts.ts'

// The Porte Université-Constantine by Lucien Woog. Two white pylons, a
// forecourt with a ticket kiosk, and the lobby of the side hall behind it.
// Every size on the street side comes from A47114, whose camera was solved on
// the plan. Local x runs north along the front, y up, z east to the street.
export const woog = {
  axis: 4.98,
  top: 23,
  head: 20,
  pitch: 1.37,
  step: 0.12,
}
const white = 0xe9e3d8,
  cool = 0xe0dcd4,
  dark = 0x3d3226,
  bronze = 0xc09a58

// Height, half width and half depth of each tier, narrowing upwards.
const tiers = [
  [2.08, 6.82, 0.75, 0.86],
  [6.82, 13.2, 0.61, 0.76],
  [13.2, 15.76, 0.55, 0.68],
  [15.76, 17.4, 0.4, 0.58],
  [17.4, 19.6, 0.27, 0.5],
] as const
// One face of a pylon seen flat: a projecting spine with stepped blocks, a
// column of overlapped leaves on either side, and a bossed strip beyond.
// `across` is the axis of the half width, `out` that of the face itself.
function face(f: Form, across: 2 | 3, out: 2 | 3) {
  const spine = 0.135,
    leaf = 0.135,
    lift = out === 3 ? 0.1 : 0
  for (const t of tiers) {
    const [y0, y1] = t,
      z = t[out],
      w = t[across]
    f.use('plaster', white)
    f.box(0, y0 - 0.1, z - 0.18 + lift, 2 * spine, y1 - y0 + 0.1, 0.36, 0.012)
    for (
      let y = 3.2 + Math.ceil((y0 - 3.2) / woog.pitch) * woog.pitch;
      y < Math.min(y1, 19);
      y += woog.pitch
    ) {
      f.box(0, y, z - 0.13 + lift, 2 * spine + 0.07, 0.24, 0.38, 0.015)
      f.box(0.02, y - 0.1, z - 0.13 + lift, 2 * spine - 0.08, 0.11, 0.35)
      f.box(-0.09, y - 0.2, z - 0.14 + lift, 0.09, 0.11, 0.35)
    }
    // Leaves lap downwards towards the spine over a dark groove, with a plain
    // stretch below each block.
    f.use('plaster', 0xa79e92)
    for (const s of both) {
      const x = s * (spine + leaf / 2)
      f.quad(
        [x - leaf / 2, y0, z - 0.055],
        [x + leaf / 2, y0, z - 0.055],
        [x + leaf / 2, y1, z - 0.055],
        [x - leaf / 2, y1, z - 0.055],
      )
    }
    f.use('plaster', white)
    for (const s of both)
      for (let i = Math.ceil((y0 - 2.12) / 0.146); 2.12 + i * 0.146 < y1 - 0.16; i++) {
        const y = 2.12 + i * 0.146
        const a = s * spine,
          b = s * (spine + leaf)
        if ((y - 2.7 + 10 * woog.pitch) % woog.pitch > woog.pitch - 0.26) {
          f.box((a + b) / 2, y, z - 0.05, leaf, 0.146, 0.09)
          continue
        }
        const hi = y + 0.095,
          back = z - 0.055
        const q = [
          [a, y, z + 0.045],
          [b, hi, z + 0.02],
          [b, hi + 0.12, back],
          [a, y + 0.12, back],
        ] as const
        const u = [a, y - 0.015, back] as const,
          v = [b, hi - 0.015, back] as const,
          e = [b, hi + 0.12, back] as const
        if (s > 0) {
          f.quad(q[0], q[1], q[2], q[3])
          f.quad(u, v, q[1], q[0])
          f.tri(v, e, q[1])
        } else {
          f.quad(q[1], q[0], q[3], q[2])
          f.quad(v, u, q[0], q[1])
          f.tri(e, v, q[1])
        }
      }
    // Bosses down the inner edge of the outer strip.
    if (w < 0.55 || out === 2) continue
    for (let y = Math.ceil((y0 - 2.4) / 0.685) * 0.685 + 2.4; y < y1 - 0.1; y += 0.685)
      for (const s of both) f.box(s * (w - 0.2), y, z - 0.01, 0.07, 0.07, 0.08, 0.01)
  }
}

function pylon(f: Form, s: number) {
  f.at(s * woog.axis, 0, 0, 0, () => {
    // Lettered plinth, flush with the front, and a rounded foot.
    f.use('plaster', white)
    f.box(0, 0, -1.2, 1.67, 1.6, 2.4, 0.02)
    f.box(0, 1.56, -1.18, 1.52, 0.52, 2.46, 0.015)
    f.use('stone', 0xb9b2a6)
    f.box(0, 0, -1.2, 1.72, 0.13, 2.46, 0.02)
    f.at(0, 0, -1.25, 0, () => {
      for (const [y0, y1, w, d] of tiers) {
        f.use('plaster', white, f.vary(0.015))
        // Core behind the leaves, inner strips, and outer strips a step back.
        const g = 0.27
        f.box(0, y0, 0, 2 * w - 0.12, y1 - y0 - 0.06, 2 * (d - 0.12), 0.015)
        for (const i of both)
          for (const j of both) {
            f.box(
              i * (g + (w - 0.2 - g) / 2),
              y0,
              j * (d / 2 + 0.1),
              Math.max(0.02, w - 0.2 - g),
              y1 - y0,
              d - 0.2,
              0.01,
            )
            f.box(
              i * (w - 0.1),
              y0,
              j * (g + (d - 0.2 - g) / 2),
              0.2,
              y1 - y0,
              Math.max(0.02, d - 0.2 - g),
              0.01,
            )
          }
      }
      for (const a of [0, 180]) f.at(0, 0, 0, a, () => face(f, 2, 3))
      for (const a of [90, 270]) f.at(0, 0, 0, a, () => face(f, 3, 2))
      // Collar of blocks below the plain heads.
      f.use('plaster', white)
      for (const a of [0, 90, 180, 270])
        f.at(0, 0, 0, a, () => {
          const o = a % 180 ? 0.33 : 0.52
          f.box(0, 19.42, o, 0.46, 0.34, 0.24, 0.015)
          f.box(0.19, 19.24, o - 0.04, 0.12, 0.26, 0.18, 0.01)
          f.box(-0.19, 19.24, o - 0.04, 0.12, 0.26, 0.18, 0.01)
          f.box(0, 19.74, o - 0.08, 0.32, 0.26, 0.18, 0.01)
        })
      f.box(0, 19.4, 0, 0.6, 0.64, 1.04, 0.012)
      // Two tapering prows of plain slabs, one to the street and one behind.
      const joints = [20, 20.95, 21.95, woog.top]
      const ring = (w: number, y: number, tip: number) =>
        [
          [0, y + tip, 0.6],
          [w, y, 0.42],
          [w, y, 0.08],
          [-w, y, 0.08],
          [-w, y, 0.42],
        ] as [number, number, number][]
      for (const r of [0, 180])
        f.at(0, 0, 0, r, () => {
          for (let i = 1; i < joints.length; i++) {
            const half = (y: number) => 0.31 - 0.033 * (y - 20)
            const lower = ring(half(joints[i - 1]), joints[i - 1], 0),
              upper = ring(half(joints[i]), joints[i], i === 3 ? 0.12 : 0)
            f.use('plaster', white, f.vary(0.02))
            for (let k = 0; k < 5; k++) {
              const n = (k + 1) % 5
              f.quad(lower[k], lower[n], upper[n], upper[k])
            }
            if (i < 3) {
              // An open joint between the slabs.
              f.use('plaster', 0x9a9185)
              const w = half(joints[i]) + 0.003
              f.bar([0, joints[i], 0.602], [w, joints[i], 0.42], 0.012, 0.022)
              f.bar([0, joints[i], 0.602], [-w, joints[i], 0.42], 0.012, 0.022)
              continue
            }
            f.tri(upper[0], upper[1], upper[4])
            f.quad(upper[1], upper[2], upper[3], upper[4])
          }
        })
      f.use('plaster', white)
      f.box(0, 20, 0, 0.42, 2.1, 0.3)
    })
    // Painted notice: advance tickets to the right.
    f.use('plaster', 0x6d5947)
    letters(f, 'ENTREE', -0.36, 1.81, 0.06, 0.5, 0.115, 0.018, 0.01)
    letters(f, 'DES', -0.01, 1.81, 0.06, 0.12, 0.055, 0.01, 0.01)
    letters(f, 'COUPONS', 0.38, 1.81, 0.06, 0.58, 0.115, 0.018, 0.01)
    f.bar([-0.1, 1.67, 0.055], [0.42, 1.67, 0.055], 0.016, 0.01)
    f.bar([0.42, 1.67, 0.055], [0.34, 1.7, 0.055], 0.016, 0.01)
    f.bar([0.42, 1.67, 0.055], [0.34, 1.64, 0.055], 0.016, 0.01)
    f.use('plaster', 0x9c4a3c)
    f.box(-0.24, 1.64, 0.052, 0.22, 0.06, 0.008)
  })
}

// Ticket booth behind a pylon. Its window faces the forecourt.
function booth(f: Form, s: number) {
  const inner = 3.78,
    outer = 6.18,
    far = -6.5,
    top = 3.76
  f.at(0, 0, 0, 0, () => {
    f.use('plaster', cool)
    const mid = (s * (inner + outer)) / 2
    f.box(mid + s * 0.2, 0, far / 2 - 1.1, outer - inner - 0.4, top, -far - 2.2, 0.02)
    f.box(mid, 0, -1.9, outer - inner, top, 1.5, 0.02)
    f.box(mid, 0, -5.8, outer - inner, top, 1.4, 0.02)
    f.box(mid, 0, -3.9, outer - inner, 1.37, 2.6)
    f.box(mid, 2.87, -3.9, outer - inner, top - 2.87, 2.6)
    // Slab over the window, turned round the street end.
    f.use('plaster', white)
    f.box(s * 3.4, 2.86, -3.2, 0.86, 0.32, 4.5, 0.02)
    f.box(s * 5.05, 2.86, -1.5, 2.6, 0.32, 1.1, 0.02)
    f.box(s * 6.28, 2.86, -3.2, 0.24, 0.32, 4.5, 0.02)
    // Sill, dark glass and a framed tariff.
    f.box(s * 3.74, 1.31, -3.9, 0.3, 0.07, 2.5, 0.01)
    f.use('glass', 0x1b1e1d)
    f.box(s * 4.16, 1.37, -3.9, 0.03, 1.5, 2.5)
    f.use('wood', 0x3b3128)
    for (const z of [-5.05, -4.2, -3.4, -2.7]) f.box(s * 4.12, 1.37, z, 0.05, 1.5, 0.05)
    f.box(s * 4.12, 2.2, -3.9, 0.05, 0.05, 2.5)
    f.use('plaster', 0xd6cdb8)
    f.at(s * 3.76, 1.2, -5.4, s > 0 ? -90 : 90, () => {
      f.box(0, 0, 0.0, 0.6, 0.62, 0.02)
      f.use('wood', 0x3a2f27)
      for (const e of both) {
        f.box(e * 0.31, 0, 0.012, 0.035, 0.65, 0.035)
        f.box(0, 0.31 + e * 0.31, 0.012, 0.65, 0.035, 0.035)
      }
      f.use('plaster', 0x5b5046)
      for (let i = 0; i < 6; i++)
        f.box(-0.04 * (i % 3), 0.5 - i * 0.075, 0.012, 0.44 - 0.06 * (i % 3), 0.018, 0.006)
    })
  })
}

// Gilt scrolls in relief over a dark ground, as on the bronze screen.
function scrolls(f: Form, l: number, r: number, y0: number, y1: number, z: number, cell: number) {
  const nx = Math.max(1, Math.round((r - l) / cell)),
    ny = Math.max(1, Math.round((y1 - y0) / cell))
  const w = (r - l) / nx,
    h = (y1 - y0) / ny
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const x = l + (i + 0.5) * w,
        y = y0 + (j + 0.5) * h,
        s = (i + j) % 2 ? 1 : -1
      f.use('metal', 0xe0b565, f.vary(0.18))
      const R = 0.34 * Math.min(w, h)
      let last: readonly [number, number] | undefined
      for (let k = 0; k <= 7; k++) {
        const t = 0.5 + k * 0.62,
          q = R * (1.15 - 0.1 * k)
        const p = [x + s * q * Math.cos(t), y + q * Math.sin(t)] as const
        if (last)
          f.bar([last[0], last[1], z], [p[0], p[1], z], 0.17 * R + 0.012 * (k % 3 ? 0.4 : 1), 0.012)
        last = p
      }
      // A leaf fills the space between one scroll and the next.
      f.tri(
        [x - s * w * 0.46, y - h * 0.44, z + 0.005],
        [x - s * w * 0.46 + w * 0.2, y - h * 0.3, z + 0.005],
        [x - s * w * 0.46 + w * 0.02, y - h * 0.1, z + 0.005],
      )
    }
}

function lobby(f: Form) {
  const front = -11.7,
    back = -13.6
  f.use('plaster', white)
  // Piers either side of the opening, the right one with a splayed reveal.
  f.box(-4.8, 0, (front - 13.9) / 2, 2.8, 4.1, 2.2, 0.015)
  f.slab(
    [
      [3.52, 0],
      [5.95, 0],
      [5.95, 4.1],
      [3.52, 4.1],
    ],
    front - 2.2,
    2.2,
  )
  f.box(0.05, 3.55, (front - 13.9) / 2, 6.95, 0.6, 2.2)
  // Bronze screen: four posts, a frieze and three openings.
  const posts = [-3.16, -1.02, 1.18, 3.34]
  f.use('metal', dark)
  f.box(0.08, 2.62, back, 6.9, 0.94, 0.12)
  for (const x of posts) f.box(x, 0.02, back + 0.05, 0.44, 3.53, 0.24, 0.015)
  f.use('metal', bronze)
  for (const y of [2.62, 3.4, 3.5]) f.box(0.08, y, back + 0.09, 6.9, 0.045, 0.08)
  for (const x of posts)
    for (const e of [-0.2, -0.15, 0.15, 0.2]) f.box(x + e, 0.1, back + 0.18, 0.018, 3.3, 0.03)
  for (const x of posts) scrolls(f, x - 0.12, x + 0.12, 0.3, 3.35, back + 0.185, 0.12)
  for (let i = 0; i < 3; i++)
    scrolls(f, posts[i] + 0.25, posts[i + 1] - 0.25, 2.7, 3.38, back + 0.075, 0.17)
  f.use('stone', 0xc7bfb0)
  f.box(0.08, 0, back + 0.1, 6.9, 0.14, 0.7, 0.02)

  // The bracketed gallery over the door.
  f.use('plaster', white)
  f.box(-0.1, 4.05, -12.6, 12.0, 2.42, 2.5, 0.02)
  f.box(-0.1, 6.3, -12.5, 11.7, 0.26, 2.6, 0.03)
  f.box(-0.1, 5.72, -11.36, 12.2, 0.42, 0.5, 0.02)
  const n = 14,
    l = -6.05,
    r = 5.88
  for (let i = 0; i <= n; i++) {
    const x = l + ((r - l) * i) / n
    f.use('plaster', white)
    f.box(x, 4.42, -11.13, 0.31, 1.3, 0.52, 0.012)
    f.box(x, 5.42, -11.08, 0.42, 0.34, 0.64, 0.015)
    f.box(x, 5.76, -11.1, 0.36, 0.3, 0.56, 0.015)
    // Stepped corbel below, coming to a point.
    f.box(x, 4.28, -11.1, 0.4, 0.16, 0.6, 0.012)
    f.box(x, 4.14, -11.16, 0.28, 0.15, 0.46, 0.01)
    f.box(x, 4.02, -11.24, 0.16, 0.13, 0.28, 0.01)
    // Tufts on the head, one on either edge.
    for (const e of both) {
      f.box(x + e * 0.13, 6.06, -10.9, 0.05, 0.13, 0.05)
      f.box(x + e * 0.17, 6.15, -10.9, 0.04, 0.08, 0.05)
    }
    // Leaves lapped down both flanks.
    for (const e of both)
      for (let k = 0; k < 9; k++) {
        const y = 4.5 + k * 0.103,
          X = x + e * 0.157
        const a = [X, y, -11.3] as const,
          b = [X + e * 0.055, y + 0.05, -11.02] as const,
          c = [X, y + 0.125, -11.0] as const,
          d = [X, y + 0.09, -11.32] as const
        if (e > 0) f.quad(b, a, d, c)
        else f.quad(a, b, c, d)
        const u = [X, y, -11.0] as const
        if (e > 0) f.tri(a, b, u)
        else f.tri(b, a, u)
      }
    if (i === n) continue
    const m = x + (r - l) / n / 2,
      w = (r - l) / n - 0.33
    // Between the brackets: a shaded panel, slim reeds and a scalloped head.
    f.use('plaster', 0xb8b0a4)
    f.box(m, 4.4, -11.34, w, 1.32, 0.02)
    f.use('plaster', white)
    for (const u of [-0.075, 0.075]) f.box(m + u, 4.4, -11.29, 0.045, 1.05, 0.08)
    f.box(m, 4.4, -11.31, 0.03, 1.05, 0.05)
    for (let k = 0; k < 4; k++)
      for (let j = 0; j < 2; j++)
        f.lathe(
          m + (k - 1.5) * (w / 4) + (j ? w / 8 : 0) * (k < 3 ? 1 : 0),
          -11.24 + j * 0.02,
          [
            [5.36 + j * 0.13, 0],
            [5.4 + j * 0.13, 0.05],
            [5.5 + j * 0.13, 0.062],
            [5.5 + j * 0.13, 0],
          ],
          8,
        )
    f.box(m, 5.6, -11.24, w, 0.14, 0.16)
  }
}

function kiosk(f: Form) {
  f.at(0.33, woog.step, -4.65, 0, () => {
    const w = 2.1,
      d = 1.7
    f.use('metal', 0x2f302e)
    f.box(0, 0, 0, w, 0.47, d, 0.015)
    f.use('wood', 0x6e6b60)
    f.box(0, 0.47, 0, w - 0.06, 1.6, d - 0.06)
    f.use('metal', bronze, 0.9)
    for (const a of [0, 90, 180, 270])
      f.at(0, 0, 0, a, () => {
        const W = a % 180 ? d : w,
          D = a % 180 ? w : d
        for (const e of both) {
          f.use('metal', 0x4b4234)
          f.box(e * (W / 2 - 0.16), 0.47, D / 2 - 0.02, 0.3, 1.6, 0.05)
          f.use('metal', bronze)
          for (const u of [0.02, 0.3]) f.box(e * (W / 2 - u), 0.47, D / 2 + 0.01, 0.025, 1.6, 0.03)
          scrolls(
            f,
            e * (W / 2 - 0.16) - 0.11,
            e * (W / 2 - 0.16) + 0.11,
            0.52,
            2.02,
            D / 2 + 0.01,
            0.11,
          )
        }
        f.use('metal', bronze)
        f.box(0, 2.0, D / 2, W, 0.05, 0.04)
      })
    f.use('plaster', 0xcfc2a0)
    letters(f, 'ENTREE', 0.1, 1.56, d / 2 - 0.02, 0.95, 0.13, 0.024, 0.02)
    // Thin roof with a dropped, rounded eave.
    f.use('zinc', 0xaaa79c)
    f.box(0, 2.1, 0, w + 0.55, 0.05, d + 0.6, 0.02)
    f.box(0, 2.15, 0, w + 0.3, 0.05, d + 0.36, 0.02)
    f.tube(
      [
        [-w / 2 - 0.27, 2.12, d / 2 + 0.3],
        [w / 2 + 0.27, 2.12, d / 2 + 0.3],
        [w / 2 + 0.27, 2.12, -d / 2 - 0.3],
        [-w / 2 - 0.27, 2.12, -d / 2 - 0.3],
        [-w / 2 - 0.27, 2.12, d / 2 + 0.3],
      ],
      0.035,
      8,
    )
    // White guard rail in front, carried past the corner on the north side.
    f.use('metal', 0xd9d6cc)
    f.tube(
      [
        [-1.06, 1.76, d / 2 + 0.13],
        [1.42, 1.76, d / 2 + 0.13],
        [1.42, 0, d / 2 + 0.13],
      ],
      0.016,
      6,
    )
    f.tube(
      [
        [-1.06, 1.76, d / 2 + 0.13],
        [-1.06, 0, d / 2 + 0.13],
      ],
      0.016,
      6,
    )
  })
}

export function porteConstantine() {
  const f = new Form(114)
  for (const s of both) {
    pylon(f, s)
    booth(f, s)
  }
  // Raised forecourt with a stone kerb.
  f.use('stone', 0xb7afa2)
  f.box(0, 0, -6.6, 7.6, woog.step, 10.2, 0.02)
  f.use('stone', 0xa39b8f)
  f.box(0, 0, -1.55, 7.6, woog.step + 0.01, 0.3, 0.03)
  kiosk(f)
  for (const [x, z, turn] of [
    [-1.35, -4.3, 0],
    [2.03, -4.3, 0],
    [-2.9, -4.3, 180],
    [3.35, -4.3, 180],
  ])
    turnstile(f, x, woog.step, z, turn)
  lobby(f)
  // Low wall that joins the south booth to the stair of the Métro.
  f.use('plaster', 0x8d877c)
  f.box(-6.5, 0, -6.05, 0.62, 2.15, 0.3, 0.02)
  hall(f, { left: -9.4, right: 6.95, front: -13.9, back: -46.8, wing: 9.05, door: [-3.4, 3.56, 3.6] })
  // White iron gates to the north, one leaf standing open.
  f.at(0, 0, -2, 0, () => {
    grille(f, 6.2, 7.0, 2.85, 0)
    grille(f, 7.0, 8.18, 2.85, 1)
    grille(f, 8.18, 9.36, 2.85, 1)
    grille(f, 10.6, 11.8, 2.85, 1)
    grille(f, 11.8, 13, 2.85, 1)
  })
  return f
}
