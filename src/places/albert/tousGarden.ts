import * as T from 'three'
import { random } from '../../plants/weave.ts'
import type { Form } from '../cours/form.ts'
import { cone, mound, sapling } from '../../plants/gardens.ts'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { group } from '../../kit/kit.ts'
import { chair } from '../outer/alsace.ts'
import {
  chairs,
  cornerBed,
  floor,
  loggia,
  porch,
  river,
  saw,
  slits,
  tubs,
  upper,
  vases,
  wall,
} from './tousPlan.ts'
import { timber } from './tousShell.ts'

// Plants of the Maison de Tous: scarlet geraniums in every box, more in the hollows of the
// folded front, and loose shrubs in two square tubs (A47987S, A47995, A45438).
const petal = 0xc9705c
const orange = [0xb4452c, 0xa63a28, 0xc05534]
export function tousGarden() {
  const r = random(1925)
  // Old plants one beside the other on bare stems, orange red over grey green leaves (A47995).
  const box = (length: number) => {
    const n = Math.max(2, Math.round(length / 0.21))
    const plants = Array.from({ length: n }, (_, i): Seedling => {
      const size = 0.62 + 0.26 * r()
      return {
        x: ((i + 0.5 + 0.5 * (r() - 0.5)) / n - 0.5) * length,
        y: 0.14,
        z: -0.03 + 0.04 * (r() - 0.5),
        size,
        height: size * (0.95 + 0.25 * r()),
        turn: 6.3 * r(),
        tilt: new T.Vector3(0.3 * (r() - 0.5), 1, 0.05 + 0.25 * r()).normalize(),
        colour: orange[Math.floor(orange.length * r())],
      }
    })
    // Every other one is between two flushes and has leaves only.
    grow(
      'leggy',
      plants.filter((_, i) => i % 2 === 0),
    )
    grow(
      'foliage',
      plants
        .filter((_, i) => i % 2 === 1)
        .map((p) => ({ ...p, size: 1.15 * p.size!, height: 1.45 * p.height! })),
    )
  }
  for (const [a, b] of upper.east)
    group(wall.east - 0.06, 4.25, (a + b) / 2, -90, () => box(b - a - 0.1))
  for (const [a, b] of upper.north)
    group((a + b) / 2, 4.25, wall.north + 0.06, 180, () => box(b - a - 0.1))
  group(porch.east - 0.08, loggia.top + 0.04, (loggia.wall[0] + loggia.wall[1]) / 2, -90, () => box(1))
  group(20.2, 1.6, 16.78, 0, () => box(0.55))
  group(20.86, 1.22, 16.78, 0, () => box(0.55))
  // Thin shoots climb out of the boxes in the slits and trail over the next one down. Between
  // their small leaves the wall shows (A47106S).
  const shoots: Seedling[] = []
  for (const [l, right, foot] of slits)
    for (let i = 0; i < 15; i++) {
      const t = r()
      shoots.push({
        x: l + 0.04 + (right - l + 0.16) * t,
        y: foot + 0.42 * (1 - t) * r() + 0.05 - 0.5 * t * r(),
        z: wall.south + 0.02 + 0.09 * r(),
        size: 0.3 + 0.22 * r(),
        turn: 6.3 * r(),
        tilt: new T.Vector3(0.9 * (r() - 0.4), 0.7, 0.5 * r()).normalize(),
        shade: 0.15 * r(),
      })
    }
  grow('vineTuft', shoots)
  // Small nosegays that leave the dolls in sight.
  grow(
    'silver',
    vases.flatMap(([x, z, h]) =>
      [0, 1, 2].map((i) => ({
        x: x + 0.02 * Math.cos(2.1 * i),
        y: river.show.sill + h - 0.03,
        z: z + 0.02 * Math.sin(2.1 * i),
        size: 0.3,
        height: 0.36,
        turn: 2.1 * i,
      })),
    ),
  )
  // In the troughs broad pale leaves stand close together, and hardly a flower shows. The plants
  // are largest in the middle (A47995, A47987S).
  const leaves: Seedling[] = [],
    flowering: Seedling[] = []
  for (const [a, tip, b] of [
    [saw[0], saw[1], saw[2]],
    [saw[2], saw[3], saw[4]],
    [saw[4], saw[5], saw[6]],
    cornerBed,
    [saw[7], saw[8], saw[9]],
    [saw[9], saw[10], saw[11]],
  ])
    for (let i = 0; i < 19; i++) {
      const t = 0.24 + (0.52 * (i + r())) / 19,
        deep = 0.08 + 0.3 * r()
      const at = (p: 0 | 1) => (a[p] * (1 - t) + b[p] * t) * (1 - deep) + tip[p] * deep
      const size = 0.72 + 0.3 * (1 - Math.abs(4 * t - 2)) + 0.25 * r()
      ;(r() < 0.06 ? flowering : leaves).push({
        x: at(0),
        y: 0.14,
        z: at(1),
        size,
        height: size * (0.9 + 0.4 * r()),
        turn: 6.3 * r(),
        tilt: new T.Vector3(0.4 * (r() - 0.5), 1, 0.4 * (r() - 0.5)).normalize(),
        colour: petal,
      })
    }
  grow('foliage', leaves)
  grow('pelargonium', flowering)
  // Before the quay stands a bamboo, whose bare canes show under its leaves (A47106S).
  const [quay, ...others] = tubs
  grow(
    'bamboo',
    [0, 1, 2].map((i) => ({
      x: quay[0] + 0.1 * Math.cos(2.1 * i),
      y: 0.6,
      z: quay[1] + 0.1 * Math.sin(2.1 * i),
      size: 0.46,
      height: 0.48 - 0.05 * i,
      turn: 1.7 * i,
      shade: 0.6,
    })),
  )
  for (const [x, z] of others) {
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
