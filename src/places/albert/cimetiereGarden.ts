import { bush, conifer, hedge, sow } from '../../plants/gardens.ts'
import { group } from '../../kit/kit.ts'
import { along } from './cimetiereGates.ts'
import { alley, edge, sides } from './cimetierePlan.ts'

// Planting of the graveyard. A clipped hedge stands behind the trellis on every side (the plan and
// the view of the west gate). A45615S shows flowers in the troughs along the alley and
// shrubs heaped between the tombs with the gable and the pall.
export function cimetiereGarden() {
  for (const line of [edge, ...sides])
    for (const { a, l, turn } of along(line)) {
      // Behind the fence is towards the graves. The outer line runs against the clock.
      const inward = line === edge ? -0.32 : 0.32
      group(a[0], 0, a[1], turn, () => hedge(l / 2, inward, l - 0.1, 0.4, 0.82))
    }
  // Two dark columns of yew beside the church (view of the west gate).
  conifer(27.2, 4.6, 0.36, 3.1)
  conifer(28.7, 6.75, 0.38, 3.4)
  // A laurel by the tomb of the Robin family.
  bush(30.75, 5.0, 0.42, 1.05)
  // Shrubs before the wide stone and at the feet of the pall.
  const z = alley.north
  bush(27.25, z - 1.35, 0.42, 1.2)
  bush(27.75, z - 0.6, 0.34, 1.05)
  bush(26.95, z - 0.5, 0.28, 0.95)
  bush(29.55, z - 1.9, 0.36, 1.1)
  // Troughs and pots.
  const trough = (x0: number, x1: number, y: number, at: number, colour: number, size: number) => {
    const n = Math.round((x1 - x0) / 0.12)
    sow(
      'daisy',
      Array.from({ length: n }, (_, i): [number, number, number, number, number] => [
        x0 + ((i + 0.5) * (x1 - x0)) / n,
        y,
        at + 0.04 * Math.sin(i * 2.3),
        size * (0.85 + 0.3 * Math.abs(Math.sin(i * 1.7))),
        colour,
      ]),
    )
  }
  trough(25.5, 26.62, 0.57, z - 0.16, 0xb894a2, 0.3)
  trough(28.15, 28.75, 0.43, z - 0.14, 0xd9cf9a, 0.28)
  sow('geranium', [[36.27, 0.62, z - 0.45, 0.3, 0xa5453a]])
}
