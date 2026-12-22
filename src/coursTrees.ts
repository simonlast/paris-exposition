import type { Planting } from './foliage.ts'
import { walkable } from './model.ts'

// Two rows of mature horse chestnuts frame the pavilions on the
// Cours-la-Reine. The trunks at (119.1, -123.5) and (126.5, -124.5) are
// measured in A45403, before Monaco. A45526 and A45691 show the same row
// beside Sweden and trunks of the river row behind it, placed to about 3 m.
// A45526 also shows the avenue row sheared into a wall beside Sweden, while
// the pair before Monaco keeps its natural crowns. The rest is extrapolated at the measured pitch, and heights are inferred
// from crowns well above the 7.4 m roof of Sweden.
const pitch = 7.45
// Turned so that the drawn panels show between the two trunks, as they do
// in the plate. Their crowns start higher too.
const measured: Record<number, Partial<Planting>> = {
  0: { height: 19.4, width: 0.68, angle: 3.2, exact: true },
  1: { height: 19.4, width: 0.68, angle: 1.31, exact: true },
}
const wave = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}
const open = (x: number, z: number) =>
  [0, 1, 2, 3, 4, 5].every((k) => walkable(x + 0.7 * Math.cos(k * 1.0472), z + 0.7 * Math.sin(k * 1.0472)))
// The rest of the wood, read off the vertical air photograph of May 1925
// (IGN A-145_0002) as runs of closed canopy. Every row follows the quay, one
// metre in ten. `at` is z where x is 0. Single trunks cannot be seen through
// the leaves, so they keep the pitch of the measured row.
const rows: { at: number; runs: [number, number][] }[] = [
  // Behind Japan and up to the measured row. The canopy starts at x 42, but
  // our house stands some 15 m from its place there, so in A46150S the first
  // trees would show on the wrong side of it.
  { at: -115, runs: [[56, 99]] },
  { at: -122.5, runs: [[60, 232]] },
  { at: -130, runs: [[65, 137]] },
  // Between the pavilions and the quay road.
  { at: -97, runs: [[61, 77]] },
  // Our pavilions stand up to 3 m nearer the river than on the photograph.
  { at: -93.5, runs: [[97, 178], [184, 232]] },
  { at: -87.5, runs: [[165, 178], [195, 201], [216, 226]] },
]
// Young trees along the road, seen one by one with 3 to 4 m crowns.
const young: [number, number][] = [
  [92, -99], [92.3, -103.5], [98, -95.5], [103, -97], [108, -97], [113.5, -97], [118.5, -98], [123, -98.5],
  [128, -98], [133, -100], [138.5, -100], [143.5, -102], [148.5, -101.5], [153.5, -102], [158.5, -103],
]
export function coursTrees(): Planting[] {
  const trees: Planting[] = []
  for (const [row, z0] of [-111.9, -86.4].entries())
    // The river row is open beside the pavilions. See `rows`.
    for (let i = row ? 16 : -2; i < 27; i++) {
      const x = 119.1 + pitch * i + (row && 3.1) + (i === 0 || i === 1 ? 0 : 0.5 * (wave(i + 40 * row) - 0.5))
      const z = z0 - 0.1 * x
      // Leave gaps where a pavilion, a step or a wall took the place.
      if (!open(x, z)) continue
      const r = wave(i + 71 * row + 9)
      if (!row && i > 1) {
        // Neighbours close up into one face, turned end for end at random.
        trees.push({ x, z, height: 17.6 + 0.5 * r, width: 0.9, angle: 0.0997 + (r > 0.5 ? Math.PI : 0), wall: true })
        continue
      }
      trees.push({ x, z, height: 16.6 + 2.6 * r, width: 0.9 + 0.14 * wave(r * 9), angle: 6.283 * wave(r * 31), ...(row ? undefined : measured[i]) })
    }
  for (const { at, runs } of rows)
    for (const [from, to] of runs) {
      const n = Math.max(1, Math.round((to - from) / pitch))
      for (let i = 0; i <= n; i++) {
        const k = from + 3 * i - at
        const x = from + ((to - from) * i) / n + 1.4 * (wave(k) - 0.5)
        const z = at - 0.1 * x + 1.4 * (wave(k + 5) - 0.5)
        if (open(x, z)) trees.push({ x, z, height: 16.2 + 3 * wave(k + 9), width: 0.92 + 0.14 * wave(k + 3), angle: 6.283 * wave(k + 7) })
      }
    }
  for (const [i, [x, z]] of young.entries())
    if (open(x, z)) trees.push({ x, z, height: 6.3 + 1.5 * wave(i + 3), width: 0.95, angle: 6.283 * wave(i + 60) })
  return trees
}
