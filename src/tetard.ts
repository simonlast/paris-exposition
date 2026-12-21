import * as T from 'three'
import { Mold } from './geometry/mold.ts'
import { turned } from './turned.ts'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'

// MAD EALP 0 221. Keep the raster coordinates for the independent
// lettering, in the plane of the lintel. The small r e s stack reads
// top to bottom after F. There is no resolved acute accent on TETARD.
const unit = 1 / 583
const middle = 3.578
function sign() {
  const g = new Mold()
  const draw = (a: number[], r = 6.4) => {
    const p: [number, number, number][] = []
    for (let i = 0; i < a.length; i += 2) p.push([(a[i] - 1003) * unit, (455 - a[i + 1]) * unit, 0])
    g.line(p, r * unit, 4)
  }
  for (const x of [595, 821]) {
    draw([x - 44, 409, x + 44, 409])
    draw([x, 408, x, 508])
  }
  for (const x of [683, 1340]) {
    draw([x, 509, x, 409, x + 64, 409])
    draw([x, 445, x + 55, 445])
  }
  draw([683, 505, 758, 505])
  draw([876, 508, 921, 409, 971, 508])
  draw([889, 481, 958, 481])
  draw([
    1015, 508, 1015, 409, 1052, 409, 1068, 413, 1082, 423, 1091, 439, 1093, 452, 1089, 465, 1079, 476,
    1065, 481, 1015, 481,
  ])
  draw([1059, 480, 1068, 495, 1077, 503, 1088, 508, 1097, 507, 1104, 502], 5.3)
  draw([
    1151, 505, 1151, 409, 1180, 409, 1199, 414, 1216, 427, 1226, 445, 1227, 465, 1220, 482, 1208, 495,
    1187, 504, 1151, 505,
  ])
  draw([1424, 438, 1424, 404, 1427, 411, 1434, 405, 1442, 404, 1448, 409, 1447, 416, 1441, 416], 4)
  draw(
    [
      1448, 466, 1440, 469, 1431, 468, 1425, 461, 1425, 449, 1431, 441, 1440, 438, 1447, 444, 1448, 451,
      1425, 451,
    ],
    4,
  )
  draw(
    [1450, 472, 1446, 467, 1438, 473, 1442, 491, 1441, 499, 1434, 506, 1426, 505, 1424, 500, 1428, 496],
    4,
  )
  const geo = g.geometry()
  geo.name = 'TETARD Fres'
  return geo
}

// A symmetrical corner of the grille. Turn the wire section over to
// make each return. Positive determinants keep the original face order.
function scroll() {
  const g = new Mold()
  const p: [number, number, number][] = []
  function curl(
    x: number,
    y: number,
    max: number,
    start: number,
    end: number,
    n: number,
    shrink = false,
  ) {
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        a = start + (end - start) * t,
        r = (max - 6) * (shrink ? 1 - t : t) + 6
      p.push([(x + Math.cos(a) * r) * unit, (y + Math.sin(a) * r) * unit, 0])
    }
  }
  curl(754, 183, 77, 3.7 * Math.PI, -0.57 * Math.PI, 26)
  p.push([674 * unit, 124 * unit, 0], [596 * unit, 172 * unit, 0])
  curl(583, 225, 38, -0.74 * Math.PI, -3.82 * Math.PI, 16, true)
  g.line(p, 0.009, 4)
  return g.geometry()
}
function motif() {
  const g = new Mold()
  const p: [number, number, number][] = []
  for (let i = 0; i <= 8; i++) {
    const a = (i * Math.PI) / 4
    const r = i % 2 ? 0.79 : 1
    p.push([r * Math.cos(a), r * Math.sin(a), 0])
  }
  g.line(p, 0.104, 4)
  return g.geometry()
}

function roundel() {
  const g = new Mold()
  const p: [number, number, number][] = []
  for (let i = 0; i <= 32; i++) {
    const a = (i * Math.PI) / 16
    p.push([0.176 * Math.cos(a), 0.176 * Math.sin(a), 0])
  }
  g.line(p, 0.013, 4)
  return g.geometry()
}
const vessel = turned(
  'Tétard · silver',
  [
    [0, 0],
    [0.66, 0],
    [0.68, 0.06],
    [0.46, 0.106],
    [0.94, 0.25],
    [1, 0.414],
    [0.66, 0.704],
    [0.63, 0.908],
    [0.76, 0.971],
    [0.78, 1],
    [0.66, 1],
    [0.56, 0.925],
    [0, 0.82],
  ],
  10,
)

export const tetardDoor = { rear: -0.648, half: 0.419, h: 3.07, sill: 0.46 }

export function tetard(put: Put, m: Finishes, cube: T.BufferGeometry, plane: T.BufferGeometry) {
  const silver = 0xdad4c4,
    iron = 0x403d39,
    ash = 0x746a5d
  function bar(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c = iron,
    angle = 0,
    roll = 0,
  ) {
    put(cube, m.bronze, c, x, y, z, w, h, d, 0, roll, angle)
  }
  function rod(x: number, y: number, u: number, v: number, z: number, w: number, c = iron) {
    bar(
      (x + u) / 2,
      (y + v) / 2,
      z,
      Math.hypot(u - x, v - y) + w * 0.4,
      w,
      w,
      c,
      0,
      Math.atan2(v - y, u - x),
    )
  }
  // A shallow octagon crosses both scroll fields. Its central rail
  // supports raised strokes and rows of lighter punched metal at each end.
  put(cube, m.stone, 0x584d46, 0, middle, -0.087, 2.916, 1.04, 0.15)
  for (const s of [-1, 1]) {
    bar(s * 1.432, middle, 0.001, 0.056, 1.037, 0.066)
    bar(0, middle + s * 0.489, 0.001, 2.865, 0.046, 0.066)
    bar(0, middle + s * 0.098, 0.027, 2.858, 0.014, 0.027)
    bar(0, middle + s * 0.37, 0.012, 1.02, 0.019, 0.047, silver)
    for (const x of [-0.42, 0.42]) bar(x, middle + s * 0.414, 0.022, 0.052, 0.104, 0.054, silver)
  }
  put(cube, m.stone, 0xdbd4c7, 0, middle, -0.008, 2.814, 0.962, 0.012)
  const plate = new T.ShapeGeometry(
    new T.Shape(
      [
        [-0.87, -0.15],
        [-0.503, -0.37],
        [0.503, -0.37],
        [0.87, -0.15],
        [0.87, 0.15],
        [0.503, 0.37],
        [-0.503, 0.37],
        [-0.87, 0.15],
      ].map(([x, y]) => new T.Vector2(x, y)),
    ),
  )
  plate.deleteAttribute('uv')
  put(plate, m.stone, 0x6e6051, 0, middle, 0.003, 1, 1, 1)
  bar(0, middle, 0.007, 1.785, 0.19, 0.023, 0x554b42)
  put(sign(), m.stone, 0xfff8e1, 0, middle, 0.0245, 1, 1, 1)
  const quarter = scroll(),
    flower = motif()
  for (const side of [-1, 1]) {
    bar(side * 0.87, middle, 0.016, 0.021, 0.307, 0.042)
    bar(side * 1.008, middle, 0.012, 0.037, 0.186, 0.035)
    bar(side * 1.194, middle, 0.001, 0.352, 0.18, 0.014, iron)
    for (const s of [-1, 1]) {
      const y = middle + s * 0.15
      rod(side * 0.503, middle + s * 0.37, side * 0.87, y, 0.009, 0.024)
      put(
        quarter,
        m.bronze,
        iron,
        0,
        middle,
        0.014,
        1,
        1,
        1,
        s < 0 ? Math.PI : 0,
        0,
        side < 0 ? Math.PI : 0,
      )
      for (const [x, h] of [
        [0.832, 0.147],
        [0.938, 0.165],
        [1.046, 0.167],
        [1.148, 0.167],
        [1.264, 0.161],
        [1.346, 0.16],
        [0.766, 0.391],
        [0.889, 0.4],
        [1.012, 0.4],
        [1.121, 0.4],
      ]) {
        put(flower, m.bronze, ash, x * side, middle + h * s, 0.002, 0.052, 0.052, 0.052)
      }
    }
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1])
        put(
          flower,
          m.ceramic,
          silver,
          side * (1.056 + 0.062 * i),
          middle + 0.043 * s,
          0.005,
          0.032,
          0.039,
          0.085,
        )
  }
  // Five distinct lights, a recessed door and actual shelves under
  // silverware. The plate ends before the foot, restore simple lower tiers.
  const { rear, half: door, h, sill } = tetardDoor
  const wing = 0.96,
    outer = 1.45
  function pane(x: number, z: number, u: number, v: number, material: T.Material = m.secondaryGlass) {
    const span = Math.hypot(x - u, z - v),
      a = Math.atan2(z - v, u - x)
    put(plane, material, 0xffffff, (x + u) / 2, (h + sill) / 2, (z + v) / 2, span, h - sill, 1, 0, 0, a)
    for (const y of [sill, h]) bar((x + u) / 2, y, (z + v) / 2, span, 0.038, 0.056, ash, a)
    if (z !== v) bar((x + u) / 2, 2.71, (z + v) / 2, span, 0.038, 0.056, ash, a)
    bar((x + u) / 2, 0.345, (z + v) / 2, span, 0.23, 0.052, iron, a)
  }
  const ring = roundel()
  put(cube, m.stone, 0xc1ad98, 0, 3.086, -0.794, 2.914, 0.046, 1.534)
  pane(-door, rear, door, rear, m.glass.tetard.material)
  for (const side of [-1, 1]) {
    const x = side * wing
    if (side > 0) {
      pane(door, rear, wing, -0.01)
      pane(wing, -0.01, outer, -0.01)
    } else {
      pane(-outer, -0.01, -wing, -0.01)
      pane(-wing, -0.01, -door, rear)
    }
    for (const [u, v] of [
      [door, rear],
      [wing, -0.01],
      [outer, -0.01],
    ])
      bar(side * u, 1.644, v, 0.051, 2.84, 0.075)
    // Rear posts carry the shelves just inside the glass returns.
    for (const top of [0.79, 1.45, 2.105]) {
      bar(x, top - 0.021, -1.079, 0.968, 0.042, 0.965, ash)
      for (const [i, r] of [0.086, 0.057, 0.089, 0.065].entries()) {
        const u = side * (0.631 + 0.21 * i)
        const y = [0.252, 0.389, 0.22, 0.329][(i + Math.round(3 * top) + (side < 0 ? 1 : 0)) % 4]
        put(vessel, m.bronze, i !== 2 ? 0xe4dfdc : 0xc8b899, u, top, -0.756 + (i % 2) * 0.02, r, y, r)
      }
    }
    put(cube, m.stone, 0x655141, side * 0.956, 0.489, -1.075, 0.958, 0.518, 0.95)
    bar(side * 0.49, 1.64, -1.51, 0.052, 2.82, 0.1)
    for (let i = 0; i < 6; i++)
      bar(side * (1.025 + i * 0.069), 3.015, 0.003, 0.033, 0.099, 0.034, silver)
    rod(side * 1.014, 2.99, side * 1.205, 2.956, 0.016, 0.014, silver)
    rod(side * 1.205, 2.956, side * 1.414, 2.99, 0.016, 0.014, silver)
    rod(side * 0.117, 3.029, side * 0.358, 2.764, rear + 0.025, 0.022, silver)
    rod(side * 0.358, 2.764, side * 0.358, 2.68, rear + 0.025, 0.022, silver)
    rod(side * 0.358, 2.68, side * 0.13, 2.417, rear + 0.025, 0.022, silver)
    rod(side * 0.126, 2.418, side * 0.337, 2.461, rear + 0.03, 0.017, ash)
    rod(side * 0.337, 2.461, side * 0.365, 2.443, rear + 0.03, 0.017, ash)
    bar(side * 0.348, 2.439, rear + 0.01, 0.017, 0.017, 0.046, iron)
    bar(side * 0.192, 2.153, rear + 0.026, 0.04, 0.124, 0.057, silver)
  }
  bar(0, 3.028, rear + 0.012, 0.255, 0.022, 0.029, iron)
  bar(0, 2.392, rear + 0.016, 0.478, 0.045, 0.038, ash)
  bar(0, 2.354, rear + 0.015, 0.158, 0.045, 0.033, silver)
  bar(0, 2.746, rear + 0.015, 0.137, 0.137, 0.035, iron, 0, Math.PI / 4)
  bar(0, 2.746, rear + 0.038, 0.074, 0.027, 0.013, silver)
  bar(0, 2.764, rear + 0.04, 0.041, 0.012, 0.018, silver)
  bar(0, 2.732, rear + 0.04, 0.044, 0.011, 0.018, silver)
  for (const i of [-1, 1]) rod(i * 0.031, 2.746, i * 0.052, 2.756, rear + 0.038, 0.009, silver)
  put(ring, m.bronze, silver, 0, 2.169, rear + 0.021, 1, 1, 1)
}
