import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, relief, both } from '../../kit/kit.ts'
import { seatedCat } from './blueCat.ts'
import { ball } from '../../plants/gardens.ts'

// The deck of the blue barge Amours in A45420S. The plate shows it from the
// bridge, crowded with slatted armchairs in blue, rust, ochre and pale green,
// with three risers to a higher end, wire screens on the river side, clipped
// balls in white tubs and thin plants along the rim. Positions were read off
// the plate through its solved camera. The boat lies about 0.6 m lower there
// than in the scene, so the reading allows for that. Places hidden behind
// other chairs are estimates.

// Feet of the three risers, and how far each one lifts the floor.
export const risers = [-6.3, -7.05, -7.85]
const riser = 0.15
export const stage = risers.length * riser
const floor = (x: number) => riser * risers.filter((edge) => x < edge).length

const cream = 0xe3dfd6
const blue = 0x606987,
  navy = 0x475066,
  rust = 0x85543f,
  ochre = 0xaa8c58,
  green = 0xa3ad9f,
  pale = 0xd6d3c4

// Bars between two points, joined to one shape. Ends that are buried in
// another bar keep their faces, because the joints show from close by.
function bars(name: string, feet: number[][], list: number[][]) {
  const up = new T.Vector3(0, 1, 0)
  const g = mergeGeometries(
    list.map(([x, y, z, X, Y, Z, w, d]) => {
      const a = new T.Vector3(x, y, z),
        b = new T.Vector3(X, Y, Z)
      const along = b.clone().sub(a)
      const turn = new T.Quaternion().setFromUnitVectors(up, along.clone().normalize())
      return new T.BoxGeometry(w, along.length(), d)
        .applyQuaternion(turn)
        .translate((x + X) / 2, (y + Y) / 2, (z + Z) / 2)
    }),
  )
  g.name = name
  g.userData.feet = feet
  return g
}

// Plate x700–840 y440–600 and x350–490 y560–740 of the enlarged deck. A deep
// armchair with a slatted seat and a slightly bowed slatted back, flat arms on
// the front legs, and curved braces that cross low between the legs.
function armchair() {
  const list: number[][] = []
  const half = 0.27
  const lean = (y: number) => 0.2 + Math.max(0, y - 0.4) * 0.2
  for (const s of both) {
    list.push([0.23, 0, s * half, lean(0.4), 0.4, s * half, 0.034, 0.03])
    list.push([lean(0.4), 0.4, s * half, lean(0.96), 0.96, s * half, 0.034, 0.03])
    list.push([-0.25, 0, s * half, -0.24, 0.64, s * half, 0.034, 0.03])
    list.push([-0.28, 0.65, s * half, lean(0.65), 0.65, s * half, 0.022, 0.052])
    list.push([-0.24, 0.385, s * half, 0.2, 0.385, s * half, 0.04, 0.026])
    // Bent brace, foot to seat rail and down again.
    const arch = [0, 1, 2, 3, 4, 5].map((i) => {
      const t = i / 5
      return [-0.24 + 0.46 * t, 0.12 + 0.2 * Math.sin(Math.PI * t)]
    })
    for (let i = 1; i < arch.length; i++)
      list.push([
        arch[i - 1][0],
        arch[i - 1][1],
        s * half,
        arch[i][0],
        arch[i][1],
        s * half,
        0.02,
        0.018,
      ])
  }
  for (const x of [-0.24, 0.21]) list.push([x, 0.385, -half, x, 0.385, half, 0.026, 0.04])
  // The braces cross on the underside.
  for (const s of both) list.push([-0.24, 0.15, s * half, 0.22, 0.15, -s * half, 0.018, 0.02])
  for (let i = 0; i < 7; i++) {
    const x = -0.225 + i * 0.068
    list.push([x, 0.41 - 0.004 * i, -half, x, 0.41 - 0.004 * i, half, 0.05, 0.014])
  }
  // The rails of the back bow away from the sitter.
  for (let i = 0; i < 8; i++) {
    const y = 0.5 + i * 0.062,
      x = lean(y),
      bow = 0.028
    for (const [a, b] of [
      [-1, -0.36],
      [-0.36, 0.36],
      [0.36, 1],
    ])
      list.push([x + bow * (1 - a * a), y, a * half, x + bow * (1 - b * b), y, b * half, 0.034, 0.012])
  }
  return bars(
    'Poiret armchair',
    [-1, 1].flatMap((s) => [
      [0.23, 0, s * half],
      [-0.25, 0, s * half],
    ]),
    list,
  )
}

// Pale tables with thin legs and crossed stays, x500–590 y480–600.
function table() {
  const list: number[][] = []
  const top = new T.Shape()
  const r = 0.34,
    c = 0.09
  top.moveTo(-r + c, -r)
  for (const [x, y, a] of [
    [r - c, -r + c, -0.5],
    [r - c, r - c, 0],
    [-r + c, r - c, 0.5],
    [-r + c, -r + c, 1],
  ])
    top.absarc(x, y, c, a * Math.PI, (a + 0.5) * Math.PI, false)
  const feet: number[][] = []
  for (const x of both)
    for (const z of both) {
      feet.push([x * 0.27, 0, z * 0.27])
      list.push([x * 0.27, 0, z * 0.27, x * 0.24, 0.7, z * 0.24, 0.03, 0.03])
    }
  for (const s of both) {
    list.push([-0.26, 0.2, s * 0.26, 0.26, 0.2, -s * 0.26, 0.018, 0.018])
    list.push([-0.24, 0.67, s * 0.24, 0.24, 0.67, s * 0.24, 0.02, 0.05])
    list.push([s * 0.24, 0.67, -0.24, s * 0.24, 0.67, 0.24, 0.05, 0.02])
  }
  const g = mergeGeometries([
    bars('', [], list).toNonIndexed(),
    new T.ExtrudeGeometry(top, { depth: 0.026, bevelEnabled: false, curveSegments: 3 })
      .rotateX(-Math.PI / 2)
      .translate(0, 0.695, 0),
  ])
  g.name = 'Poiret table'
  g.userData.feet = feet
  return g
}

// Folding tables of the upper end, x860–1040 y250–340, whose green tops and
// crossed wire legs overlap.
function folding() {
  const list: number[][] = []
  for (const z of both)
    for (const s of both) list.push([-0.27 * s, 0, z * 0.22, 0.27 * s, 0.7, z * 0.22, 0.016, 0.012])
  for (const s of both) list.push([s * 0.27, 0.01, -0.22, s * 0.27, 0.01, 0.22, 0.014, 0.014])
  for (let i = 0; i < 7; i++) {
    const x = -0.3 + i * 0.1
    list.push([x, 0.71, -0.3, x, 0.71, 0.3, 0.086, 0.014])
  }
  return bars(
    'Poiret folding table',
    [-1, 1].flatMap((s) => [
      [s * 0.27, 0, -0.22],
      [s * 0.27, 0, 0.22],
    ]),
    list,
  )
}

type Seat = [x: number, z: number, back: number, paint: number]
// `back` is the bearing of the chair's back, in degrees from the stern-ward
// axis toward the quay. Boat metres, +x to the bridge and +z to the quay.
const seats: Seat[] = [
  // Close to the top step, and between the tables behind it.
  [4.55, 0.62, 12, blue],
  [4.46, -0.42, 40, blue],
  [3.98, -1.3, 165, blue],
  [2.42, 0.28, 95, blue],
  [0.62, -0.42, -80, blue],
  [-0.18, 0.3, 172, blue],
  [-2.05, 0.02, -100, navy],
  [-2.9, -0.35, 15, blue],
  [-4.62, 0.62, -75, blue],
  [-5.52, -0.25, 35, blue],
  // Around the head of the stair and along the quay rail.
  [4.2, 1.35, 8, blue],
  [3.42, 0.55, -78, navy],
  [2.68, 1.32, 172, blue],
  [3.5, 1.98, 88, blue],
  [1.92, 1.02, 14, blue],
  [1.2, 0.36, -95, navy],
  [0.46, 1.3, 190, blue],
  [1.16, 1.96, 100, blue],
  [-0.4, 1.12, 5, blue],
  [-1.38, 0.11, -70, rust],
  [-1.94, 1.05, 168, blue],
  [-1.2, 1.88, 82, navy],
  [-2.5, 1.72, 60, blue],
  [-3.02, 0.95, 20, blue],
  [-3.75, 0.1, -88, blue],
  [-3.72, 1.86, 96, navy],
  [-4.55, 1.68, 80, blue],
  [-4.81, -0.25, -120, ochre],
  [-5.35, 0.75, 176, blue],
  [-5.75, 1.6, 140, blue],
  // The river side.
  [3.18, -0.62, 24, navy],
  [1.72, -0.86, 186, blue],
  [2.5, -1.66, -96, blue],
  [-0.83, -1.62, -38, blue],
  [-3.6, -1.1, 30, rust],
  [-4.5, -1.55, 205, rust],
  // Two stand on the risers.
  [-6.68, -0.55, -160, green],
  [-7.46, -1.3, -172, blue],
  // The upper end.
  [-10.1, -1.7, -30, blue],
  [-11.6, -1.35, 170, blue],
  [-10.3, 0.95, 20, green],
  [-12.2, 0.9, 150, blue],
  [-12.75, -1.72, -80, blue],
  [-13.95, -1.25, 185, blue],
  [-13.3, -0.35, 60, rust],
  [-13.1, 1.4, 30, ochre],
  [-14.4, 1.75, 120, blue],
  [-14.45, 0.55, 190, navy],
]
const tables: [number, number, number][] = [
  [3.46, 1.28, 4],
  [1.17, 1.16, -8],
  [-1.18, 1.08, 6],
  [-3.78, 0.98, -4],
  [2.46, -0.9, 10],
  [-4.05, -1.9, 3],
  [-10.85, -1.25, 5],
  [-13.3, -1.1, 12],
]
const folded: [number, number, number][] = [
  [-8.6, 0.95, 20],
  [-9.3, 0.55, 63],
  [-9.15, 1.45, -8],
  [-8.55, -1.35, 12],
  [-11.2, 0.95, 40],
  [-13.7, 0.85, 8],
]
export const furniture = { seats, tables, folded }

// Wire screens on the river side. The first is by the stair, the balls fill
// the opening after it, and the risers take another.
const screens = [
  [1.08, 4.83],
  [-5.75, -0.25],
  [-14.95, -9.4],
]
const tubs = [
  [0.86, -2],
  [0.42, -2.04],
  [-0.02, -2],
  [-6.05, -2],
  [-6.72, -2.04],
  [-7.45, -2],
  [-8.2, -2.02],
  [-6.6, 2],
  [-7.4, 2.02],
  [-8.2, 2],
]

// A clipped ball in a white tub, standing at height y.
export function tub(x: number, y: number, z: number, i: number) {
  box(x, y, z, 0.25, 0.25, 0.25, cream)
  for (const s of both) {
    // Raised lip, seen on the nearest tubs.
    box(x + s * 0.118, y + 0.225, z, 0.03, 0.035, 0.266, cream)
    box(x, y + 0.225, z + s * 0.118, 0.266, 0.035, 0.03, cream)
  }
  ball(x, z, y + 0.24, 1 + 0.04 * Math.sin(3.6 * i))
}

export function blueTerrace(deck: number, mesh: () => T.BufferGeometry) {
  risers.forEach((edge, i) => {
    const next = risers[i + 1] ?? -14.9
    box((edge + next) / 2, deck - 0.02, 0, edge - next, (i + 1) * riser + 0.02, 4.5, 0xb9b4aa)
    // A dark board under the pale edge of each step.
    box(edge + 0.004, deck + i * riser, 0, 0.012, riser - 0.045, 4.44, 0x5a6069)
  })
  for (const [x, z, back, paint] of seats)
    relief('blue-armchair', armchair, x, deck + floor(x), z, 1, 1, 1, paint, back)
  for (const [x, z, turn] of tables)
    relief('blue-table', table, x, deck + floor(x), z, 1, 1, 1, pale, turn)
  for (const [x, z, turn] of folded)
    relief('blue-folding', folding, x, deck + floor(x), z, 1, 1, 1, green, turn)
  relief('blue-cat', seatedCat, 4.98, deck, 0.06, 1, 1, 1, 0xe9e4d8, 6)
  for (const [i, [x, z]] of tubs.entries()) tub(x, deck + floor(x), z, i)
  for (const [left, right] of screens) {
    const y = deck + floor(left),
      z = -2.2
    const count = Math.round((right - left) / 2),
      pitch = (right - left) / count
    for (let j = 0; j <= count; j++) box(left + j * pitch, y, z, 0.056, 1.03, 0.056, cream)
    for (const h of [0.12, 0.98]) box((left + right) / 2, y + h, z, right - left, 0.04, 0.045, cream)
    for (let j = 0; j < count; j++)
      relief(
        'amours-net',
        mesh,
        left + (j + 0.5) * pitch - pitch / 2,
        y + 0.14,
        z,
        pitch,
        1.4,
        1,
        0xe4dcc8,
      )
  }
}
