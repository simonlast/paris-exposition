import * as T from 'three'
import type { Finishes } from './streetMaterials'
import type { Put } from './street'
import { inscription, delzaMark } from './lettering'
import { drapery, delzaFrame } from './drapery'
import { delzaWindow } from './delza'
import { both } from './kit'

const gold = 0xdab77d,
  black = 0x211e1c,
  ivory = 0xf9f2df
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const ball = new T.SphereGeometry(1, 18, 12),
  rod = new T.CylinderGeometry(1, 1, 1, 16)
const names = new Map<string, T.BufferGeometry>()
function lathe(profile: number[][], sides = 40) {
  return new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    sides,
  )
}
const vase = lathe([
  [0, 0],
  [0.63, 0],
  [0.66, 0.05],
  [0.51, 0.075],
  [0.5, 0.105],
  [0.74, 0.24],
  [0.96, 0.49],
  [1, 0.58],
  [0.98, 0.65],
  [0.91, 0.7],
  [0.51, 0.79],
  [0.4, 0.85],
  [0.41, 0.95],
  [0.48, 0.985],
  [0.48, 1],
  [0.4, 1],
  [0.32, 0.78],
  [0, 0.7],
])
const urn = lathe(
  [
    [0, 0],
    [0.6, 0],
    [0.68, 0.045],
    [0.51, 0.06],
    [0.76, 0.18],
    [0.98, 0.57],
    [1, 0.72],
    [0.94, 0.82],
    [0.77, 0.89],
    [0.39, 0.92],
    [0.38, 0.95],
    [0.44, 0.98],
    [0.44, 1],
    [0, 1],
  ],
  12,
)
const dress = lathe(
  [
    [0.26, 0],
    [0.27, 0.028],
    [0.24, 0.18],
    [0.182, 0.43],
    [0.177, 0.5],
    [0.144, 0.63],
    [0.193, 0.81],
    [0.177, 0.92],
    [0.2, 0.974],
    [0.087, 1.04],
    [0.078, 1.06],
  ],
  64,
)
for (let i = 0; i < dress.attributes.position.count; i++) {
  const p = dress.attributes.position,
    x = p.getX(i),
    z = p.getZ(i),
    y = p.getY(i)
  const r = 1 + 0.093 * Math.cos(20 * Math.atan2(x, z)) * Math.max(0, 1 - y * 1.6)
  p.setXYZ(i, x * r, y, z * r * 0.72)
}
dress.computeVertexNormals()
// The only photographic colour on the new fronts is the painted transom glass.
// Each quadrilateral corresponds to one pane in the CC0 plate, above the exhibits.
function transom(l: number, r: number, top: number, bottom: number) {
  const g = new T.PlaneGeometry(),
    uv = g.attributes.uv
  for (let i = 0; i < 4; i++) uv.setXY(i, (i % 2 ? r : l) / 1135, 1 - (i < 2 ? top : bottom) / 1530)
  return g
}
const stained = [
  transom(208, 304, 601, 770),
  transom(340, 451, 615, 771),
  transom(481, 558, 602, 772),
  transom(578, 661, 597, 771),
  transom(699, 805, 610, 771),
  transom(846, 933, 585, 770),
]
export function workshop(put: Put, m: Finishes) {
  const { stone, bronze, ceramic, stucco, silk, opal } = m
  function text(name: string, x: number, y: number, z: number, w: number, h: number, color = ivory) {
    if (!names.has(name)) names.set(name, inscription(name, name === 'LINA MOUTON'))
    put(
      names.get(name)!,
      color === ivory ? opal : bronze,
      color,
      x,
      y,
      z,
      w,
      h,
      name === 'LINA MOUTON' ? 0.011 : 0.026,
    )
  }
  function room(w: number, h: number, velvet: number, lining = 0x563b28) {
    put(cube, stone, 0x1d1615, 0, h / 2, -1.75, w, h, 0.09)
    put(cube, stone, velvet, 0, h / 2, -1.58, w, h, 0.04)
    for (const i of both) put(cube, bronze, lining, (i * w) / 2, h / 2, -0.88, 0.05, h, 1.74)
    put(cube, bronze, 0x422e21, 0, 0.199, -0.84, w, 0.062, 1.76)
    put(cube, stone, 0x513629, 0, h, -0.84, w, 0.07, 1.7)
  }
  function pot(x: number, y: number, z: number, r: number, h: number, c: number, angular = false) {
    put(angular ? urn : vase, ceramic, c, x, y, z, r, h, r)
  }
  function figure(x: number, y: number, z: number, s: number, c: number) {
    put(rod, bronze, 0x29221c, x, y + 0.014 * s, z, 0.21 * s, 0.028 * s, 0.21 * s)
    for (const k of both) {
      put(ball, silk, c, x + k * s * 0.052, y + s * 0.219, z, 0.043 * s, 0.204 * s, 0.043 * s)
      put(
        ball,
        silk,
        c,
        x + k * s * 0.052,
        y + s * 0.056,
        z + s * 0.034,
        0.051 * s,
        0.032 * s,
        0.086 * s,
      )
    }
    put(dress, silk, c, x, y + s * 0.32, z, s, s, s)
    put(rod, ceramic, 0xd6bb95, x, y + s * 1.408, z, 0.067 * s, 0.12 * s, 0.067 * s)
    put(ball, ceramic, 0xe1caac, x, y + s * 1.546, z, 0.095 * s, 0.129 * s, 0.108 * s)
    for (const i of both) {
      put(
        ball,
        silk,
        c,
        x + i * 0.195 * s,
        y + s * 1.17,
        z,
        0.058 * s,
        0.159 * s,
        0.076 * s,
        0,
        i * 0.24,
      )
      put(
        ball,
        silk,
        c,
        x + i * 0.231 * s,
        y + s * 0.932,
        z + 0.035 * s,
        0.045 * s,
        0.17 * s,
        0.048 * s,
        -0.24,
        i * 0.082,
      )
      put(
        ball,
        ceramic,
        0xb3997a,
        x + i * 0.242 * s,
        y + s * 0.759,
        z + 0.073 * s,
        0.031 * s,
        0.059 * s,
        0.032 * s,
      )
    }
  }
  // A broken line of glazing in plan, with a real mullion at each return.
  function bar(
    x: number,
    X: number,
    z: number,
    Z: number,
    y: number,
    h: number,
    d: number,
    colour: number,
    mat: T.Material = bronze,
    shape: T.BufferGeometry = cube,
  ) {
    put(
      shape,
      mat,
      colour,
      (x + X) / 2,
      y,
      (z + Z) / 2,
      Math.hypot(X - x, Z - z),
      h,
      d,
      0,
      0,
      Math.atan2(z - Z, X - x),
    )
  }
  function acropole() {
    room(3.76, 3.73, 0x584b36)
    const xs = [-1.8, -1.237, -0.497, 0, 0.497, 1.237, 1.8],
      zs = [0.085, -0.319, -0.319, 0.085, -0.319, -0.319, 0.085]
    for (let j = 0; j < 6; j++) {
      const x = xs[j],
        X = xs[j + 1],
        z = zs[j],
        Z = zs[j + 1],
        door = j === 1 || j === 4
      const bottom = door ? 0.29 : 0.868
      bar(x, X, z, Z, (bottom + 2.31) / 2, 2.31 - bottom, 1, 0xffffff, m.glass.acropole.material, plane)
      bar(x, X, z, Z, 2.815, 0.976, 1, 0xffffff, m.paintedGlass, stained[j])
      if (!door) {
        bar(x, X, z, Z, 0.548, 0.641, 0.044, ivory, stucco)
        bar(x, X, z, Z, 0.87, 0.022, 0.052, gold, m.gold)
      } else {
        put(rod, bronze, black, X - 0.083, 1.35, z + 0.062, 0.013, 0.132, 0.013, 0, Math.PI / 2)
      }
      for (const y of [0.253, 2.32, 3.32]) {
        bar(x, X, z, Z, y, 0.066, 0.074, black)
        bar(x, X, z + 0.04, Z + 0.04, y, 0.009, 0.011, gold, m.gold)
      }
    }
    xs.forEach((x, j) => {
      put(cube, bronze, black, x, 1.809, zs[j], 0.063, 3.065, 0.084)
      put(cube, m.gold, gold, x, 1.809, zs[j] + 0.044, 0.008, 3.065, 0.012)
    })
    put(cube, opal, ivory, 0, 3.475, 0.007, 3.603, 0.215, 0.055)
    put(cube, bronze, black, 0, 3.342, -0.174, 3.62, 0.049, 0.593)
    put(cube, m.gold, gold, 0, 3.617, 0.017, 3.61, 0.032, 0.056)
    text('L ACROPOLE', 0, 3.49, 0.058, 3.07, 0.194, 0x211918)
    for (const i of both) {
      put(rod, m.gold, gold, i * 1.692, 3.495, 0.083, 0.008, 0.237, 0.008)
      put(ball, m.gold, gold, i * 1.692, 3.612, 0.083, 0.024, 0.024, 0.024)
      for (const y of [1.396, 1.665]) {
        put(cube, bronze, 0x584435, i * 1.508, y, -0.459, 0.52, 0.023, 0.366)
        if (y > 1.4)
          for (const k of both)
            put(rod, bronze, black, i * 1.508 + k * 0.239, 1.279, -0.586, 0.006, 0.813, 0.006)
      }
      put(cube, stone, ivory, i * 1.512, 0.522, -0.521, 0.53, 0.649, 0.474)
      figure(i * 1.56, 1.676, -0.426, 0.201, 0xeee5ce)
    }
    pot(-1.341, 0.87, -0.415, 0.084, 0.21, 0xe8dfc9)
    pot(-1.59, 0.87, -0.462, 0.072, 0.32, 0xad926e, true)
    figure(1.53, 0.872, -0.38, 0.233, 0x50382b)
    put(cube, stucco, ivory, 0, 0.54, -0.61, 0.96, 0.632, 0.589)
    put(cube, bronze, 0x291f1d, 0, 0.884, -0.467, 0.67, 0.061, 0.339)
    put(cube, bronze, black, 0, 1.011, -0.77, 0.246, 0.201, 0.21)
    figure(0.069, 0.914, -0.47, 0.283, 0xede7d9)
    pot(-0.281, 0.916, -0.422, 0.034, 0.187, ivory, true)
    pot(0.227, 0.916, -0.39, 0.062, 0.159, 0x344369)
    for (const i of both) put(cube, stone, ivory, i * 0.132, 0.905, -0.294, 0.074, 0.026, 0.006, -0.27)
  }
  function endShop(delza: boolean) {
    const width = delza ? delzaFrame.width : 2.96
    room(width, 4.25, delza ? 0x1d1b21 : 0x211511, delza ? 0x231f24 : undefined)
    if (delza) {
      // A45530. The dark upper pane continues behind the roundel. The
      // two upper hangers and lower clips wrap over the front of the rim.
      put(
        plane,
        m.glass.transom.material,
        0xffffff,
        0,
        delzaFrame.centre,
        delzaFrame.pane,
        width,
        delzaFrame.height,
        1,
      )
      put(cube, stucco, 0xbeb19f, 0, 3.99, 0.177, width, 0.248, 0.47)
      put(cube, bronze, 0x5e5243, 0, 3.834, 0.105, width, 0.07, 0.084)
      put(cube, m.gold, 0x958068, 0, 3.802, 0.153, width, 0.008, 0.021)
      // A45530. Keep the fittings, wires and rail in the same frame.
      const mount: Put = (geo, mat, tint, x, y, z, w, h, d, ...rotation) =>
        put(geo, mat, tint, x, y + delzaFrame.mount, z, w, h, d, ...rotation)
      for (const side of both)
        put(cube, bronze, 0x4d3c32, side * (width / 2 - 0.027), 3.18, 0.069, 0.054, 1.59, 0.047)
      mount(rod, m.gold, gold, 0, 3.882, 0.175, 0.018, width + 0.02, 0.018, 0, Math.PI / 2)
      mount(rod, m.enamel, 0xcec7c2, 0, 2.496, 0.132, 0.061, width, 0.061, 0, Math.PI / 2)
      for (let i = -13; i <= 13; i++)
        mount(rod, m.gold, gold, i * 0.117, 2.496, 0.132, 0.064, 0.032, 0.064, 0, Math.PI / 2)
      mount(drapery(), m.pleats, 0xffffff, 0, 0, 0, 1, 1, 1)
      function clip(points: number[][]) {
        const path = new T.CatmullRomCurve3(points.map(([y, z]) => new T.Vector3(0, y, z)))
        return new T.TubeGeometry(path, 24, 0.021, 12)
      }
      const hanger = clip([
        [3.733, 0.148],
        [3.902, 0.122],
        [3.94, 0.173],
        [3.923, 0.221],
        [3.7, 0.23],
        [3.659, 0.181],
      ])
      const ring = new T.TorusGeometry(0.037, 0.018, 12, 36).rotateY(Math.PI / 2)
      const hook = clip([
        [2.414, 0.116],
        [2.449, 0.191],
        [2.485, 0.221],
        [2.55, 0.22],
        [2.588, 0.181],
      ])
      for (const i of both) {
        for (const x of [0.369, 0.469, 1.304]) mount(ring, m.gold, gold, i * x, 3.875, 0.175, 1, 1.65, 1)
        mount(hanger, m.gold, gold, i * 0.419, 0, 0, 1, 1, 1)
        mount(hook, m.gold, gold, i * 0.349, 0.044, 0, 1, 1, 1)
      }
      // The rolled edge catches the sky at grazing angles.
      const rim = lathe(
        [
          [0, -0.038],
          [0.693, -0.038],
          [0.701, -0.036],
          [0.705, -0.032],
          [0.705, 0.022],
          [0.701, 0.027],
          [0.694, 0.029],
          [0, 0.029],
        ],
        128,
      )
      mount(rim, m.gold, 0xbca583, 0, 3.13, 0.17, 1, 1, 1, Math.PI / 2)
      const face = new T.CylinderGeometry(0.696, 0.696, 0.012, 128, 1, true)
      mount(face, m.enamel, 0xd8dce5, 0, 3.13, 0.199, 1, 1, 1, Math.PI / 2)
      const front = new T.RingGeometry(0, 0.696, 320, 100)
      const pos = front.attributes.position
      for (let j = 0; j < pos.count; j++) {
        const r = Math.hypot(pos.getX(j), pos.getY(j))
        pos.setZ(j, -0.0055 * T.MathUtils.smoothstep(r, 0.674, 0.696))
      }
      front.computeVertexNormals()
      mount(front, m.enamel, 0xd8dce5, 0, 3.13, 0.205, 1, 1, 1)
      const mark = delzaMark()
      mount(mark.rim, m.gold, gold, 0, 3.13, 0.206, 1, 1, 1)
      mount(mark.bars, m.inlay, 0x7b7371, 0, 3.13, 0.216, 1, 1, 1)
      for (const curve of mark.wires) mount(curve, m.gold, 0xffe6ae, 0, 3.13, 0.2035, 1, 1, 1)
      for (const [x, y] of mark.ends) mount(ball, m.gold, gold, x, 3.13 + y, 0.216, 0.014, 0.014, 0.01)
      delzaWindow(put, m)
    } else {
      put(plane, m.glass.lina.material, 0xffffff, 0, 1.38, -0.035, width - 0.05, 2.24, 1)
      put(cube, bronze, black, 0, 0.334, -0.048, width, 0.201, 0.1)
      for (const x of [-width / 2 + 0.045, -0.688, width / 2 - 0.045])
        put(cube, bronze, black, x, 1.29, 0, 0.057, 2.25, 0.063)
      for (const y of [0.411, 2.431, 3.984]) put(cube, bronze, black, 0, y, 0, width, 0.071, 0.083)
      put(cube, bronze, 0x8d7e69, 0, 3.2, -0.058, 2.945, 1.51, 0.079)
      for (const y of [2.673, 3.689])
        for (let j = -4; j <= 4; j++)
          put(
            cube,
            bronze,
            0x231e19,
            j * 0.31,
            y,
            0.004,
            0.052,
            0.655,
            0.037,
            0,
            (j % 2 ? 1 : -1) * 0.58,
          )
      put(cube, bronze, 0x332d25, 0, 3.129, 0.008, 2.838, 0.636, 0.08)
      text('LINA MOUTON', 0, 3.129, 0.054, 2.788, 0.588)
      figure(-1.18, 0.347, -0.31, 0.84, 0xd2c4aa)
      figure(-0.58, 0.364, -0.36, 1.056, 0x735144)
      figure(0.41, 0.38, -0.195, 0.829, 0xe7cfaf)
    }
  }
  return { text, room, figure, acropole, endShop }
}
