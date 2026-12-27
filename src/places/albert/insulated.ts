import { Form } from '../cours/form.ts'
import { bush } from '../../plants/gardens.ts'
import { levels } from './quayLevels.ts'
import { lid, sash } from './souks.ts'
import { house } from './insulatedPlan.ts'

// The insulated house (A150 bis, "maison isotherme") on the low quay. Only plate
// XI shows it, so the outline, the entrance with its pointed bay, the terrace
// and its stairs are known. Two floors, a flat roof, the windows and the pale
// plain walls are inferred.
const pale = 0xe2dbcb
const { x0, x1, z0, z1, door, floor: F, top, terrace } = house
const rect = (a: number, b: number, c: number, d: number) => [
  [a, c],
  [b, c],
  [b, d],
  [a, d],
]
type Hole = readonly [from: number, to: number, low: number, high: number]
const upper = 3.05

// The rooms are not furnished, so little is seen behind the panes.
function dim(f: Form, a: number, b: number, c: number, d: number) {
  f.use('plaster', 0x322d28)
  f.box((a + b) / 2, c - 0.2, -0.75, b - a + 0.8, d - c + 0.4, 0.04)
}
function front(f: Form, x: number, z: number, turn: number, a: number, b: number, holes: Hole[]) {
  f.at(x, 0, z, turn, () => {
    f.use('roughcast', pale)
    f.slab(
      rect(a, b, levels.quay - 0.4, top),
      -0.3,
      0.3,
      holes.map(([p, q, l, h]) => rect(p, q, F + l, F + h)),
      true,
    )
    for (const [p, q, l, h] of holes) {
      sash(f, p, q, F + l, F + h, -0.17, q - p > 1.2 ? 4 : 2, 3)
      dim(f, p, q, F + l, F + h)
      f.use('stone', 0xcfc9bc)
      f.box((p + q) / 2, F + l - 0.06, 0.02, q - p + 0.16, 0.06, 0.2, 0.012)
    }
  })
}
export function insulatedHouse() {
  const f = new Form(150)
  const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2]
  const both = (list: Hole[]): Hole[] => [
    ...list,
    ...list.map(([a, b, l, h]): Hole => [a, b, l + upper, h + upper]),
  ]
  const w = door.x0 - x0,
    e = x1 - door.x1
  // Towards the river, on both sides of the entrance.
  front(f, x0, z1, 0, 0, w, both([[0.75, w - 0.75, 0.9, 2.25]]))
  front(f, door.x1, z1, 0, 0, e, both([[0.75, e - 0.75, 0.9, 2.25]]))
  front(
    f,
    x0,
    mz,
    90,
    z0 - mz,
    z1 - mz,
    both([
      [-2.4, -1.4, 0.9, 2.25],
      [1.2, 2.2, 0.9, 2.25],
    ]),
  )
  front(
    f,
    x1,
    mz,
    270,
    mz - z1,
    mz - z0,
    both([
      [-2.2, -1.2, 0.9, 2.25],
      [1.4, 2.4, 0.9, 2.25],
    ]),
  )
  front(
    f,
    mx,
    z0,
    180,
    mx - x1,
    mx - x0,
    both([
      [-0.7, 0.4, 1.1, 2.25],
      [2.6, 3.6, 0.9, 2.25],
      [-3.9, -2.9, 0.9, 2.25],
    ]),
  )
  // Entrance: a pointed bay of glass between two returns, with a room above.
  const point = [(door.x0 + door.x1) / 2, door.point] as const
  for (const s of [0, 1]) {
    const from = s ? point : [door.x0 + 0.95, door.z],
      to = s ? [door.x1 - 0.95, door.z] : point
    const long = Math.hypot(to[0] - from[0], to[1] - from[1])
    f.at(from[0], 0, from[1], (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI, () => {
      sash(f, 0.03, long - 0.03, F + 0.02, F + 2.4, 0, 3, 5)
      f.use('roughcast', pale)
      f.box(long / 2, F + 2.4, -0.05, long, 0.35, 0.22, 0.01)
    })
  }
  f.use('roughcast', pale)
  f.quad(
    [door.x0, F + 2.75, z1],
    [door.x1, F + 2.75, z1],
    [door.x1, F + 2.75, door.z],
    [door.x0, F + 2.75, door.z],
  )
  f.use('roughcast', pale, 0.96)
  f.quad([door.x0, F, z1], [door.x0, F, door.z], [door.x0, F + 2.75, door.z], [door.x0, F + 2.75, z1])
  f.quad([door.x1, F, door.z], [door.x1, F, z1], [door.x1, F + 2.75, z1], [door.x1, F + 2.75, door.z])
  for (const [a, b] of [
    [door.x0, door.x0 + 0.95],
    [door.x1 - 0.95, door.x1],
  ])
    f.quad([a, F, door.z], [b, F, door.z], [b, F + 2.75, door.z], [a, F + 2.75, door.z])
  f.at(door.x0, 0, z1, 0, () => {
    const d = door.x1 - door.x0
    f.use('roughcast', pale)
    f.slab(
      rect(0, d, F + 2.75, top),
      -0.3,
      0.3,
      [rect(0.9, d - 0.9, F + 0.9 + upper, F + 2.25 + upper)],
      true,
    )
    sash(f, 0.9, d - 0.9, F + 0.9 + upper, F + 2.25 + upper, -0.17, 5, 3)
    dim(f, 0.9, d - 0.9, F + 0.9 + upper, F + 2.25 + upper)
    f.use('stone', 0xcfc9bc)
    f.box(d / 2, F + 0.84 + upper, 0.02, d - 1.64, 0.06, 0.2, 0.012)
  })
  lid(f, x0, x1, z0, z1, top)
  // Chimney over the hearth of the middle room.
  f.use('roughcast', pale, 0.95)
  f.box(-55.75, top - 0.2, 16.3, 1.05, 1.15, 0.5, 0.02)
  f.use('stone', 0xc9c2b3)
  f.box(-55.75, top + 0.95, 16.3, 1.2, 0.09, 0.64, 0.015)
  // Terrace, with stairs down at both ends.
  const [tx0, tx1, tz0, tz1] = terrace
  f.use('stone', 0xc8c0af)
  f.box(
    (tx0 + tx1) / 2,
    levels.quay - 0.4,
    (tz0 + tz1) / 2 - 0.05,
    tx1 - tx0,
    F - 0.02 - levels.quay + 0.4,
    tz1 - tz0 - 0.1,
    0.012,
  )
  f.use('roughcast', pale, 0.97)
  f.box(
    mx,
    levels.quay - 0.4,
    tz1 + 0.13,
    house.ends[1] - house.ends[0],
    F - levels.quay + 0.55,
    0.3,
    0.02,
  )
  for (const [from, to] of [
    [tx0, house.ends[0]],
    [tx1, house.ends[1]],
  ]) {
    const n = 6
    for (let i = 0; i < n - 1; i++) {
      f.use('stone', 0xcdc6b7, f.vary(0.03))
      const y = F - ((F - levels.quay) * (i + 1)) / n
      f.box(
        from + ((to - from) * (i + 0.5)) / (n - 1),
        levels.quay - 0.3,
        (tz0 + tz1) / 2,
        Math.abs(to - from) / (n - 1),
        y - levels.quay + 0.3,
        tz1 - tz0 - 0.02,
        0.012,
      )
    }
  }
  return f
}
// Beds that the plan dots along both sides and below the terrace.
export function insulatedBeds() {
  const { ends } = house
  for (let i = 0; i < 26; i++) {
    const r = (i * 0.618) % 1
    bush(
      ends[0] + 0.4 + i * ((ends[1] - ends[0] - 0.8) / 25),
      25 + 0.3 * r,
      0.5 + 0.2 * r,
      0.5 + 0.35 * r,
      levels.quay,
    )
  }
  for (const x of [x0 - 0.45, x1 + 0.45])
    for (let i = 0; i < 9; i++) {
      const r = (i * 0.414 + x) % 1
      bush(x, z0 + 0.6 + i * 0.75, 0.55 + 0.15 * r, 0.9 + 0.5 * Math.abs(r), levels.quay)
    }
}
