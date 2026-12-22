import type { Planting } from './foliage.ts'
import { franche } from './cours/franchePlan.ts'
import { provence } from './cours/provencePlan.ts'
import { clearGround } from './model.ts'

// Mature horse chestnuts frame the pavilions on the Cours-la-Reine. These are
// the rows seen in ground photographs, the rest is in `canopy.ts`. The three trunks before
// Monaco stand where the sight lines of A45403 and A46149 cross. A45526 and A45691 show the same row
// beside Sweden and trunks of the river row behind it, placed to about 3 m.
// A45526 also shows the avenue row sheared into a wall beside Sweden, while
// the pair before Monaco keeps its natural crowns. The rest is extrapolated at the measured pitch, and heights are inferred
// from crowns well above the 7.4 m roof of Sweden.
const pitch = 7.45
// Turned so that the drawn panels show between the two trunks, as they do
// in the plate. Their crowns start higher too.
const measured: Record<number, Partial<Planting>> = {
  0: { x: 119.1, z: -123.4, height: 19.4, width: 0.68, angle: 3.2, exact: true },
  1: { x: 127, z: -123.3, height: 19.4, width: 0.68, angle: 1.31, exact: true },
  2: { x: 133.85, z: -123.6, height: 18.2, width: 0.72, angle: 4.4, exact: true },
  // Beside Sweden, by their feet in A46147S. The near one is bare for some 7 m.
  5: { x: 155.4, z: -127.3, height: 20.4 },
  6: { x: 162.1, z: -128.9, height: 23, width: 0.72 },
}
const wave = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}
const open = (x: number, z: number) =>
  [0, 1, 2, 3, 4, 5].every((k) =>
    clearGround(x + 0.7 * Math.cos(k * 1.0472), z + 0.7 * Math.sin(k * 1.0472)),
  )
// Young trees along the road, seen one by one with 3 to 4 m crowns.
const young: [number, number][] = [
  [92, -99],
  [92.3, -103.5],
  [98, -95.5],
  [103, -97],
  [108, -97],
  [113.5, -97],
  [118.5, -98],
  [123, -98.5],
  [128, -98],
  [133, -100],
  [138.5, -100],
  [143.5, -102],
  [148.5, -101.5],
  [153.5, -102],
  [158.5, -103],
]
// Chestnuts about the ring at the Concorde gate, from A47212S. Trunks before the
// ring are placed by their feet. The crowns seen between the piers are set
// back along their line of sight until a tree of ordinary height fits.
const gate: [number, number, number, number][] = [
  [320.5, -155.4, 14.2, 0.86],
  [320.3, -143.4, 11, 0.7],
  [353.7, -138.7, 7.2, 1.05],
  [356.5, -134.5, 7, 1.05],
  [354, -177.1, 10.4, 0.95],
]
export function coursTrees(): Planting[] {
  const trees: Planting[] = []
  for (const [row, z0] of [-111.9, -86.4].entries())
    // The river row is open beside the pavilions. See `canopy.ts`.
    for (let i = row ? 16 : -2; i < 27; i++) {
      const known = row ? undefined : measured[i]
      const x =
        known?.x ??
        119.1 + pitch * i + (row && 3.1) + (i === 0 || i === 1 ? 0 : 0.5 * (wave(i + 40 * row) - 0.5))
      // A45414S and A45546 show both rows 9.7 m from the middle of the Dutch
      // pavilion, so the river row steps in beside it.
      const z = known?.z ?? z0 - 0.1 * x - (row && x > 238 && x < 270 ? 6.2 : 0)
      // Leave gaps where a pavilion, a step or a wall took the place.
      if (!known && !open(x, z)) continue
      const r = wave(i + 71 * row + 9)
      if (!row && i > 2) {
        // Neighbours close up into one face, turned end for end at random.
        trees.push({
          x,
          z,
          height: 17.6 + 0.5 * r,
          width: 0.9,
          angle: 0.0997 + (r > 0.5 ? Math.PI : 0),
          wall: true,
          ...known,
        })
        continue
      }
      trees.push({
        x,
        z,
        height: 16.6 + 2.6 * r,
        width: 0.9 + 0.14 * wave(r * 9),
        angle: 6.283 * wave(r * 31),
        ...known,
      })
    }
  for (const [i, [x, z]] of young.entries())
    if (open(x, z))
      trees.push({ x, z, height: 6.3 + 1.5 * wave(i + 3), width: 0.95, angle: 6.283 * wave(i + 60) })
  for (const [i, [x, z, height, width]] of gate.entries())
    if (open(x, z)) trees.push({ x, z, height, width, angle: 6.283 * wave(i + 80) })
  // Young chestnuts right before the Provence front, by their feet in A46128S,
  // A46192S and A73815X. They fork at 3 m and let the walls show through.
  const lean = (5.71 * Math.PI) / 180
  for (const [i, u] of provence.trees.entries())
    trees.push({
      x: provence.site.x + u * Math.cos(lean) + 2.1 * Math.sin(lean),
      z: provence.site.z - u * Math.sin(lean) + 2.1 * Math.cos(lean),
      height: 14.2 + 1.8 * wave(i + 90),
      width: 0.6,
      angle: 6.283 * wave(i + 104),
    })
  // The row before the house of Franche-Comté and the two that shade the
  // restaurant behind it, on plan VI.
  for (const [i, [u, v]] of franche.trees.entries())
    trees.push({
      x: franche.site.x + u * Math.cos(lean) + v * Math.sin(lean),
      z: franche.site.z - u * Math.sin(lean) + v * Math.cos(lean),
      height: 14.6 + 2.4 * wave(i + 120),
      width: v > -9 ? 0.42 : 0.82,
      angle: 6.283 * wave(i + 134),
    })
  return trees
}
