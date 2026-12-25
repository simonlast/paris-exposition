import * as T from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import { alexandreBow, alexandreCase, alexandreDoor, alexandreHeights as at } from './alexandrePlan.ts'

const both = [-1, 1]
const front = -0.08,
  opening = 1.515,
  soffit = 3.075

// A pilaster of four shallow convex flutes, seen from the road.
function flutes(width: number, height: number, bulge: number, scallop = 0) {
  const n = 4,
    m = 8
  const p: number[] = [],
    uv: number[] = [],
    index: number[] = []
  for (let i = 0; i < n; i++)
    for (let j = 0; j <= m; j++) {
      const t = j / m,
        x = ((i + t) / n - 0.5) * width,
        z = bulge * Math.sin(Math.PI * t) ** 0.75
      const low = scallop * (1 - Math.sqrt(1 - (2 * t - 1) ** 2))
      // Face, then the thickness of its lower edge back to the wall.
      p.push(x, height, z, x, low, z, x, low, z, x, low, -0.02)
      uv.push(x, height, x, low, x, low, x, low - 0.02)
      if (j === m) continue
      const a = (i * (m + 1) + j) * 4
      index.push(a + 1, a + 5, a, a + 5, a + 4, a, a + 3, a + 7, a + 2, a + 7, a + 6, a + 2)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  g.name = 'Alexandre · fluted pilaster'
  return g
}
const width = 0.264
const shaft = flutes(width, 1.97, 0.016),
  collar = flutes(width + 0.006, 0.9, 0.02, 0.026),
  cap = flutes(width + 0.012, 0.5, 0.024, 0.02)

export function alexandre(put: Put, m: Finishes, cube: T.BufferGeometry, plane: T.BufferGeometry) {
  const { stucco, stone, bronze } = m
  const plaster = 0xe3d8c4
  // The plaster frame and its stepped shoulders. Maciet 309-20-39.
  put(cube, stucco, plaster, 0, (soffit + 3.72) / 2, front - 0.1, 3.93, 3.72 - soffit, 0.2)
  for (const s of both) {
    const x = s * (opening + width / 2)
    put(
      cube,
      stucco,
      plaster,
      s * (opening + 0.225),
      (soffit + 0.2) / 2,
      front - 0.15,
      0.45,
      soffit - 0.2,
      0.26,
    )
    put(shaft, stucco, plaster, x, 0.36, front - 0.012, 1, 1, 1)
    put(collar, stucco, plaster, x, 2.31, front - 0.006, 1, 1, 1)
    put(cap, stucco, plaster, x, 2.708, front, 1, 1, 1)
    put(cube, stucco, plaster, s * (opening + 0.151), 3.29, front - 0.045, 0.302, 0.22, 0.1)
    put(cube, stucco, plaster, s * (opening + 0.076), 3.44, front - 0.047, 0.152, 0.1, 0.1)
    put(cube, stone, 0x2c2928, s * (opening + 0.14), 0.21, front - 0.05, 0.284, 0.3, 0.12)
    // The reveal slopes back to the ironwork.
    put(
      cube,
      stucco,
      0x8d8272,
      s * (opening - 0.012),
      soffit / 2 + 0.03,
      -0.17,
      0.02,
      soffit - 0.06,
      0.2,
    )
  }
  put(cube, stucco, 0x8d8272, 0, soffit - 0.004, -0.29, 2 * opening, 0.02, 0.46)
  put(
    cube,
    bronze,
    0x2a2420,
    0,
    (soffit + at.head) / 2 - 0.004,
    alexandreDoor.z - 0.04,
    2 * opening,
    0.09,
    0.05,
  )
  // Threshold in the V between the cases. EALP 0 222 shows it bare, level with
  // the foot of the iron, so that the marble and the kicking plate stand whole.
  put(cube, stone, 0xb9ae9c, 0, at.step / 2, -0.24, 2 * opening, at.step, 0.4)
  const pane = (a: [number, number], b: [number, number], low: number, high: number, s: number) =>
    put(
      plane,
      m.secondaryGlass,
      0xffffff,
      (s * (a[0] + b[0])) / 2,
      (low + high) / 2,
      (a[1] + b[1]) / 2 - 0.012,
      Math.hypot(b[0] - a[0], b[1] - a[1]) - 0.01,
      high - low,
      1,
      0,
      0,
      -s * Math.atan2(b[1] - a[1], b[0] - a[0]),
    )
  for (const s of both) {
    const [a, b] = alexandreCase
    pane(a, b, at.foot, at.band - 0.03, s)
    pane(a, b, at.bow, at.head, s)
    for (let i = 1; i < alexandreBow.length; i++)
      pane(alexandreBow[i - 1], alexandreBow[i], at.sill, at.bow, s)
  }
  const { half, z, lintel } = alexandreDoor
  const flat = (low: number, high: number) => pane([-half, z], [half, z], low, high, 1)
  flat(at.foot, lintel)
  flat(lintel, at.head)
  // Iron, shades, gloves, bags and the room, tools/storefront/alexandre.mjs
  for (const { geometry, material } of m.alexandre) put(geometry, material, 0xffffff, 0, 0, 0, 6, 6, 6)
}
