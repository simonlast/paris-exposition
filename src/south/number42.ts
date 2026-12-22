// The small pavilion on plot 42, across the avenue from Goldscheider. Nobody has
// named it yet. pc-esplanade-night-2 shows it lit from close by and A-144_0047
// from above by day: three deep fins toward the avenue, a showcase in the south
// side of two of them, a door behind the third, and a walled garden full of shrubs.
import * as T from 'three'
import type { Place } from '../model.ts'
import { both, box, group, relief } from '../kit.ts'
import { bush } from '../gardens.ts'
import { blooms, fuse, painted, sheet, slab, type V3 } from '../southKit.ts'
import { cloud, mix, shade } from './plumet.ts'
import { hut, kerb, place } from './number42Sites.ts'

const white = 0xf1ece0,
  trim = 0xfaf6ec,
  iron = 0x2f302e
const { front, back, fins, thick, wall, east, hall, lean } = hut
const mid = (a: number, b: number) => (a + b) / 2
// A block between two corners in plan.
const solid = (x0: number, x1: number, y: number, h: number, z0: number, z1: number, paint = white) =>
  slab(mid(x0, x1), y, mid(z0, z1), x1 - x0, h, z1 - z0, paint)
const roofing = (x: number, _y: number, z: number) =>
  mix(0x6d6b66, 0x8d8b84, 0.6 * cloud(x * 2.4, z * 0.7) + 0.4 * cloud(x * 9, z * 9))

function walls() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const [north, , south] = fins
  const n = north - thick / 2,
    s = south + thick / 2
  // Plaster darkens a little toward the ground, and rain marks it under the edge.
  const plaster = (x: number, y: number, z: number) => {
    const damp = Math.max(0, 1 - y / 0.7) * 0.12,
      run = Math.max(0, 1 - (wall - y) / 1.4) * 0.1 * cloud((x + z) * 4.1, 2)
    return shade(white, 1 - damp - run - 0.03 * cloud(x * 1.7 + z, y * 1.3))
  }
  const face = (a: V3, b: V3, y: number, h: number) =>
    sheet(
      Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.3)),
      Math.max(2, Math.round(h / 0.3)),
      (u, v): V3 => [a[0] + (b[0] - a[0]) * u, y + h * v, a[2] + (b[2] - a[2]) * u],
      plaster,
    )
  // Core, then the painted faces a centimetre before it.
  add(solid(back, east, 0, wall - 0.02, n, s))
  add(face([back - 0.01, 0, n], [back - 0.01, 0, s], 0, wall))
  add(face([back, 0, s + 0.01], [east, 0, s + 0.01], 0, wall))
  add(face([east + 0.01, 0, s], [east + 0.01, 0, n], 0, wall))
  add(face([east, 0, n - 0.01], [back, 0, n - 0.01], 0, wall))
  for (const z of fins) {
    const [a, b] = [z - thick / 2, z + thick / 2]
    add(solid(front, back, 0, wall - 0.02, a, b))
    add(face([front, 0, b + 0.01], [back, 0, b + 0.01], 0, wall))
    add(face([back, 0, a - 0.01], [front, 0, a - 0.01], 0, wall))
    add(face([front - 0.01, 0, a], [front - 0.01, 0, b], 0, wall))
    add(solid(front - 0.04, back, wall - 0.03, 0.09, a - 0.04, b + 0.04, trim))
  }
  // Parapet, and the flat roofs in felt.
  for (const [x0, x1, z0, z1] of [
    [back, east, s - 0.14, s + 0.05],
    [back, east, n - 0.05, n + 0.14],
    [east - 0.14, east + 0.05, n, s],
  ])
    add(solid(x0, x1, wall - 0.03, 0.12, z0, z1, trim))
  const flat = (x0: number, x1: number, y: number, z0: number, z1: number) =>
    add(sheet(12, 12, (u, v): V3 => [x0 + (x1 - x0) * u, y, z1 + (z0 - z1) * v], roofing))
  flat(back, east, wall + 0.02, n, s)
  add(solid(hall.west, hall.east, wall, hall.top - wall - 0.12, hall.north, hall.south))
  add(
    solid(
      hall.west - 0.05,
      hall.east + 0.05,
      hall.top - 0.14,
      0.14,
      hall.north - 0.05,
      hall.south + 0.05,
      trim,
    ),
  )
  flat(hall.west + 0.1, hall.east - 0.1, hall.top + 0.01, hall.north + 0.1, hall.south - 0.1)
  // Each bay has a ceiling set back behind the fins, open in three slots.
  for (const k of [0, 1]) {
    const [a, b] = [fins[k] + thick / 2, fins[k + 1] - thick / 2]
    add(solid(12.6, back, 5.12, 0.24, a, b))
    flat(12.6, back, 5.37, a, b)
    for (let i = 0; i < 3; i++)
      add(solid(12.75 + i * 0.46, 12.93 + i * 0.46, 5.36, 0.05, a + 0.5, b - 0.5, trim))
    // Floor of the bay, one step above the walk.
    add(solid(front + 0.35, back, 0, 0.13, a, b, 0xd6cfc0))
  }
  // South wall: a planted trough, two ledges and the ribbed glass of the lean-to.
  add(
    solid(back + 0.6, east, 4.62, 0.1, s, s + 0.42, trim),
    solid(back + 0.6, east, 4.72, 0.24, s + 0.36, s + 0.42, trim),
    solid(back + 0.4, east + 0.2, 4.34, 0.09, s, s + 0.62, trim),
    solid(back + 0.2, lean.east, 4.06, 0.09, s, s + 0.8, trim),
  )
  add(solid(lean.west, lean.east, 0, lean.low, s, lean.south))
  add(solid(lean.west - 0.05, lean.east + 0.05, lean.low - 0.02, 0.09, s, lean.south + 0.08, trim))
  for (const x of [lean.west + 0.05, lean.east - 0.05]) {
    const q = new T.Shape()
    q.moveTo(0, lean.low)
    q.lineTo(lean.south - s, lean.low)
    q.lineTo(0, lean.high)
    q.closePath()
    add(
      painted(
        new T.ExtrudeGeometry(q, { depth: 0.1, bevelEnabled: false })
          .rotateY(-Math.PI / 2)
          .translate(x + 0.05, 0, s),
        white,
      ),
    )
  }
  return fuse(...parts)
}
function glassRoof() {
  const s = fins[2] + thick / 2,
    n = 19,
    w = (lean.east - lean.west - 0.2) / n,
    parts: T.BufferGeometry[] = []
  for (let k = 0; k < n; k++) {
    const x = lean.west + 0.1 + k * w
    const at = (a: number, b: number, up: number, tone: number) =>
      sheet(
        1,
        1,
        (u, v): V3 => [
          a + (b - a) * u,
          lean.low + 0.07 + up + (lean.high - lean.low) * v,
          lean.south + (s - lean.south) * v,
        ],
        tone,
      )
    parts.push(at(x, x + w, 0.02, mix(0x8b9893, 0xb4bdb4, cloud(k * 3.3, 1))))
    parts.push(at(x - 0.025, x + 0.025, 0.05, 0xd9d6cb))
  }
  const g = fuse(...parts)
  g.name = 'glazed lean-to'
  return g
}
// A showcase let into the side of a fin. What stood in it cannot be read:
// a few small pale things on the floor of the case, before a light back.
function showcase(glass: boolean) {
  const [w, h] = [1.62, 1.85]
  if (glass) {
    const g = sheet(
      10,
      10,
      (u, v): V3 => [(u - 0.5) * w, v * h, 0.02],
      (x, y) => {
        const back = mix(0xcdbf9d, 0x5e584a, Math.min(1, Math.abs(x) / 0.9 + 0.25 * (y / h)))
        return y < 0.12 ? 0x3b372f : back
      },
    )
    g.name = 'glazed showcase of number 42'
    return g
  }
  const parts = [
    slab(0, -0.12, 0.05, w + 0.24, 0.12, 0.16, trim),
    slab(0, h, 0.05, w + 0.2, 0.08, 0.13, iron),
  ]
  for (const i of both) parts.push(slab(i * (w / 2 + 0.05), 0, 0.05, 0.1, h, 0.13, iron))
  for (const [x, a, b] of [
    [-0.42, 0.12, 0.2],
    [0.02, 0.16, 0.12],
    [0.4, 0.1, 0.17],
  ])
    parts.push(slab(x, 0.1, 0.035, a, b, 0.03, 0xe9e2d2))
  return fuse(...parts)
}
// Square carved tile near the top of each fin, round its corner.
const tile = () =>
  sheet(
    20,
    20,
    (u, v): V3 => {
      const [x, y] = [u * 2 - 1, v * 2 - 1],
        r = Math.hypot(x, y),
        edge = Math.max(Math.abs(x), Math.abs(y))
      const petal = r < 0.72 ? 0.02 + 0.03 * Math.abs(Math.cos(2 * Math.atan2(y, x))) * (1 - r) : 0
      return [x * 0.27, y * 0.27, edge > 0.86 ? 0.035 : 0.012 + petal]
    },
    (x, y) => {
      const r = Math.hypot(x, y) / 0.27
      return r > 0.72 ? 0x8d8778 : mix(0xe8e0cf, 0xb4ab98, r)
    },
  )

function building() {
  relief('number42', walls, 0, 0, 0, 1, 1, 1, 0xffffff)
  relief('number42-glass', glassRoof, 0, 0, 0, 1, 1, 1, 0xffffff)
  fins.forEach((z, k) => {
    const south = z + thick / 2 + 0.02
    if (k < 2)
      for (const glass of [true, false])
        relief('number42-case' + glass, () => showcase(glass), 13.05, 0.92, south, 1, 1, 1, 0xffffff)
    relief('number42-tile', tile, front + 0.36, 4.55, south + 0.03, 1, 1, 1, 0xffffff)
    relief('number42-tile', tile, front - 0.06, 4.55, z, 1, 1, 1, 0xffffff, 270)
    // Half-round tub at the foot of the fin, flowers round a dark post.
    group(front - 0.25, 0, z + 0.1, 270, () => {
      box(0, 0, 0.1, 1.5, 0.2, 0.75, 0xd9d2c2)
      box(0, 0.2, 0.1, 1.38, 0.05, 0.63, 0x4a3c2c)
      blooms(0, 0.22, 0.12, 1.3, 0.3, 0.5, [0xf2ead8, 0xd9c2b4, 0xc77f77])
      bush(0, 0.05, 0.2, 0.42, 0.24, true)
    })
  })
  // Door behind the third fin.
  const door = mid(fins[1], fins[2]) + 0.1
  box(back - 0.03, 0.13, door, 0.05, 2.65, 1.2, 0x191c1b)
  for (const i of both) box(back - 0.05, 0.13, door + i * 0.66, 0.09, 2.75, 0.12, trim)
  box(back - 0.05, 2.78, door, 0.09, 0.12, 1.44, trim)
  box(back - 0.07, 0.13, door, 0.05, 2.65, 0.05, 0x6b5a3c)
}
function garden() {
  kerb.slice(1).forEach(([X, Z], i) => {
    const [x, z] = kerb[i]
    const l = Math.hypot(X - x, Z - z)
    group(mid(x, X), 0, mid(z, Z), (Math.atan2(Z - z, X - x) * 180) / Math.PI, () => {
      box(0, 0, 0, l + 0.16, 0.3, 0.2, 0xd8d1c1)
      box(0, 0.3, 0, l + 0.2, 0.06, 0.26, 0xe7e1d3)
    })
  })
  // Trough on the south wall.
  blooms(
    mid(back + 0.6, east),
    4.7,
    fins[2] + thick / 2 + 0.2,
    east - back - 0.8,
    0.34,
    0.3,
    [0xe8dfcc, 0xc98d80],
  )
  // White bench wall behind the house.
  box(28.5, 0, 206.5, 0.42, 0.46, 7.8, 0xe9e3d6)
  // Shrubs shoulder to shoulder, taller away from the walk.
  const line = [...kerb]
  const inside = (x: number, z: number) => {
    let odd = false
    line.forEach(([a, b], i) => {
      const [c, d] = line[(i + 1) % line.length]
      if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) odd = !odd
    })
    return odd
  }
  const rim = (x: number, z: number) =>
    Math.min(
      ...line.slice(1).map(([c, d], i) => {
        const [a, b] = line[i]
        const t = Math.max(
          0,
          Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)),
        )
        return Math.hypot(x - a - t * (c - a), z - b - t * (d - b))
      }),
    )
  const clear = (x: number, z: number) =>
    (x > hut.east + 0.7 || z < fins[0] - 1 || z > fins[2] + 0.9) &&
    !(z > fins[2] && z < lean.south + 0.7 && x > lean.west - 0.6 && x < lean.east + 0.7) &&
    Math.hypot(Math.max(0, Math.abs(x - 28.5) - 0.2), Math.max(0, Math.abs(z - 206.5) - 3.9)) > 0.8
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 24; j++) {
      const wander = (k: number) => cloud(i * 5.7 + k, j * 7.3 + k) - 0.5
      const x = 9.8 + i * 1.08 + (j % 2) * 0.54 + 0.7 * wander(1),
        z = 194.3 + j * 1.0 + 0.7 * wander(4)
      if (!inside(x, z)) continue
      const room = rim(x, z)
      if (room < 0.45 || !clear(x, z)) continue
      // North of the house the air view shows it low and flat.
      const low = z < fins[0]
      const h = low
        ? 0.5 + 0.3 * cloud(x * 3, z * 3)
        : 0.75 + 0.42 * Math.min(3, room) * (0.7 + 0.6 * cloud(x * 2, z * 2))
      bush(x, z, low ? 0.6 : 0.72, h, 0, low)
    }
}

export function number42(p: Place): boolean {
  if (p.ref !== '42') return false
  group(-place.x, 0, -place.z, 0, () => {
    building()
    garden()
  })
  return true
}
