import type { Planting } from './foliage.ts'
import { alpes } from '../places/cours/alpesPlan.ts'
import { franche } from '../places/cours/franchePlan.ts'
import { provence } from '../places/cours/provencePlan.ts'
import { clearGround } from '../world/model.ts'

// Trees of the Cours-la-Reine that the plans do not show. The rows are in northTrees.ts.
const wave = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}
const open = (x: number, z: number) =>
  [0, 1, 2, 3, 4, 5].every((k) =>
    clearGround(x + 0.7 * Math.cos(k * 1.0472), z + 0.7 * Math.sin(k * 1.0472)),
  )
// Chestnuts about the ring at the Concorde gate, from A47212S. Trunks before the
// ring are placed by their feet. The crowns seen between the piers are set
// back along their line of sight until a tree of ordinary height fits.
const gate: [number, number, number, number][] = [
  [317, -133.2, 12.8, 0.7],
  [301.5, -161.9, 12.3, 0.8],
  [356, -127.7, 8.4, 1.05],
  [359.2, -122.8, 8.2, 1.05],
  [356.3, -172.5, 12.1, 0.95],
  // The dark one that sets off the statue. CNAM-II-23 and A47212S give its
  // height and place together, 1.6 m from a trunk on plan VI.
  [352.7, -148.2, 11, 0.9],
]
// The dark mass left of Belgium in A47136S, across the drive. The air photograph
// ends 2 m short of it. Direction and height are measured, the distance is taken
// from the row that plan VI shows beside it. The second stands before the wing of the
// Élégance and the third on the trunk that plan VII draws, both on the same line of sight.
const drive: [number, number, number, number][] = [
  [36.4, -171, 19.8, 0.8],
  [41.3, -175.2, 22.2, 0.82],
  [39.6, -164.2, 13.9, 0.77],
]
// Three slim ones before Belgium's low gallery, by their trunks in A47136S. The slanted
// air photograph gives the distance. They are not on plan VII.
const belgian: [number, number, number, number][] = [
  [42.4, -122.2, 9.4, 0.7],
  [47.9, -122.3, 9.9, 0.75],
  [54.3, -122.4, 11.8, 0.8],
]
export function coursTrees(): Planting[] {
  // The third trunk before Monaco, by the fountain, traced from A46149.
  const trees: Planting[] = [
    { x: 131.87, z: -115.33, height: 16.41, width: 1, angle: 0, exact: true, traced: 2 },
  ]
  for (const [i, [x, z, height, width]] of [...gate, ...drive, ...belgian].entries())
    if (open(x, z))
      trees.push({
        x,
        z,
        height,
        width,
        angle: 6.283 * wave(i + 80),
        // Beside the camera of A45401S, which has the golden youth clear against the sky.
        ...(x === 317 && { width: 0.55, angle: 2.094 }),
        // CNAM-III-5 sees the loggia of the Élégance under its boughs.
        ...(x === 41.3 && { high: true }),
      })
  // Young chestnuts right before the Provence front, by their feet in A46128S,
  // A46192S and A73815X. They fork at 3 m and let the walls show through.
  const lean = (5.71 * Math.PI) / 180
  // Three of them are traced; the others are the same three, turned.
  const feet = [
    [252.6, -145.3],
    [258, -146.2],
    [263.25, -146.72],
    // Only A46128S has this one.
    [268, -147.5],
  ]
  // Two chestnuts frame the well in A45647S, their boughs across its upper corners. In A45671S
  // their round crowns stand no higher than the end of the roof. Fitted to both.
  const frame: Record<number, Partial<Planting>> = {
    44.6: { height: 11.43, width: 0.536, angle: 3.527 },
    49.8: { height: 10.92, width: 0.436, angle: 1.664 },
  }
  for (const [i, u] of provence.trees.entries()) {
    const foot = feet[i - 1]
    trees.push({
      x: foot?.[0] ?? provence.site.x + u * Math.cos(lean) + 2.1 * Math.sin(lean),
      z: foot?.[1] ?? provence.site.z - u * Math.sin(lean) + 2.1 * Math.cos(lean),
      height: i < 4 && foot ? 15.06 : 14.2 + 1.8 * wave(i + 90),
      width: 1,
      angle: i < 4 && foot ? 0 : 6.283 * wave(i + 104),
      ...(frame[u] ?? { traced: (5 + ((i + 2) % 3)) as 5 | 6 | 7 }),
      ...(foot && { exact: true, seen: true }),
      ...(frame[u] && { exact: true }),
    })
  }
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
  // Chestnuts within the garden of the Alpes-Maritimes, by their feet in A45538
  // and on plan VI. The two before the terrace leave its paving in the sun, and the
  // two behind close the view up to the top of the plate.
  const seen = [
    [16.5, 0.36, 3.53],
    [22, 0.6, 0.39],
    [18.5, 0.95, 1.2],
    [18, 0.95, 2.4],
  ]
  for (const [i, [u, v]] of alpes.trees.entries())
    trees.push({
      x: alpes.site.x + u * Math.cos(lean) + v * Math.sin(lean),
      z: alpes.site.z - u * Math.sin(lean) + v * Math.cos(lean),
      height: seen[i][0],
      width: seen[i][1],
      angle: seen[i][2],
      exact: true,
    })
  return trees
}
