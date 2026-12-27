import type { Form } from '../cours/form.ts'
import { climber, cone, ledge, mound, sapling } from '../../plants/gardens.ts'
import { group } from '../../kit/kit.ts'
import { chair } from '../outer/alsace.ts'
import { chairs, floor, loggia, porch, river, saw, slits, tubs, upper, vases, wall } from './tousPlan.ts'
import { timber } from './tousShell.ts'

// Plants of the Maison de Tous: scarlet geraniums in every box, more in the hollows of the
// folded front, and loose shrubs in two square tubs (A47987S, A47995, A45438).
export function tousGarden() {
  const box = (length: number, x = 0) =>
    ledge(x, 0.17, -0.03, length, {
      depth: 0.14,
      rise: 0.34,
      drop: 0.12,
      flowers: 'scarlet',
      bloom: 0.3,
    })
  for (const [a, b] of upper.east)
    group(wall.east - 0.06, 4.25, (a + b) / 2, -90, () => box(b - a - 0.1))
  for (const [a, b] of upper.north)
    group((a + b) / 2, 4.25, wall.north + 0.06, 180, () => box(b - a - 0.1))
  group(porch.east - 0.08, loggia.top + 0.04, (loggia.wall[0] + loggia.wall[1]) / 2, -90, () => box(1))
  group(20.2, 1.6, 16.78, 0, () => box(0.55))
  group(20.86, 1.22, 16.78, 0, () => box(0.55))
  // Shoots hang from the boxes in the slits (A47106S).
  for (const [l, r, foot] of slits)
    group((l + r) / 2, 0, wall.south + 0.01, 0, () => climber(0, foot - 0.22, 0, r - l, 0.5, 0.45))
  for (const [x, z, h] of vases)
    mound(x, z, 0.13, {
      y: river.show.sill + h - 0.05,
      rim: river.show.sill + h,
      rise: 0.2,
      drop: 0.04,
      flowers: 'pale',
    })
  // Hollows of the front. The plants stand toward the street.
  for (const [i, k] of [
    [2, 3],
    [4, 5],
    [7, 8],
    [9, 10],
  ]) {
    const [a, tip, b] = [saw[i], saw[k], saw[i + 2]]
    const at = (t: number) => (p: 0 | 1) => (a[p] * (1 - t) + b[p] * t) * 0.8 + tip[p] * 0.2
    for (const t of [0.27, 0.5, 0.73])
      mound(at(t)(0), at(t)(1), 0.21, { y: 0.15, rim: 0.2, rise: 0.36, drop: 0.08, flowers: 'salmon' })
  }
  for (const [x, z] of tubs) {
    sapling(x, z, 1.95, 0.62, 0.6)
    sapling(x + 0.09, z - 0.07, 1.6, 0.6, 0.6)
    sapling(x - 0.1, z + 0.05, 1.4, 0.65, 0.6)
  }
  cone(9.3, 4.95, 0.22, 1.15, floor.tea + 0.3)
  mound(9.32, 4.42, 0.26, { y: 0.35, rim: 0.42, rise: 0.4, drop: 0.12, flowers: 'salmon' })
}

// Tubs of painted boards with balls on their posts, pots, and chairs.
export function yard(f: Form) {
  for (const [x, z] of tubs) {
    const w = 0.55,
      top = 0.72
    f.use('oak', timber, 0.42)
    for (const [i, k] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      f.box(x + (i * w) / 2, 0, z + (k * w) / 2, 0.075, top + 0.06, 0.075, 0.006)
      f.lathe(
        x + (i * w) / 2,
        z + (k * w) / 2,
        [
          [top + 0.06, 0.02],
          [top + 0.075, 0.034],
          [top + 0.105, 0.04],
          [top + 0.135, 0.03],
          [top + 0.147, 0],
        ],
        12,
      )
    }
    for (const turn of [0, 90, 180, 270])
      f.at(x, 0, z, turn, () => {
        for (let i = 0; i < 4; i++) f.box(0, 0.08 + i * 0.155, w / 2, w - 0.07, 0.15, 0.03, 0.004)
        f.box(0, 0.07, w / 2 + 0.012, w - 0.07, 0.05, 0.04, 0.004)
        f.box(0, top - 0.04, w / 2 + 0.012, w - 0.07, 0.05, 0.04, 0.004)
        f.use('metal', 0x2b2f38)
        const ring: [number, number, number][] = Array.from({ length: 13 }, (_, i) => {
          const a = (i / 12) * 2 * Math.PI
          return [0.17 + 0.035 * Math.sin(a), 0.5 - 0.035 * Math.cos(a), w / 2 + 0.035]
        })
        f.tube(ring, 0.007, 6)
        f.use('oak', timber, 0.42)
      })
    f.use('mud', 0x43341f)
    f.box(x, 0.5, z, w - 0.05, 0.12, w - 0.05)
  }
  f.use('tile', 0x8d5b3f)
  for (const [x, z, r, h] of [
    [9.3, 4.95, 0.2, 0.32],
    [9.32, 4.42, 0.22, 0.28],
  ])
    f.lathe(
      x,
      z,
      [
        [floor.tea, 0],
        [floor.tea, r * 0.68],
        [floor.tea + h - 0.06, r * 0.93],
        [floor.tea + h - 0.05, r],
        [floor.tea + h, r],
        [floor.tea + h, r * 0.86],
        [floor.tea + h - 0.05, 0],
      ],
      22,
    )
  for (const [x, z, turn] of chairs) chair(f, x, z, turn, 0xb98f4b)
}
