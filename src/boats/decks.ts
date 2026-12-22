import { frames, toSite, type Plate } from '../albert/plan.ts'
import { bank, lineAt, lipWidth } from '../albert/quayPlan.ts'
import { levels } from '../albert/quayLevels.ts'
import { bremaud, halls, joffre, landings } from './plan.ts'

// Where a visitor can stand on the moored boats. Each boat has the frame it is
// built in: x along it, z towards the river, heights from the water. The pieces
// hold the visitor's middle, so they stop short of rails, tables and walls, and
// neighbours overlap. Plain data, no three.js.
const water = -8
const quay = levels.edge - water
type Piece = readonly [x0: number, x1: number, z0: number, z1: number, y0: number, y1?: number]
interface Boat {
  x: number
  z: number
  cos: number
  sin: number
  pieces: Piece[]
}
// The water's edge of the quay, in metres of the plate.
export const shore = (plate: Plate, x: number) =>
  lineAt(bank.find((b) => b.plate === plate)!.lip, x) + lipWidth

const boat = (plate: Plate, at: readonly [number, number], turn: number, pieces: Piece[]): Boat => {
  const [x, z] = toSite(plate, at[0], at[1])
  const b = ((frames[plate].bearing + turn) * Math.PI) / 180
  return { x, z, cos: Math.cos(b), sin: Math.sin(b), pieces }
}
// A gangway from the quay at `edge` out to `to`, where it stands `deck` high.
const ramp = (x: number, half: number, edge: number, to: number, deck: number): Piece => [
  x - half,
  x + half,
  edge - 0.5,
  to,
  quay + 0.04,
  deck,
]

export const boats: readonly Boat[] = [
  (() => {
    const inland = 17.7 * Math.sin((joffre.turn * Math.PI) / 180)
    const gap = joffre.stem[1] - inland - shore(joffre.plate, joffre.stem[0] - 17.7)
    return boat(joffre.plate, joffre.stem, joffre.turn, [
      ramp(-17.7, 0.3, -gap, -2.9, 2.72),
      [-18, -17.4, -2.95, -0.35, 3.04],
      [-20.4, -17.2, -1.75, -0.3, 3.04],
      [-18, -3, -0.4, 0.05, 3.04],
      [-16.9, -3, -0.4, 0.4, 3.04],
    ])
  })(),
  (() => {
    const gate = bremaud.gangway - bremaud.stem[0]
    return boat(bremaud.plate, bremaud.stem, 0, [
      ramp(gate, 0.45, shore(bremaud.plate, bremaud.gangway) - bremaud.stem[1], -3.25, 1.32),
      // The side deck, the stern, the doorway and the aisle of the dining room.
      [-33.6, -3, -3.3, -2.85, 1.2],
      [-34, -30.7, -3, 3, 1.2],
      [gate - 0.45, gate + 0.45, -3, -1.9, 1.2],
      [-19.3, -16, -2, 0.6, 1.2],
      [-26, -8.8, -0.6, 0.6, 1.2],
    ])
  })(),
  boat(
    halls.plate,
    halls.stem,
    0,
    halls.gangways.map((at) => ramp(at - halls.stem[0], 0.45, shore(halls.plate, at) - halls.stem[1], -3.05, 1.8)),
  ),
  ...landings.map(({ plate, tip, gangway }) =>
    boat(plate, tip, 0, [
      ramp(gangway, 0.25, shore(plate, tip[0] + gangway) - tip[1], -1.4, 0.77),
      [gangway - 0.25, gangway + 0.25, -1.45, -0.8, 0.72],
      [1.5, 20.6, -1.05, -0.78, 0.72],
      [1.5, 20.6, 0.78, 1.2, 0.72],
      [19.5, 20.6, -1.05, 1.2, 0.72],
    ]),
  ),
]

// Level of the deck or gangway below a visitor, undefined beside them.
export function boatHeight(x: number, z: number) {
  if (x < -620 || x > -260 || z < -45 || z > 25) return
  for (const b of boats) {
    const dx = x - b.x,
      dz = z - b.z
    if (Math.abs(dx) + Math.abs(dz) > 60) continue
    const u = dx * b.cos + dz * b.sin,
      v = dz * b.cos - dx * b.sin
    let best: number | undefined
    for (const [x0, x1, z0, z1, y0, y1 = y0] of b.pieces) {
      if (u < x0 || u > x1 || v < z0 || v > z1) continue
      const y = water + y0 + ((y1 - y0) * (v - z0)) / (z1 - z0)
      if (best === undefined || y > best) best = y
    }
    if (best !== undefined) return best
  }
}
