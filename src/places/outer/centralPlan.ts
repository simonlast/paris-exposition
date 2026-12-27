import type { P } from './alsace.ts'
import { inLine } from './postesPlan.ts'

// Walls of the telephone exchange of the exhibition, plot 82, G 112 on plate VII, in a frame with x
// to the east and z to the south. The plan is the same on both sides of its middle line. The air
// photograph of 9 October 1925 shows the roofs: a low hip over the switch room, its eaves near 4 m and
// 0.6 m out, and a flat roof about 1.2 m lower to the east. See research/atlas/central.md.
export const floor = 0.3
export const hallTop = 4.2
export const roomTop = 3.05
// Ridge of the hip, from north to south.
export const ridge = { x: -1.8, half: 3.2, y: 5.15 }
export const east = { x: 5.15, wall: 2.07, end: 6.05, cut: 0.72 }
export const doorway = { from: -0.75, to: 0.82, head: 2.75 }
export const step = { x: 5.86, from: -0.8, to: 0.87 }

const turn = (n: number): P[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = (Math.PI / 2) * (i / n)
    return [-2.62 - 1.43 * Math.sin(t), 4.4 + 0.95 * Math.cos(t)]
  })
// The south-west quarter, from the south wall round to the west one.
export const corner = turn(6)
const flip = ([x, z]: P): P => [x, -z]
// Outline of the high room, with the visitor on its outside and the wall on the left.
export const high: P[] = [
  [-5.7, -4.4],
  [-5.7, 4.4],
  ...[...corner].reverse(),
  [-2.62, 6.4],
  [east.wall, 6.4],
  [east.wall, -6.4],
  [-2.62, -6.4],
  ...corner.map(flip),
]
export const rooms: P[] = [
  [east.wall, east.end],
  [east.x - east.cut, east.end],
  [east.x, east.end - east.cut],
  [east.x, -east.end + east.cut],
  [east.x - east.cut, -east.end],
  [east.wall, -east.end],
]
const near = (line: readonly P[], x: number, z: number, pad: number) =>
  line.some(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    const [u, v] = [c - a, d - b]
    const t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)))
    return Math.hypot(x - a - u * t, z - b - v * t) < pad
  })
export function centralHit(x: number, z: number, pad = 0) {
  return [high, rooms].some((line) => inLine(line, x, z) || (pad > 0 && near(line, x, z, pad)))
}
export const centralLevel = (x: number, z: number) =>
  x > east.x - 0.1 && x < step.x && z > step.from && z < step.to ? floor / 2 : 0
