import * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { Mold } from './geometry/mold.ts'
import { turned } from './turned.ts'

// ESEnd4, plot 39. Rol 753, 28 April 1925, gives the pale frame, the bar at
// 73% of its width, the name and the open view through to the river. A.P. 27
// repeats that division and adds the door, the riser and the short shade.
// Depths, furniture and colours are estimates. See research/bridge-survey/dim.
const width = 4.9,
  head = 3.39,
  bar = width * 0.23,
  sill = 0.66
const pale = 0xe9e1d0,
  shadow = 0x9b9182,
  oak = 0x8a5c38,
  walnut = 0x563624,
  steel = 0x8f8a80
// One room runs from the front to the partition with 37 (Z 54.24 on Plan V)
// and is glazed on both flanks. The gallery core stops above its ceiling.
export const dimRoom = { z: 55.93, half: 1.805, back: -5.84, depth: 5.8 }

// D, i and M, 860 by 325 mm. The i keeps its separate bright dot.
export const dimName = (() => {
  const shapes: T.Shape[] = []
  const d = new T.Shape()
  d.moveTo(0, 0)
  d.lineTo(0.13, 0)
  d.absarc(0.13, 0.1625, 0.1625, -Math.PI / 2, Math.PI / 2)
  d.lineTo(0, 0.325)
  d.closePath()
  const bowl = new T.Path()
  bowl.moveTo(0.075, 0.07)
  bowl.lineTo(0.075, 0.255)
  bowl.lineTo(0.13, 0.255)
  bowl.absarc(0.13, 0.1625, 0.0925, Math.PI / 2, -Math.PI / 2, true)
  bowl.closePath()
  d.holes.push(bowl)
  shapes.push(d)
  for (const [y, t] of [
    [0, 0.215],
    [0.25, 0.325],
  ])
    shapes.push(
      new T.Shape([
        new T.Vector2(0.373, y),
        new T.Vector2(0.45, y),
        new T.Vector2(0.45, t),
        new T.Vector2(0.373, t),
      ]),
    )
  shapes.push(
    new T.Shape(
      [
        [0.53, 0],
        [0.603, 0],
        [0.603, 0.205],
        [0.695, 0.09],
        [0.787, 0.205],
        [0.787, 0],
        [0.86, 0],
        [0.86, 0.325],
        [0.795, 0.325],
        [0.695, 0.195],
        [0.595, 0.325],
        [0.53, 0.325],
      ].map(([x, y]) => new T.Vector2(x, y)),
    ),
  )
  const g = new T.ExtrudeGeometry(shapes, { depth: 0.022, bevelEnabled: false, curveSegments: 14 })
  g.translate(-0.43, 0, 0)
  g.name = 'DIM'
  return g
})()

const drop = 0.8,
  reach = 1.05
const canvas = (() => {
  const g = new T.PlaneGeometry(width - 0.12, 1, 24, 8)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      t = 0.5 - p.getY(i)
    const slack = (0.02 + 0.022 * Math.cos((Math.PI * x) / width)) * Math.sin(Math.PI * t)
    p.setXYZ(i, x, -drop * t - slack, reach * t)
  }
  g.computeVertexNormals()
  g.name = 'DIM · shade'
  return g
})()

export function dimShade(put: Put, m: Finishes, cube: T.BufferGeometry, rod: T.BufferGeometry) {
  const top = 3.44,
    back = 0.1,
    metal = 0x514534,
    pivot = 2.52
  put(canvas, m.awning, 0xe9dfc6, 0, top, back, 1, 1, 1)
  // The hem turns down in a narrow vertical strip.
  put(cube, m.stone, 0xd9ccb0, 0, top - drop - 0.045, back + reach, width - 0.12, 0.1, 0.012)
  for (const [y, z] of [
    [top, back],
    [top - drop, back + reach],
  ])
    put(rod, m.bronze, metal, 0, y, z, 0.022, width - 0.08, 0.022, 0, Math.PI / 2)
  const span = Math.hypot(reach, top - drop - pivot)
  for (const s of [-1, 1]) {
    const x = s * (width / 2 - 0.09)
    for (const y of [top, pivot]) put(cube, m.bronze, metal, x, y, 0.045, 0.07, 0.11, 0.14)
    put(
      rod,
      m.bronze,
      metal,
      x,
      (pivot + top - drop) / 2,
      back + reach / 2,
      0.012,
      span,
      0.012,
      Math.atan2(reach, top - drop - pivot),
    )
  }
}

// A tub chair: one bent shell on a square seat, open at the front.
const shell = (() => {
  const g = new Mold()
  const n = 20
  const at = (i: number, r: number, y: number) => {
    const a = Math.PI * (-0.12 + (1.24 * i) / n)
    return new T.Vector3(r * Math.cos(a), y, -r * Math.sin(a))
  }
  // The rail falls from the back to the two arms.
  const rail = (i: number) => 0.6 + 0.2 * Math.sin((Math.PI * i) / n) ** 1.5
  const [a, b] = [0.335, 0.4]
  g.span(n, (i) => [at(i, b, 0.2), at(i, b, rail(i))])
  g.span(n, (i) => [at(i, b, rail(i)), at(i, a, rail(i))])
  g.span(n, (i) => [at(i, a, rail(i)), at(i, a, 0.2)])
  for (const i of [0, n]) g.span(1, (j) => [at(i, j ? b : a, 0.2), at(i, j ? b : a, rail(i))], i === n)
  const s = g.geometry()
  s.name = 'DIM · chair'
  return s
})()
const disc = turned(
  'DIM · disc',
  [
    [0, 0],
    [0.985, 0],
    [1, 0.3],
    [0.985, 1],
    [0, 1],
  ],
  28,
)
const vase = turned(
  'DIM · vase',
  [
    [0, 0],
    [0.52, 0],
    [0.86, 0.22],
    [1, 0.5],
    [0.88, 0.76],
    [0.5, 0.92],
    [0.56, 1],
    [0.46, 1],
    [0.4, 0.93],
    [0, 0.9],
  ],
  18,
)
const lampshade = turned(
  'DIM · lampshade',
  [
    [0, 0],
    [1, 0],
    [0.62, 1],
    [0, 1],
  ],
  20,
)

export function dimWindow(put: Put, m: Finishes, cube: T.BufferGeometry, plane: T.BufferGeometry) {
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    mat: T.Material = m.stone,
    ry = 0,
  ) => put(cube, mat, c, x, y, z, w, h, d, 0, 0, ry)
  const floor = 0.21,
    { back, depth } = dimRoom
  // A.P. 27 shows a dark set-back strip between the front and each pier.
  for (const s of [-1, 1]) box(s * 2.602, head / 2, -0.36, 0.306, head, 0.5, 0xc9bda9, m.stucco)
  // Pale frame, bar and door, with the riser under the wide case only.
  const edge = width / 2
  for (const x of [-edge + 0.035, bar, edge - 0.035])
    box(x, head / 2, -0.035, 0.07, head, 0.11, pale, m.bronze)
  box(0, head - 0.035, -0.035, width, 0.07, 0.112, pale, m.bronze)
  const left = (-edge + bar) / 2,
    span = bar + edge - 0.07
  box(left, sill / 2, -0.055, span, sill, 0.13, 0xd8ccb6, m.stucco)
  box(left, sill + 0.02, -0.02, span, 0.045, 0.2, pale)
  put(plane, m.secondaryGlass, 0xffffff, left, (sill + head) / 2, -0.035, span, head - sill, 1)
  const right = (bar + edge) / 2,
    door = edge - bar - 0.07
  put(plane, m.secondaryGlass, 0xffffff, right, (head + 0.3) / 2, -0.04, door, head - 0.3, 1)
  box(right, 0.2, -0.04, door, 0.26, 0.055, pale, m.bronze)
  box(right, 2.5, -0.036, door, 0.05, 0.062, pale, m.bronze)
  for (const s of [-1, 1])
    box(right + s * (door / 2 - 0.035), 1.4, -0.036, 0.06, 2.2, 0.06, pale, m.bronze)
  box(bar + 0.15, 1.18, 0.05, 0.026, 0.42, 0.026, steel, m.bronze)
  for (const y of [1.02, 1.34]) box(bar + 0.15, y, 0.015, 0.022, 0.022, 0.07, steel, m.bronze)
  box(0, 0.055, 0.05, width, 0.11, 0.36, 0xbdb2a1)
  put(dimName, m.stone, 0xfffaf0, left, 2.9, -0.032, 1, 1, 1)

  // Room. Leave both flanks open between the piers.
  box(-0.15, floor - 0.05, back / 2 - 0.05, 5.4, 0.1, depth, oak)
  for (let i = 0; i < 13; i++)
    box(-0.15, floor + 0.001, back / 2 - 0.05 + (i - 6) * 0.44, 5.38, 0.003, 0.008, 0x5f3f28)
  box(-0.15, head + 0.03, back / 2 - 0.05, 5.4, 0.06, depth, 0xe7dfcd)
  box(-0.15, head / 2, back, 5.4, head, 0.08, 0xcbbf9f)
  box(-0.15, 0.36, back + 0.055, 5.38, 0.3, 0.03, walnut)
  // A narrow gilt fillet divides the paper from the frieze.
  box(-0.15, 2.86, back + 0.05, 5.38, 0.026, 0.02, 0xb8975a, m.bronze)

  // Carpet, a round table with two chairs, a cabinet and a standing lamp.
  const rug = { x: -0.62, z: -2.5 }
  put(disc, m.stone, 0x374a52, rug.x, floor, rug.z, 1.42, 0.016, 1.42)
  put(disc, m.stone, 0xc6ad82, rug.x, floor + 0.004, rug.z, 1.18, 0.016, 1.18)
  put(disc, m.stone, 0x87483a, rug.x, floor + 0.008, rug.z, 0.86, 0.016, 0.86)
  const y = floor + 0.024
  put(disc, m.stone, walnut, rug.x, y, rug.z, 0.27, 0.05, 0.27)
  put(disc, m.stone, walnut, rug.x, y + 0.05, rug.z, 0.09, 0.56, 0.09)
  put(disc, m.stone, oak, rug.x, y + 0.61, rug.z, 0.47, 0.045, 0.47)
  put(vase, m.stone, 0x9fb8ae, rug.x - 0.06, y + 0.655, rug.z, 0.125, 0.3, 0.125)
  for (const [x, z, a, c] of [
    [-1.62, -2.36, 1.35, 0xb98d55],
    [0.4, -2.72, -1.45, 0x6f8580],
  ]) {
    const seat = floor + 0.016
    put(shell, m.stone, walnut, x, seat, z, 1, 1, 1, 0, 0, a)
    box(x, seat + 0.3, z, 0.53, 0.2, 0.56, c, m.stone, a)
    box(x, seat + 0.42, z, 0.5, 0.06, 0.52, c, m.stone, a)
    for (const u of [-0.24, 0.24])
      for (const v of [-0.24, 0.24])
        box(
          x + u * Math.cos(a) + v * Math.sin(a),
          seat + 0.105,
          z + v * Math.cos(a) - u * Math.sin(a),
          0.045,
          0.21,
          0.045,
          walnut,
          m.stone,
          a,
        )
  }
  // Two-door cabinet below a round mirror.
  const cz = back + 0.32
  box(-0.7, floor + 0.05, cz, 1.62, 0.1, 0.4, 0x2d211c)
  box(-0.7, floor + 0.52, cz, 1.74, 0.84, 0.47, oak)
  box(-0.7, floor + 0.955, cz, 1.8, 0.035, 0.5, walnut)
  for (const s of [-1, 1]) {
    box(-0.7 + s * 0.425, floor + 0.52, cz + 0.238, 0.8, 0.74, 0.012, 0xa2713f)
    put(
      disc,
      m.bronze,
      0xe6dfca,
      -0.7 + s * 0.09,
      floor + 0.55,
      cz + 0.243,
      0.05,
      0.014,
      0.05,
      Math.PI / 2,
    )
  }
  put(disc, m.bronze, 0xa9854b, -0.7, 2.06, back + 0.045, 0.48, 0.03, 0.48, Math.PI / 2)
  put(disc, m.bronze, 0xd4dcdb, -0.7, 2.06, back + 0.06, 0.44, 0.022, 0.44, Math.PI / 2)
  put(vase, m.stone, 0x35525c, -1.22, floor + 0.972, cz, 0.12, 0.34, 0.12)
  put(vase, m.stone, 0xe0cfa9, -0.2, floor + 0.972, cz, 0.15, 0.22, 0.15)
  const lx = 1.35,
    lz = back + 0.62
  put(disc, m.bronze, 0x584632, lx, floor, lz, 0.17, 0.035, 0.17)
  put(disc, m.bronze, 0x8a7046, lx, floor + 0.03, lz, 0.018, 1.36, 0.018)
  put(lampshade, m.opal, 0xfff0cf, lx, floor + 1.35, lz, 0.29, 0.31, 0.29)
}

// The avenue and river lights share the low scallop outside. At 2.2 m from
// the front they look straight through the room above the furniture.
export function dimSide(
  put: Put,
  m: Finishes,
  cube: T.BufferGeometry,
  plane: T.BufferGeometry,
  dir: number,
  span: number,
) {
  const top = 3.31,
    base = 0.46
  put(cube, m.stucco, 0xd8ccb6, 0, base / 2 - 0.02, -0.16, span, base + 0.04, 0.3)
  put(cube, m.stone, pale, 0, base + 0.02, -0.12, span, 0.045, 0.42)
  for (const x of [-span / 2 + 0.04, dir * 0.55, span / 2 - 0.04])
    put(cube, m.bronze, pale, x, (base + top) / 2, -0.05, 0.075, top - base, 0.1)
  put(cube, m.bronze, pale, 0, top - 0.035, -0.05, span, 0.07, 0.102)
  put(plane, m.secondaryGlass, 0xffffff, 0, (base + top) / 2, -0.05, span, top - base, 1)
}
