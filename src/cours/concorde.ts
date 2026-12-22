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
        [top + 0.8, 1.3],
        [top + 0.86, 0.7],
        [top + 0.88, 0],
      ],
      48,
    )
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
  f.box(x, 0, z, 0.55, 0.52, 0.55, 0.02)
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
export function concordeGate() {
  const f = new Form(1212)
  for (const a of gateRing.angles)
    for (const s of [-1, 1]) {
      const t = (s * a * Math.PI) / 180
      pier(f, gateRing.radius * Math.sin(t), gateRing.radius * Math.cos(t), -s * a)
    }
  // Louis Dejean's Welcome stands on a plain block turned on its corner.
  const [px, pz] = gateRing.statue
  f.at(px, 0, pz, 45, () => {
    f.use('plaster', bright)
    f.box(0, 0, 0, 2.04, 3.46, 2.04, 0.015)
    f.box(0, 3.46, 0, 0.62, 0.62, 0.62, 0.012)
  })
  f.use('stone', 0xefe9dc)
  const pose = standing(
    [
      [-0.155, 0.66, 0.035],
      [0.155, 0.66, 0.035],
    ],
    [
      [-0.225, 0.535, 0.12],
      [0.225, 0.535, 0.12],
    ],
    0,
    0.006,
    1.02,
  )
  pose.push(
    [[0, 0.72, -0.012], [0, 0.03, -0.004], 0.07, 0.078],
    [[0.02, 0.5, 0.01], [0.045, 0.04, 0.02], 0.055, 0.052],
    [[-0.02, 0.5, 0], [-0.045, 0.04, 0], 0.055, 0.052],
  )
  sculpt(f, pose, [px, 4.08, pz], 2.6, 0.0135, {
    hem: 0.03,
    top: 0.55,
    rise: 0,
    sag: 0,
    count: 0,
    depth: 0.0045,
    pleats: 24,
  })
  for (const s of [-1, 1]) {
    planter(f, s * 4.7, 13.4)
    planter(f, s * 10.1, 10.6)
    for (const [x, z] of [
      [2.9, 7.4],
      [6.5, 6.8],
      [8.6, 2.4],
    ])
      standard(f, s * x, z)
    kiosk(f, s * 8.5, 12.4, s * -20)
    screen(f, s)
  }
  return f
}
