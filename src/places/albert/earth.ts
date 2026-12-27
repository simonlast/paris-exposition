import type { Seedling } from '../../plants/bedding.ts'
import type { Form, XYZ } from '../cours/form.ts'
import { skin } from '../jouet/parts.ts'

// Low beds of dug earth, heaped by hand: along Tunisia's front under the palms, and round the
// block of the statue before West Africa. A45444S shows them bare in June, A47100 grown over
// with grass in September, which the scene follows.
const dug = 0x5b4e40
const rough = (x: number, z: number) =>
  0.5 * Math.sin(3.1 * x + 1.7 * z) +
  0.3 * Math.sin(7.3 * x - 4.1 * z + 1) +
  0.2 * Math.sin(13.7 * x + 9.2 * z + 2) +
  0.16 * Math.sin(29 * x - 23 * z) * Math.sin(17 * z + 5 * x)

export type Strip = { from: number; to: number; wall: number; deep: number }
// How far the bed reaches from the wall. Its ends are round and its edge wanders.
const reach = ({ from, to, deep, wall }: Strip, x: number) => {
  const end = Math.min(1, Math.min(x - from, to - x) / 0.7)
  return Math.sqrt(Math.max(0, 1 - (1 - end) ** 2)) * deep * (1 + 0.1 * rough(x * 0.7, wall))
}
const heap = (bed: Strip, t: number, x: number, z: number) =>
  Math.min(1, reach(bed, x) / bed.deep) * (1 - t ** 2.2) * (0.1 + 0.022 * rough(x, z)) +
  0.004 -
  0.012 * t ** 8
export function strip(f: Form, bed: Strip) {
  const n = Math.round((bed.to - bed.from) / 0.07)
  const rows = Array.from({ length: 13 }, (_, j) =>
    Array.from({ length: n + 1 }, (_, i): XYZ => {
      const t = 1 - j / 12,
        x = bed.from + ((bed.to - bed.from) * i) / n,
        z = bed.wall - 0.03 + t * reach(bed, x)
      return [x, heap(bed, t, x, z), z]
    }),
  )
  f.use('stone', dug)
  skin(f, rows)
}
export type Round = { x: number; z: number; a: number; b: number }
const wide = (g: number) => 1 + 0.05 * Math.sin(3 * g + 1) + 0.03 * Math.sin(7 * g)
export function round(f: Form, bed: Round, high: number, colour = dug) {
  const n = 72
  const rows = Array.from({ length: 12 }, (_, j) =>
    Array.from({ length: n }, (_, i): XYZ => {
      const t = 1 - (0.75 * j) / 11,
        g = (-i / n) * 2 * Math.PI,
        x = bed.x + bed.a * t * wide(g) * Math.cos(g),
        z = bed.z + bed.b * t * wide(g) * Math.sin(g)
      return [x, high * (1 - t ** 2) * (1 + 0.2 * rough(x, z)) - 0.012 * t ** 8, z]
    }),
  )
  f.use('stone', colour)
  skin(f, rows, true)
}
const dice = (i: number) => {
  const v = Math.sin(i * 91.7 + 2.3) * 43758.5453
  return v - Math.floor(v)
}
// Grass that has seeded itself in the earth, thin in places.
export const weeds = (bed: Strip): Seedling[] =>
  Array.from({ length: Math.round((bed.to - bed.from) * 9) }, (_, i) => {
    const x = bed.from + 0.15 + (bed.to - bed.from - 0.3) * dice(i),
      t = 0.05 + 0.75 * dice(i + 500),
      z = bed.wall + t * reach(bed, x)
    return {
      x,
      z,
      y: heap(bed, t, x, z) - 0.01,
      size: 0.34 + 0.2 * dice(i + 900),
      height: 0.7 + 0.7 * dice(i + 1300),
      turn: 6.28 * dice(i + 1700),
    }
  }).filter((s, i) => rough(s.x * 0.8, 5) > -0.45 || dice(i + 2100) > 0.6)
export const turf = (bed: Round, high: number, clear: number): Seedling[] =>
  Array.from({ length: 80 }, (_, i) => {
    const g = 6.28 * dice(i + 3000),
      t = 0.3 + 0.62 * Math.sqrt(dice(i + 3400))
    return {
      x: bed.x + bed.a * t * Math.cos(g),
      z: bed.z + bed.b * t * Math.sin(g),
      y: high * (1 - t * t) - 0.01,
      size: 0.4 + 0.2 * dice(i + 3800),
      height: 0.6 + 0.5 * dice(i + 4200),
      turn: g,
    }
  }).filter(({ x, z }) => Math.abs(x - bed.x) > clear || Math.abs(z - bed.z) > clear)
