import { sculpt, standing } from './figure.ts'
import { Form, letters } from './form.ts'
import { gateRing } from './plan.ts'

// Porte de la Concorde, Pierre Patout. Fitted to A47212S, taken in October
// from the Place de la Concorde. x runs right across that view, +z comes
// towards it and the ring is centred on the origin. Ten square piers turn
// with the ring. The rear inner pair rests on a loose fit of a few pixels.
const wall = 0xece6d8,
  bright = 0xf3eee2,
  shade = 0xcac3b4
const top = 14.2

function pier(f: Form, x: number, z: number, bearing: number) {
  const s = gateRing.side
  f.at(x, 0, z, bearing, () => {
    f.use('stone', shade)
    f.box(0, 0, 0, s + 0.1, 0.16, s + 0.1, 0.015)
    f.use('plaster', wall, f.vary(0.015))
    f.box(0, 0.16, 0, s, top - 0.16, s, 0.025)
    // One course of dentils lies almost flush below the plain parapet.
    f.use('plaster', shade)
    for (let k = 0; k < 4; k++)
      f.at(0, 0, 0, k * 90, () => {
        f.box(0, top - 0.55, s / 2, s, 0.025, 0.035)
        f.box(0, top - 0.42, s / 2, s, 0.02, 0.03)
        for (let i = 0; i < 24; i++) f.box(((i - 11.5) * s) / 24.4, top - 0.52, s / 2, 0.055, 0.1, 0.05)
      })
    // Open lantern of short balusters, with beaded corner stacks.
    f.use('plaster', 0x5b564c)
    f.box(0, top, 0, s - 0.72, 0.5, s - 0.72)
    f.use('plaster', bright)
    f.box(0, top, 0, s - 0.1, 0.07, s - 0.1, 0.01)
    f.box(0, top + 0.44, 0, s - 0.1, 0.08, s - 0.1, 0.01)
    for (let k = 0; k < 4; k++)
      f.at(0, 0, 0, k * 90, () => {
        const z0 = s / 2 - 0.26
        for (let i = 0; i < 7; i++) {
          f.use('plaster', bright)
          f.box((i - 3) * 0.235, top + 0.07, z0, 0.085, 0.37, 0.16, 0.012)
        }
        const beads: number[][] = []
        for (let j = 0; j < 5; j++) {
          const y = top + 0.07 + j * 0.074
          beads.push([y, 0.11], [y + 0.02, 0.165], [y + 0.052, 0.165], [y + 0.072, 0.11])
        }
        f.lathe(s / 2 - 0.23, s / 2 - 0.23, beads, 8)
      })
    // Shallow dish, wider than the pier and lipped like a lamp shade.
    f.use('plaster', 0x97907f)
    f.lathe(
      0,
      0,
      [
        [top + 0.5, 1.0],
        [top + 0.53, 1.38],
        [top + 0.62, 1.58],
        [top + 0.68, 1.62],
        [top + 0.71, 1.6],
      ],
      48,
    )
    // Seen from the air the dish is pale and hollow, with a few dark things
    // lying in it. They are taken as lamps for the lit crown.
    f.use('plaster', wall, f.vary(0.04))
    f.lathe(
      0,
      0,
      [
        [top + 0.71, 1.6],
        [top + 0.715, 1.56],
        [top + 0.67, 1.48],
        [top + 0.6, 1.0],
        [top + 0.575, 0.45],
        [top + 0.57, 0],
      ],
      48,
    )
    f.use('plaster', 0xa39b8a)
    f.lathe(
      0,
      0,
      [
        [top + 0.581, 0.52],
        [top + 0.583, 0.3],
        [top + 0.582, 0],
      ],
      18,
      0.16,
      5,
    )
    f.use('metal', 0x3d3b37)
    const turn = f.random() * 360
    for (const [d, r, w] of [
      [0, 0.24, 0.34],
      [150, 0.3, 0.26],
      [205 + 40 * f.random(), 0.92, 0.24],
    ])
      f.at(0, 0, 0, turn + d, () => {
        f.box(0, top + 0.56, r, w, 0.2, w * 0.72, 0.02)
        f.box(0, top + 0.74, r, w * 0.7, 0.05, w * 0.5, 0.012)
      })
    f.use('plaster', 0x6d675b)
    f.lathe(
      0,
      0,
      [
        [top + 0.51, 0],
        [top + 0.51, 1.02],
      ]
        .map(([y, r]) => [y, r])
        .reverse(),
      32,
    )
  })
}
function planter(f: Form, x: number, z: number) {
  f.use('stone', bright)
  f.box(x, 0, z, 1.35, 0.22, 1.35, 0.015)
  f.lathe(
    x,
    z,
    [
      [0.22, 0.42],
      [0.95, 0.46],
      [1.02, 0.52],
      [1.1, 0.52],
      [1.1, 0.42],
      [1.0, 0],
    ],
    24,
    0.03,
    12,
  )
  f.ball(x, 1.17, z, 0.5, 900, [0x5f6b3a, 0x75804a, 0x8a6a3a, 0x4d5a30], 0.09, 0.52)
}
function standard(f: Form, x: number, z: number) {
  f.use('wood', 0x6a5a44)
  f.box(x, 0, z, 0.62, 0.55, 0.62, 0.02)
  f.lathe(
    x,
    z,
    [
      [0.5, 0.035],
      [1.75, 0.028],
    ],
    8,
  )
  f.ball(x, 2.1, z, 0.44, 1500, [0x47552c, 0x586738, 0x38452a], 0.055)
}
// Stepped ticket kiosk of rendered board.
function kiosk(f: Form, x: number, z: number, bearing: number) {
  f.at(x, 0, z, bearing, () => {
    f.use('plaster', wall)
    f.box(0, 0, 0, 1.5, 1.05, 1.5, 0.012)
    f.box(0, 1.05, 0, 1.32, 0.78, 1.32, 0.012)
    f.box(0, 1.83, 0, 1.56, 0.1, 1.56, 0.012)
    f.box(0, 1.93, 0, 1.05, 0.36, 1.05, 0.012)
    f.use('glass', 0x22282a)
    f.box(0, 1.14, 0.655, 0.78, 0.56, 0.02)
    f.use('wood', 0x55442f)
    f.box(0, 1.08, 0.74, 1, 0.045, 0.26)
    f.use('plaster', 0xd8c98f)
    f.box(-0.52, 1.24, 0.665, 0.2, 0.3, 0.01)
  })
}
// Concrete screen of paired posts on either side, taller at the ring.
function screen(f: Form, side: number) {
  const from: [number, number] = [side * 12.1, 8.4],
    to: [number, number] = [side * 25, 21.5]
  const n = 15
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1),
      x = from[0] + (to[0] - from[0]) * t,
      z = from[1] + (to[1] - from[1]) * t
    f.at(x, 0, z, side * 45, () => {
      f.use('plaster', wall, f.vary(0.03))
      f.box(0, 0, 0, 0.62, 1.25, 0.5, 0.012)
      f.box(0, 1.25, 0, 0.7, 0.07, 0.58, 0.01)
      f.use('stone', shade)
      f.box(0, 0, 0, 0.7, 0.14, 0.58)
      if (i < n - 1) {
        f.use('metal', 0x43413c)
        for (const y of [0.35, 0.95]) f.box(side * 0.65, y, 0, 0.72, 0.04, 0.04)
        for (let k = 0; k < 4; k++) f.box(side * (0.4 + k * 0.16), 0.12, 0, 0.025, 1, 0.025)
      }
    })
    if (i % 3 === 0)
      f.at(x - side * 1.1, 0, z - 1.1, side * 45, () => {
        f.use('plaster', bright)
        f.box(0, 0, 0, 0.95, 2.64, 0.32, 0.015)
        f.use('stone', 0x5c5a52)
        f.box(0, 1.3, 0.165, 0.97, 0.26, 0.01)
        f.use('plaster', bright)
        if (i % 6 === 0) letters(f, 'ENTREE', 0, 1.37, 0.175, 0.72, 0.11, 0.016, 0.006)
      })
  }
}
// Swags of drapery and leaves carved across the upper corner of the block.
function relief(f: Form, x: number, y: number, z: number) {
  const [w, drop] = [2.06, 1.6]
  const inside = (u: number, v: number) => u > 0.03 && v > 0.03 && u / w + v / drop < 0.97
  f.use('plaster', bright)
  f.slab(
    [
      [x, y],
      [x, y - drop],
      [x + 0.05, y - drop],
      [x + w, y - 0.04],
      [x + w, y],
    ],
    z,
    0.012,
  )
  for (let i = 0; i < 170; i++) {
    const u = w * f.random(),
      v = 0.62 * f.random() ** 0.8
    if (!inside(u + 0.08, v + 0.06)) continue
    const a = -0.9 + 1.5 * f.random() + 0.8 * Math.sin(u * 5),
      l = 0.12 + 0.13 * f.random()
    // Each leaf is folded along its middle, so it catches light on one side.
    const [c, d] = [Math.cos(a), Math.sin(a)]
    const at = (p: number, q: number, h: number): [number, number, number] => [
      x + Math.min(w - 0.01, Math.max(0.01, u + p * c - q * d)),
      y - Math.max(0.01, v - p * d - q * c),
      z + h,
    ]
    const [tail, tip, left, right, ridge] = [
      at(-l / 2, 0, 0.012),
      at(l / 2, 0, 0.014),
      at(0, l * 0.3, 0.012),
      at(0, -l * 0.3, 0.012),
      at(0, 0, 0.05),
    ]
    f.use('plaster', bright, f.vary(0.04))
    f.tri(tail, right, ridge)
    f.tri(right, tip, ridge)
    f.tri(tip, left, ridge)
    f.tri(left, tail, ridge)
  }
  f.use('plaster', shade)
  for (let j = 0; j < 12; j++) {
    const v = 0.68 + j * 0.072
    for (let u = 0.06; inside(u + 0.1, v + 0.05);) {
      const l = 0.025 + 0.02 * f.random()
      if (f.random() > 0.16) f.box(x + u + l / 2, y - v - 0.045, z + 0.012, l, 0.042, 0.012)
      u += l + 0.014
    }
  }
}
export function concordeGate() {
  const f = new Form(1212)
  for (const a of gateRing.angles)
    for (const s of [-1, 1]) {
      const t = (s * a * Math.PI) / 180
      pier(f, gateRing.radius * Math.sin(t), gateRing.radius * Math.cos(t), -s * a)
    }
  // Louis Dejean's Welcome stands on a plain block turned on its corner.
  // Report plate XXIII gives the stepped base, the relief and the pose.
  const [px, pz] = gateRing.statue
  f.use('plaster', bright)
  f.at(px, 0, pz, 45, () => f.box(0, 0, 0, 2.08, 3.48, 2.08, 0.012))
  f.box(px, 3.48, pz, 0.78, 0.58, 0.78, 0.01)
  f.box(px, 4.06, pz, 0.62, 0.22, 0.62, 0.01)
  // The relief fills a triangle beside the front corner, foliage above and
  // cut lines of text below.
  f.at(px, 0, pz, -45, () => relief(f, -1.04, 3.48, 1.04))
  f.use('stone', 0xcbc0a8)
  const pose = standing(
    [
      [-0.138, 0.63, 0.012],
      [0.138, 0.63, 0.012],
    ],
    [
      [-0.232, 0.497, 0.085],
      [0.232, 0.5, 0.085],
    ],
    0,
    0,
    1.06,
  )
  pose.push(
    [[0, 0.66, 0], [0, 0.5, 0], 0.066, 0.1],
    [[0, 0.5, 0], [0, 0.3, 0.004], 0.1, 0.07],
    [[0, 0.3, 0.004], [0.008, 0.035, -0.012], 0.07, 0.045],
    [[-0.045, 0.47, 0.012], [-0.042, 0.035, 0.034], 0.066, 0.034],
  )
  sculpt(f, pose, [px, 4.28, pz], 2.57, 0.0115, {
    hem: 0.03,
    top: 0.5,
    rise: 0,
    sag: 0,
    count: 0,
    depth: 0.0025,
    pleats: 18,
  })
  for (const s of [-1, 1]) {
    planter(f, s * 4.7, 13.4)
    planter(f, s * 10.1, 10.6)
    for (const [x, z] of [
      [2.55, 11.9],
      [6.5, 6.8],
      [8.6, 2.4],
    ])
      standard(f, s * x, z)
    kiosk(f, s * 8.5, 12.4, s * -20)
    screen(f, s)
  }
  return f
}
