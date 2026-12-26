import { Form } from '../cours/form.ts'
import { leads } from './egliseGlass.ts'
import type { P } from '../outer/alsace.ts'
import { plate, worn } from '../outer/espagneTile.ts'
import { weathered } from '../outer/masonry.ts'
import { bay, main, porch, rise, tower } from './eglisePlan.ts'
import { entrance } from './eglisePorch.ts'
import { rooms } from './egliseRooms.ts'
import { yard } from './egliseYard.ts'
import { facing, lime, shell } from './egliseShell.ts'

// The church of the French village by Jacques Droz for the Société de Saint-Jean.
// Outside from A47985, A47107 and the air photograph A-144_0024, the porch from
// A47901SX to A47906S, the choir from plate CNAM-II-25, the plan from plate IX.
export function eglise() {
  const f = new Form(120)
  f.at(0, rise, 0, 0, () => {
    footing(f)
    shell(f)
    entrance(f)
    greatWindow(f)
    yard(f)
  })
  return f
}

export function egliseInside() {
  const f = new Form(121)
  f.at(0, rise, 0, 0, () => rooms(f))
  return f
}

// The walls go on down to the road.
function footing(f: Form) {
  f.use('plaster', 0xaca394, 0.86)
  const strip = (line: readonly P[]) => {
    for (let i = 1; i < line.length; i++)
      facing(f, line[i - 1], line[i], (w) =>
        f.quad([0, -rise, 0.003], [w, -rise, 0.003], [w, 0, 0.003], [0, 0, 0.003]),
      )
  }
  strip(main)
  strip(bay)
  strip([...bay].reverse().map(([x, z]): P => [-x, z]))
  for (const s of [-1, 1]) f.box(s * 2.325, -rise, tower.back / 2, 1.04, rise, -tower.back + 0.04, 0.01)
}
const octagon = (apothem: number, y = 6.1): P[] =>
  Array.from({ length: 8 }, (_, i): P => {
    const a = ((i + 0.5) * Math.PI) / 4,
      r = apothem / Math.cos(Math.PI / 8)
    return [r * Math.sin(a), y + r * Math.cos(a)]
  }).reverse()
const spin = (line: readonly P[], turn: number, y = 6.1): P[] =>
  line.map(([p, q]) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    return [p * c - q * s, y + p * s + q * c]
  })
// The great octagon over the door: a ring of pentagons round a small octagon, cast in
// one piece, with leaded glass behind (A47107).
function greatWindow(f: Form) {
  const back = porch.back
  const tone = worn(21, 3.3, [[-1.85, 1.85, 8.4, 0.8]])
  f.at(0, 0, back, 0, () => {
    f.use('spatter', lime)
    weathered(f, [-1.85, 3.3, 1.85, 8.62], 0, lime, [[-1.85, 4.1, 1.85, 8.1]], tone)
    f.slab(
      [
        [-1.85, 4.1],
        [1.85, 4.1],
        [1.85, 8.1],
        [-1.85, 8.1],
      ],
      0,
      0,
      [octagon(1.84).map(([x, y]) => [x, y])],
    )
    // Two shallow steps lead in to the tracery.
    f.use('plaster', lime, 0.97)
    plate(f, octagon(1.86), -0.07, 0, [octagon(1.5)])
    const edge = (a: number, from: number, to: number) => {
      const line = octagon(a)
      line.forEach((p, i) => {
        const q = line[(i + 1) % 8]
        f.quad([p[0], p[1], from], [q[0], q[1], from], [q[0], q[1], to], [p[0], p[1], to])
      })
    }
    edge(1.84, 0, -0.07)
    edge(1.5, -0.07, -0.13)
    const middle = octagon(0.52)
    const house: P[] = [
      [-0.19, 0.74],
      [0.19, 0.74],
      [0.3, 1.02],
      [0, 1.34],
      [-0.3, 1.02],
    ]
    const kite: P[] = [
      [0, 1.08],
      [0.21, 1.385],
      [0, 1.47],
      [-0.21, 1.385],
    ]
    const holes = [
      middle,
      ...Array.from({ length: 8 }, (_, i) => spin(house, (i * Math.PI) / 4)),
      ...Array.from({ length: 8 }, (_, i) => spin(kite, ((i + 0.5) * Math.PI) / 4)),
    ]
    f.use('plaster', lime, 0.99)
    // Wider than its opening, so that no sun passes between it and the wall of the nave.
    const wide = octagon(1.7)
    plate(f, wide, -0.27, 0.14, holes)
    // Its back, towards the nave, or one looks past the bars into the sky.
    const mirrored = (line: readonly P[]) => line.map(([x, y]): P => [-x, y]).reverse()
    f.at(0, 0, -0.27, 180, () => plate(f, mirrored(wide), 0, 0, holes.map(mirrored)))
    panes(f, holes)
    for (const h of holes) {
      const ring = [...h, h[0], h[1]].map(([x, y]): [number, number, number] => [x, y, -0.13])
      f.tube(ring, 0.012, 6)
    }
  })
}
// The lights: clear glass in small leaded pieces behind each opening. By day it is dark
// from the court (A47107) and lets the sky in from the choir.
function panes(f: Form, holes: P[][]) {
  for (const h of holes) {
    f.use('glass', 0x39413f)
    plate(f, h, -0.2, 0)
    f.use('pane', 0xb9c4c2)
    f.at(0, 0, -0.2, 180, () =>
      plate(
        f,
        h.map(([x, y]): P => [-x, y]),
        0,
        0,
      ),
    )
    leads(f, h, -0.2, { every: 0.075 })
  }
}
