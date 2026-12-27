import * as T from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'

// ESEnd4, plot 39. Rol 753, 28 April 1925, gives the pale frame, the bar at
// 73% of its width, the name and the open view through to the river. A.P. 27
// repeats that division and adds the door and the riser. It also shows a short
// shade, which would hide the name. We show the open front of 753.
// Depths and colours are estimates. No photograph shows what stood in the room,
// so it is empty. See research/bridge-survey/dim.
const width = 4.9,
  head = 3.39,
  bar = width * 0.23,
  sill = 0.66
const pale = 0xe9e1d0,
  shadow = 0x9b9182,
  oak = 0x8a5c38,
  dark = 0x4a3a2e,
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
  for (const s of [-1, 1])
    box(right + s * (door / 2 - 0.035), 1.4, -0.036, 0.06, 2.2, 0.06, pale, m.bronze)
  box(bar + 0.15, 1.18, 0.05, 0.026, 0.42, 0.026, steel, m.bronze)
  for (const y of [1.02, 1.34]) box(bar + 0.15, y, 0.015, 0.022, 0.022, 0.07, steel, m.bronze)
  box(0, 0.055, 0.05, width, 0.11, 0.36, 0xbdb2a1)
  put(dimName, m.stone, 0xfffaf0, left, 2.9, -0.032, 1, 1, 1)

  // An empty room, dark at the back as in 753. Both flanks stay open between
  // the piers.
  box(-0.15, floor - 0.05, back / 2 - 0.05, 5.4, 0.1, depth, oak)
  for (let i = 0; i < 13; i++)
    box(-0.15, floor + 0.001, back / 2 - 0.05 + (i - 6) * 0.44, 5.38, 0.003, 0.008, 0x5f3f28)
  box(-0.15, head + 0.03, back / 2 - 0.05, 5.4, 0.06, depth, 0xe7dfcd)
  box(-0.15, head / 2, back, 5.4, head, 0.08, 0x776d5e)
  box(-0.15, 0.36, back + 0.055, 5.38, 0.3, 0.03, dark)
}

// The avenue and river lights share the low scallop outside. At 2.2 m from
// the front they look straight through the room.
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
