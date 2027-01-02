import { grow, type Species } from '../../plants/bedding.ts'
import type { Form } from '../cours/form.ts'
import { folding } from './folding.ts'
import { chair } from '../../kit/furniture/index.ts'
import { pot } from '../outer/bretagneGarden.ts'
import { aubergeLevel, loft, open, outside, quay, wall } from './aubergePlan.ts'

// The terrace of the inn, from A45619S and A45441: slatted tables with crossed legs among many
// folding chairs. The pots on the sills are from A47989S.
const pots: readonly (readonly [x: number, y: number, z: number, r: number, kind: Species])[] = [
  [-28.02, quay.sill + 0.04, wall.south - 0.12, 0.1, 'leggy'],
  [-27.83, quay.sill + 0.04, wall.south - 0.06, 0.088, 'foliage'],
  [-26.62, quay.sill + 0.04, wall.south - 0.1, 0.098, 'foliage'],
  [-26.42, quay.sill + 0.04, wall.south - 0.16, 0.086, 'leggy'],
  [-24.35, quay.sill + 0.04, wall.south - 0.12, 0.1, 'foliage'],
  [-24.14, quay.sill + 0.04, wall.south - 0.09, 0.088, 'leggy'],
  [-30.42, quay.sill + 0.04, wall.south - 0.1, 0.095, 'leggy'],
  [-22.98, quay.window.y[0], wall.south - 0.13, 0.085, 'foliage'],
  [-22.76, quay.window.y[0], wall.south - 0.15, 0.08, 'leggy'],
  [-23.42, loft.y[0], 7.86, 0.085, 'leggy'],
  [-23.42, loft.y[0], 7.55, 0.08, 'foliage'],
  [-23.42, loft.y[0], 7.22, 0.085, 'leggy'],
  [-23.52, open.sill + 0.02, 9.2, 0.1, 'leggy'],
  [-23.55, open.sill + 0.02, 8.9, 0.09, 'foliage'],
]
export function terraceTables(f: Form) {
  for (const [x, z, turn] of outside) f.at(x, aubergeLevel(x, z), z, turn, () => folding(f))
  for (const [x, y, z, r] of pots) pot(f, x, y, z, r, 0x7a5140)
}
export function aubergeGarden() {
  const roll = (k: number) => Math.abs(Math.sin(k * 12.9898) * 43758.5) % 1
  outside.forEach(([x, z, turn], i) => {
    const a = (turn * Math.PI) / 180
    // Two long sides, now and then an end, drawn back a little and never quite straight.
    for (const [k, side] of [1, -1].entries()) {
      const seats = roll(i * 7 + k) > 0.2 ? [-0.24, 0.24] : [0.04]
      for (const [j, along] of seats.entries()) {
        const out = side * (0.52 + 0.16 * roll(i * 3 + k + 5 * j))
        const u = along * 1.15
        const [px, pz] = [
          x + u * Math.cos(a) - out * Math.sin(a),
          z + u * Math.sin(a) + out * Math.cos(a),
        ]
        chair(
          'slat',
          px,
          pz,
          turn + (side > 0 ? 0 : 180) + 34 * (roll(i + 9 * j + k) - 0.5),
          aubergeLevel(px, pz),
        )
      }
    }
  })
  // Loose chairs that stand about on the place side, as in A45619S.
  for (const [x, z, facing] of [
    [-20.7, 3.4, 250],
    [-20.9, 5.6, 300],
    [-21.1, 8.1, 80],
    [-22.6, 5.95, 95],
    [-20.45, 2.6, 215],
    [-20.8, 4.5, 275],
    [-21.3, 2.2, 160],
    [-20.55, 6.6, 330],
    [-22.75, 7.7, 100],
    [-23.3, 0.95, 20],
    [-25.6, 1.45, 185],
    [-27.5, 0.7, 350],
    // About the fountain, their feet read off the same plate.
    [-14.4, 2.95, 200],
    [-14.62, 2.4, 215],
    [-15.3, 2.15, 120],
    [-15.75, 1.95, 100],
    [-16.45, 2.1, 285],
    [-17.2, 2.25, 80],
    [-17.45, 1.6, 300],
    // On the river walk, three by the wall of the next house and one at a tree (A45613S).
    [-20.8, 17.5, 262],
    [-21.85, 17.8, 248],
    [-21.3, 18.12, 352],
    [-22.45, 21.5, 172],
  ])
    chair('slat', x, z, facing, aubergeLevel(x, z))
  for (const [i, [x, y, z, r, kind]] of pots.entries())
    grow(kind, [{ x, y: y + r * 1.55, z, size: r * (5.6 + 0.9 * (i % 3)), turn: 2.1 * i }])
}
