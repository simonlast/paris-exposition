import { Finish, type Mass } from './mass.ts'

const stone = 0x88847a,
  pale = 0x938e84

// A scroll lying across the wall: a stepped drum on a level axis along z.
function volute(m: Mass, x: number, y: number, z: number, r: number, deep: number) {
  const n = 14
  const steps = [
    [r, deep],
    [r * 0.8, deep],
    [r * 0.74, deep - r * 0.16],
    [r * 0.5, deep - r * 0.16],
    [r * 0.46, deep - r * 0.02],
    [r * 0.26, deep - r * 0.02],
    [r * 0.22, deep + r * 0.08],
    [0, deep + r * 0.1],
  ]
  const at = (i: number, q: number, h: number, nx: number, nz: number) => {
    const a = (i / n) * 2 * Math.PI
    return m.vertex(
      x + q * Math.cos(a),
      y + q * Math.sin(a),
      z + h,
      nx * Math.cos(a),
      nx * Math.sin(a),
      nz,
      x + q * Math.cos(a),
      y + q * Math.sin(a),
      pale,
      Finish.stone,
    )
  }
  const band = (q0: number, h0: number, q1: number, h1: number, nx: number, nz: number) => {
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [
        at(i, q0, h0, nx, nz),
        at(i + 1, q0, h0, nx, nz),
        at(i + 1, q1, h1, nx, nz),
        at(i, q1, h1, nx, nz),
      ]
      m.triangle(a, b, c)
      m.triangle(a, c, d)
    }
  }
  band(r, -deep, r, deep, 1, 0)
  for (let k = 1; k < steps.length; k++) {
    const [q0, h0] = steps[k - 1],
      [q1, h1] = steps[k]
    const [nx, nz] = [h1 - h0, q0 - q1],
      l = Math.hypot(nx, nz) || 1
    band(q0, h0, q1, h1, nx / l, nz / l)
  }
}
// A column with the volutes of its capital.
export function ionic(m: Mass, x: number, y: number, z: number, r: number, h: number) {
  m.turned(
    x,
    z,
    [
      [r * 1.4, y],
      [r * 1.35, y + r * 0.7],
      [r * 1.04, y + r * 0.9],
      [r, y + h * 0.4],
      [r * 0.86, y + h - r * 1.5],
      [r * 1.02, y + h - r * 0.9],
    ],
    16,
    pale,
  )
  m.box(x, y + h - r * 0.55, z, r * 2.7, r * 0.55, r * 2.5, pale)
  for (const s of [-1, 1]) volute(m, x + s * r * 1.18, y + h - r * 0.98, z, r * 0.62, r * 1.15)
  // Egg band and cushion between the scrolls.
  m.box(x, y + h - r * 0.86, z, r * 2.1, r * 0.34, r * 2.1, stone)
}
// The tall vases of the parapet, 3.7 m with their feet: a fluted bowl on a slim
// stem, hung with a garland and closed by a burst of fruit. Soot has left them
// nearly black against the sky (A46137S).
export function vase(
  m: Mass,
  x: number,
  y: number,
  z: number,
  size = 1,
  soot = 0x534d43,
  worn = 0x6b6356,
) {
  const turned = (profile: readonly (readonly [number, number])[], sides: number, color: number) =>
    m.turned(
      x,
      z,
      profile.map(([r, h]): [number, number] => [r * size, y + h * size]),
      sides,
      color,
    )
  m.box(x, y, z, 1.1 * size, 0.42 * size, 1.1 * size, stone)
  turned(
    [
      [0.46, 0.42],
      [0.46, 0.52],
      [0.3, 0.6],
      [0.19, 0.76],
      [0.17, 0.92],
      [0.27, 0.97],
      [0.27, 1.03],
      [0.19, 1.08],
      [0.36, 1.24],
      [0.52, 1.48],
      [0.6, 1.76],
      [0.61, 1.98],
      [0.55, 2.16],
      [0.42, 2.3],
      [0.33, 2.42],
      [0.33, 2.52],
      [0.47, 2.6],
      [0.47, 2.68],
      [0.3, 2.74],
    ],
    18,
    soot,
  )
  const knob = (a: number, r: number, h: number, w: number, color: number) => {
    const u = x + size * r * Math.cos(a),
      v = z + size * r * Math.sin(a)
    m.turned(
      u,
      v,
      [
        [0.05, -0.9],
        [0.75, -0.6],
        [1, 0],
        [0.7, 0.65],
        [0.05, 0.95],
      ].map(([q, t]): [number, number] => [q * w * size, y + (h + t * w) * size]),
      7,
      color,
    )
  }
  // The garland sags between four masks at the shoulder.
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * 2 * Math.PI,
      sag = Math.abs(Math.sin(2 * a))
    knob(a, 0.6 - 0.02 * sag, 2.08 - 0.34 * sag, 0.07 + 0.045 * sag, i % 3 ? soot : worn)
  }
  // A bud of leaves on a slim neck closes it.
  turned(
    [
      [0.3, 2.74],
      [0.16, 2.84],
      [0.14, 2.96],
      [0.24, 3.06],
      [0.27, 3.2],
      [0.2, 3.36],
      [0.13, 3.44],
      [0.19, 3.54],
      [0.13, 3.7],
      [0.02, 3.86],
    ],
    10,
    soot,
  )
  for (let i = 0; i < 6; i++) knob((i / 6) * 2 * Math.PI, 0.21, 3.12, 0.09, i % 2 ? soot : worn)
}
