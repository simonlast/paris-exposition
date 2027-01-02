import trunks from './esplanadeTrees.json' with { type: 'json' }
import type { Planting } from './foliage.ts'
import { clearGround } from '../world/model.ts'
import { court, inEcureuil } from '../places/outer/ecureuilPlan.ts'
import { inPresse } from '../places/outer/pressePlan.ts'

// The four groves beside the esplanade. The official plans of 1931 mark every
// trunk with a small ring. The rings were read off plates 13, 16 and 19 after
// laying them over the air photograph of 24 May 1925, to about half a metre.
// The third number is the share of the ground round a trunk that its crown
// covered in that photograph. Where it is nearly nothing, no tree stood any more.
// The plans leave out four behind the diamond pavilion that the photograph and
// A45560S both show, added here on the lines of their rows.
// So does the last row of the grove by the Sèvres court, along the back of the
// wine hall: the photograph has closed canopy to z 284, and A46334S shows its
// first tree right of the arch.
// The two short rows by the south-east gallery, between two plates, are filled in.
const wave = (n: number) => {
  const v = Math.sin(n * 91.7) * 43758.5453
  return v - Math.floor(v)
}
export const inGrove = (x: number, z: number) =>
  Math.abs(x) > 62 && Math.abs(x) < 128 && z > 229 && z < 582
const wineRow = [
  [67.4, 280.8, 1],
  [72.6, 278.9, 0.95],
  [77.9, 279.1, 1],
  [83.2, 278.9, 0.95],
  [88.6, 279.2, 1],
  [94, 279, 0.9],
]
export function esplanadeTrees(): Planting[] {
  const trees: Planting[] = []
  trunks.concat(wineRow).forEach(([x, planned, cover], i) => {
    // One stands against the south wall of the Écureuil's court, not in it.
    const z = x > court.l && x < court.r && Math.abs(planned - court.s) < 0.7 ? court.s + 0.7 : planned
    if (cover < 0.2) return
    if (
      !inPresse(x, z) &&
      !inEcureuil(x, z) &&
      ![-1, 1].every((k) => clearGround(x + k, z + 1) && clearGround(x + k, z - 1))
    )
      return
    const r = wave(i + x)
    trees.push({
      x,
      z,
      height: (14.4 + 3.4 * wave(r * 23)) * (0.74 + 0.28 * cover),
      // The row in the street is cut back from the wall of the gate court. So is the row by
      // the kiosk on the way in, which pc-esplanade-day shows clear of leaves. One by the press
      // restaurant reached into its back room.
      width:
        (0.74 + 0.14 * wave(r * 9)) *
        (0.6 + 0.46 * Math.sqrt(cover)) *
        ((x > 118 && z > 398 && z < 422) || Math.hypot(x + 102.9, z - 310.4) < 1
          ? 0.6
          : x > -72 && x < 0 && z > 522 && z < 560
            ? z > 530 && z < 545
              ? 0.44
              : 0.62
            : 1),
      angle: 6.283 * wave(r * 31),
    })
  })
  return trees
}
