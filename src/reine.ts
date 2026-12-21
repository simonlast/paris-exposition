import { paintings } from './reineVignette.ts'
import { Mold } from './geometry/mold.ts'
import type { BufferGeometry, Material } from 'three'
import type { Finishes } from './streetMaterials'
import type { Put } from './street'
import { turned } from './turned.ts'
import { tendril, almond, curl, florinaSign, reineSign } from './reineSigns.ts'
import { merchandise } from './reineStock.ts'

const boss = turned(
  'Enamel boss',
  [
    [0, 0],
    [0.91, 0],
    [1, 0.14],
    [0.87, 0.472],
    [0.64, 0.771],
    [0.296, 0.94],
    [0, 1],
  ],
  12,
)
const dome = boss.clone().rotateX(Math.PI / 2)
const rod = turned(
  'End shoe',
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ],
  12,
)

// Maciet 309-19-15. Facing east, z=−38.5 is the common pier, increasing
// southward. Positive depth out into the road. The two floors follow the
// camber, but the head forms one line under the two truncated reliefs.
export function reinePair(
  put: Put,
  m: Finishes,
  cube: BufferGeometry,
  plane: BufferGeometry,
  glass: Material,
) {
  const { stone, bronze, secondaryGlass } = m
  const wall = 0xf1e7d3,
    base = 0xc3b8a2,
    iron = 0x373634,
    ink = 0x302928,
    brass = 0xb39e75,
    silver = 0xc8bfac,
    shell = 0xe8dabb,
    brown = 0x5a3e30,
    light = 0xfbf2db
  const sides = [-1, 1]
  function box(x: number, y: number, z: number, w: number, h: number, d: number, c = iron, angle = 0) {
    put(cube, bronze, c, x, y, z, w, h, d, 0, 0, angle)
  }
  function slab(x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
    put(cube, stone, c, x, y, z, w, h, d)
  }
  function line(x: number, y: number, u: number, v: number, z: number, w: number, c = iron) {
    put(
      cube,
      bronze,
      c,
      (x + u) / 2,
      (y + v) / 2,
      z,
      Math.hypot(u - x, v - y) + 0.003,
      w,
      w,
      0,
      Math.atan2(v - y, u - x),
    )
  }
  function pull(x: number, z: number, side: number) {
    box(x, 1.424, z, 0.052, 0.29, 0.025, silver)
    box(x, 1.443, z + 0.044, 0.032, 0.032, 0.081, silver)
    box(x + side * 0.067, 1.443, z + 0.075, 0.156, 0.031, 0.032, silver)
  }
  function glazing(x: number, y: number, z: number, w: number, h: number) {
    put(plane, glass, 0xffffff, x, y, z, w, h, 1)
    // The furrier alone has a view back out of a second shopfront.
    if (x < 0) put(plane, secondaryGlass, 0xffffff, x, y, z - 0.003, w, h, 1, 0, 0, Math.PI)
  }
  for (const sign of sides) {
    put(cube, m.stucco, wall, sign * 4.65, 1.79, -0.374, 0.72, 3.82, 0.748)
    slab(sign * 4.65, 0.125, -0.348, 0.721, 0.241, 0.883, base)
    const X = sign * 2.255
    // A slender roller under the head, two mounting brackets and
    // bracketed folds against each cheek. The canvas is rolled up.
    box(X, 3.655, -0.104, 4.07, 0.09, 0.212)
    put(
      rod,
      bronze,
      sign < 0 ? 0x928773 : brown,
      X - 1.902,
      3.612,
      -0.012,
      0.044,
      3.805,
      0.044,
      0,
      -Math.PI / 2,
    )
    for (const k of sides) {
      const x = X + k * 1.858
      box(x, 3.572, -0.052, 0.067, 0.218, 0.109)
      box(x, 3.601, 0.002, 0.104, 0.074, 0.063, brass)
      box(x, 3.464, -0.079, 0.043, 0.12, 0.073, silver)
      const foot = X + k * (sign < 0 ? 1.663 : 1.438)
      line(foot, 1.451, x - k * 0.098, 3.6, 0.014, 0.013, brass)
      box(foot, 1.455, -0.062, 0.054, 0.093, 0.177)
      put(boss, bronze, silver, foot, 1.454, 0.025, 0.028, 0.019, 0.028, Math.PI / 2)
    }
  }
  put(cube, m.stucco, wall, 0, 1.79, -0.374, 0.44, 3.82, 0.748)
  slab(0, 0.118, -0.348, 0.516, 0.242, 0.877, base)

  // The furrier. The bright river rail, sky and reversed name are visible
  // between the two jambs of the right leaf. Keep the middle of the room open.
  slab(-2.255, 0.089, -2.721, 4.069, 0.132, 5.545, 0xb4a692)
  // Pale walk strip, dark selvedge and transition strip under each leaf.
  slab(-1.107, 0.163, -2.274, 0.837, 0.018, 4.004, 0xdec8a8)
  for (const k of sides) box(-1.107 + k * 0.397, 0.172, -2.274, 0.022, 0.006, 4.004, 0x6f5343)
  slab(-1.107, 0.166, -0.278, 0.849, 0.018, 0.045, brass)
  slab(-2.255, 3.565, -2.944, 4.068, 0.094, 5.09, 0x694c34)
  for (const x of [-4.252, -0.353]) slab(x, 1.832, -2.87, 0.079, 3.466, 5.2, 0x594132)
  // Rear opening matches the unshifted river-side casing.
  box(-0.681, 1.856, -5.207, 0.815, 3.432, 0.337, brown)
  for (const x of [-4.648, -1.099]) box(x, 1.798, -5.348, 0.077, 3.311, 0.31)
  put(plane, secondaryGlass, 0xffffff, -2.875, 1.862, -5.498, 3.556, 3.314, 1, 0, 0, Math.PI)
  // Shallow rear display set clear of the line to the far grille.
  slab(-2.241, 0.402, -4.693, 1.644, 0.5, 0.79, 0x655044)
  box(-2.241, 0.662, -4.693, 1.682, 0.037, 0.815, brass)
  box(-2.433, 1.838, -5.44, 0.041, 3.348, 0.121)
  for (const x of [-3.922, -2.971, -1.94]) box(x, 3.04, -5.415, 0.017, 0.741, 0.035)
  for (const y of [2.67, 3.409]) box(-2.875, y, -5.397, 3.55, 0.035, 0.042)
  for (const y of [2.697, 2.934, 3.093, 3.3]) box(-2.931, y, -5.428, 1.995, 0.011, 0.011)
  put(reineSign, bronze, iron, -1.968, 2.683, -5.427, 1, 1, 1, 0, 0, Math.PI)
  for (let k = 0; k < 3; k++) put(curl, bronze, iron, -3.714 + 0.211 * k, 3.296, -5.432, 1.76, 1.76, 1)
  slab(-2.255, 0.109, -0.119, 4.069, 0.135, 0.406, base)
  slab(-2.307, 3.502, -0.253, 3.91, 0.214, 0.405, 0x503834)
  // Little stamped flowers on the lintel. Keep them below the roller.
  for (let i = 0; i < 29; i++) {
    const x = -4.157 + 0.132 * i
    put(star, bronze, 0x80634a, x, 3.484, -0.047, 0.047, 0.047, 0.048)
    put(dome, bronze, ink, x, 3.484, -0.051, 0.018, 0.018, 0.011)
  }
  for (const s of sides) {
    const x = -2.307 + 1.773 * s
    box(x, 1.831, -0.174, 0.327, 3.338, 0.263, brown)
    for (const i of [-1, 0, 1]) box(x + 0.089 * i, 1.824, -0.037, 0.054, 3.235, 0.045, ink)
    for (let i = 0; i < 6; i++) box(x + 0.087 * s, 0.48 + i * 0.493, -0.012, 0.054, 0.152, 0.023, brass)
    box(x, 0.277, -0.093, 0.351, 0.24, 0.201)
  }
  for (const x of [-3.915, -1.601, -0.714]) box(x, 1.782, -0.24, 0.048, 3.252, 0.082)
  for (const y of [0.189, 2.528, 3.391]) box(-2.316, y, -0.241, 3.237, 0.056, 0.089)
  glazing(-2.316, 1.905, -0.26, 3.19, 2.971)
  box(-2.76, 0.313, -0.236, 2.282, 0.219, 0.062, ink)
  box(-1.158, 0.267, -0.237, 0.851, 0.13, 0.056)
  for (const [x, w, y] of [
    [-2.76, 2.282, 0.427],
    [-1.158, 0.851, 0.338],
  ])
    box(x, y, -0.217, w, 0.034, 0.058, brass)
  pull(-1.563, -0.206, 1)
  // The grille carries narrow contrasting light letters and two scrolls at each corner.
  for (const y of [2.616, 2.685, 2.896, 3.058, 3.259, 3.303])
    slab(-2.756, y, -0.214, 2.3, 0.013, 0.016, iron)
  for (const x of [-1.736, -1.653]) box(x, 2.96, -0.214, 0.014, 0.75, 0.022)
  for (const x of [-3.843, -3.443, -3.056, -2.554, -2.015, -1.786])
    slab(x, 2.962, -0.216, 0.015, 0.722, 0.014, iron)
  for (const y of [2.649, 3.246])
    for (const x of [-3.795, -1.843]) put(curl, bronze, iron, x, y, -0.203, 1, 1, 1)
  for (let k = 0; k < 3; k++)
    put(curl, bronze, brass, -1.697, 2.865 + 0.116 * k, -0.204, 1.015, 1.015, 1)
  put(reineSign, stone, light, -3.781, 2.66, -0.202, 1.087, 1, 1.34)
  // Shallow polychrome panel above the door.
  slab(-1.16, 2.956, -0.244, 0.826, 0.799, 0.026, 0x816b55)
  slab(-1.16, 2.956, -0.225, 0.769, 0.741, 0.014, 0xd4c9b1)
  for (const { colour, geometry } of paintings)
    put(geometry, stone, colour, -1.16, 2.956, -0.217, 1, 1, 1)
  // Florina has one stepped fascia, bright cheeks and a folded return
  // on the right. The left and right perfume cases share a shelf line.
  slab(2.255, 0.155, -0.81, 4.07, 0.168, 1.759, base)
  slab(2.255, 1.895, -1.545, 4.07, 3.362, 0.064, 0x42302a)
  slab(2.255, 3.59, -0.825, 4.07, 0.055, 1.55, 0x59453a)
  for (const x of [0.31, 4.2]) box(x, 1.905, -0.821, 0.18, 3.355, 1.64)
  slab(2.235, 3.245, -0.165, 3.675, 0.703, 0.209, shell)
  for (const y of [2.882, 3.607]) box(2.235, y, -0.062, 3.698, 0.055, 0.082)
  for (const x of [0.398, 4.072]) box(x, 1.902, -0.043, 0.032, 3.353, 0.065)
  put(florinaSign, bronze, iron, 1.231, 2.971, -0.048, 1, 1, 1)
  box(2.24, 3.251, -0.053, 2.045, 0.012, 0.014)
  for (const x of [1.234, 3.246]) box(x, 3.263, -0.055, 0.013, 0.576, 0.014)
  for (const x of [1.276, 3.122]) {
    slab(x, 1.81, -1.024, 0.865, 2.16, 0.09, 0x362d26)
    for (const s of sides) box(x + 0.414 * s, 1.824, -0.635, 0.042, 2.12, 0.716)
  }
  for (const x of [0.835, 1.699, 2.705, 3.573]) box(x, 1.543, -0.288, 0.067, 2.664, 0.073)
  for (const y of [0.252, 0.821, 2.811]) box(2.204, y, -0.28, 2.804, 0.058, 0.085)
  box(2.202, 0.527, -0.312, 2.761, 0.537, 0.041, brown)
  box(2.217, 2.843, -0.553, 2.81, 0.104, 0.994)
  glazing(2.204, 1.789, -0.302, 2.733, 1.989)
  pull(2.66, -0.244, -1)
  // Paired cusps reflected in the door's vertical centre-line.
  for (const s of sides) {
    for (const t of sides) {
      put(
        almond,
        bronze,
        brass,
        2.201,
        1.817,
        -0.296,
        1,
        1,
        1,
        t < 0 ? Math.PI : 0,
        0,
        s < 0 ? Math.PI : 0,
      )
    }
  }
  function cheek(x: number, z: number, width: number, rotation: number, sign: number) {
    const angle = Math.cos(rotation),
      shift = Math.sin(rotation)
    function p(u: number, v: number) {
      return [x + u * angle + v * shift, z - u * shift + v * angle]
    }
    put(cube, stone, shell, x, 1.55, z, width, 2.66, 0.048, 0, 0, rotation)
    for (const i of sides) {
      const [X, Z] = p((i * width) / 2, 0.025)
      box(X, 1.56, Z, 0.025, 2.665, 0.035, iron, rotation)
    }
    const dy = 0.322
    // Extend the zigzag to the shoe and the underside of the header.
    for (const j of sides) {
      const [A, B] = p(0, 0.037)
      put(
        cube,
        bronze,
        iron,
        A,
        j < 0 ? 0.296 : 2.755,
        B,
        0.034,
        Math.hypot(j < 0 ? 0.139 : 0.255, 0.45 * width) + 0.009,
        0.032,
        0,
        Math.atan2(sign * 0.45 * width, j < 0 ? 0.139 : 0.255),
        rotation,
      )
    }
    for (let i = 0; i < 7; i++) {
      const a = i % 2 === 0 ? sign : -sign,
        y = 0.367 + dy * (i + 0.5)
      const [u, v] = p(0, 0.037)
      // Form the continuous dark zigzag in the plane of the cheek.
      put(
        cube,
        bronze,
        iron,
        u,
        y,
        v,
        0.034,
        Math.hypot(dy, 0.45 * width) + 0.009,
        0.032,
        0,
        Math.atan2(-a * 0.45 * width, dy),
        rotation,
      )
      const [A, B] = p(a * 0.225 * width, 0.034)
      put(
        tendril,
        bronze,
        iron,
        A,
        y + 0.16,
        B,
        width * 0.451,
        0.19,
        0.174,
        0,
        0,
        rotation + (a > 0 ? Math.PI : 0),
      )
      const [U, V] = p(a * 0.194 * width, 0.029)
      put(star, bronze, brass, U, y, V, width * 0.276, 0.114, 0.114, 0, 0, rotation)
      const [X, Z] = p(a * 0.194 * width, 0.021)
      put(dome, bronze, bronzeTint, X, y, Z, 0.056, 0.056, 0.052, 0, 0, rotation)
    }
  }
  cheek(0.61, -0.087, 0.421, 0, -1)
  cheek(3.874, -0.087, 0.401, 0, 1)
  cheek(3.62, -0.175, 0.27, -1.13, 1)
  merchandise(put, m, cube)
}
const bronzeTint = 0x90785b
const star = (() => {
  const g = new Mold()
  const pts: [number, number, number][] = []
  for (let i = 0; i <= 16; i++) {
    const a = (i * Math.PI) / 8,
      r = i % 2 ? 0.705 : 1
    pts.push([Math.cos(a) * r, Math.sin(a) * r, 0])
  }
  g.line(pts, 0.084, 4)
  return g.geometry()
})()
