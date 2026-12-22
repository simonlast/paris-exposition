import type { Planting } from './foliage.ts'
import { clearGround } from './model.ts'

// Closed canopy on both banks, read off the vertical air photograph of
// 24 May 1925 (IGN A-145_0002), where the crowns touch and hide the ground.
// Every row follows the quays, one metre in ten. `at` is z where x is 0 and
// `runs` are spans of x, good to about 2 m. Single trunks cannot be seen
// through the leaves, so they keep the 7.45 m pitch measured in A45403.
export const canopy: { at: number; runs: [number, number][]; low?: boolean }[] = [
  // Cours-la-Reine, upstream. The canopy starts at x 42, but our Japanese
  // house stands some 10 m from its place there, so in A46150S the first
  // trees would show on the wrong side of it.
  { at: -115, runs: [[56, 99]] },
  // A gap where the cameras of A45629 and plate II-55 stood. Before the farm of Berry the
  // row at -130 has young trees in guards instead, see src/outer/plan.ts. Those before
  // Franche-Comté are in src/cours/franchePlan.ts.
  { at: -122.5, runs: [[60, 184], [203, 232]] },
  { at: -130, runs: [[65, 172]] },
  // Between the pavilions and the quay road.
  { at: -97, runs: [[61, 77]] },
  // Our pavilions stand up to 3 m nearer the river than on the photograph, and
  // A45677 and A45691 keep the ground beside the Polish and Swedish basins open.
  { at: -92, runs: [[97, 143]] },
  { at: -86.5, runs: [[150, 232]] },
  // Our drive lies some 3 m nearer the river than on the photograph, so the
  // rows south of it give way.
  // Downstream: north of the drive, between the drive and the first
  // pavilions, the wide wood between the two lines of pavilions, the river
  // side, and the quay below the road.
  {
    at: -175,
    runs: [
      [-207, -150],
      [-140, -108],
    ],
  },
  { at: -167, runs: [[-207, -108]] },
  {
    at: -148.5,
    runs: [
      [-210, -140],
      [-118, -36],
    ],
  },
  {
    at: -141.5,
    runs: [
      [-210, -140],
      [-118, -70],
    ],
  },
  {
    at: -134.5,
    runs: [
      [-210, -140],
      [-112, -76],
    ],
  },
  {
    at: -125.5,
    runs: [
      [-205, -148],
      [-112, -36],
    ],
  },
  {
    at: -117.5,
    runs: [
      [-207, -141],
      [-112, -36],
    ],
  },
  { at: -109.5, runs: [[-207, -36]] },
  { at: -91.5, runs: [[-207, -66]] },
  { at: -84.5, runs: [[-207, -128]] },
  // On the low platform beside the water.
  { at: -73.6, runs: [[-211, -157]], low: true },
  { at: -62.5, runs: [[-211, -157]], low: true },
  // Quai d'Orsay, upstream of the Pavillon du Vitrail and across the road.
  { at: 60, runs: [[168, 285]] },
  { at: 67.5, runs: [[126, 285]] },
  { at: 75, runs: [[126, 285]] },
  {
    at: 95.5,
    runs: [
      [133, 158],
      [178, 192],
      [200, 285],
    ],
  },
  // Between the quay and the station, on both sides of the esplanade.
  { at: 97.5, runs: [[57, 118]] },
  { at: 104, runs: [[74, 118]] },
  { at: 83, runs: [[-180, -62]] },
  { at: 91, runs: [[-180, -62]] },
  { at: 98, runs: [[-180, -124]] },
]
// Whether a row of closed canopy already covers this spot.
export const inCanopy = (x: number, z: number) =>
  canopy.some(
    ({ at, runs }) => Math.abs(z + 0.1 * x - at) < 4.5 && runs.some(([a, b]) => x > a - 4 && x < b + 4),
  )
const pitch = 7.45
const wave = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}
const open = (x: number, z: number) =>
  clearGround(x, z) &&
  [0, 1, 2, 3, 4, 5].every((k) =>
    clearGround(x + 1.2 * Math.cos(k * 1.0472), z + 1.2 * Math.sin(k * 1.0472)),
  )

// Crowns that the photographs show slimmer: those beside Italy, and the rows
// along the tramway at the Porte d'Orsay, which leave its canvas free (A45693S).
const narrow = (x: number, z: number) =>
  (x > -50 && x < -26 && z > -120 && z < -108) || (x > 104 && x < 170 && Math.abs(z + 0.1 * x - 89.5) < 12.5)

export function canopyTrees(): Planting[] {
  const trees: Planting[] = []
  for (const { at, runs, low } of canopy)
    for (const [from, to] of runs) {
      const n = Math.max(1, Math.round((to - from) / pitch))
      for (let i = 0; i <= n; i++) {
        const k = from + 3 * i - at
        const x = from + ((to - from) * i) / n + 1.4 * (wave(k) - 0.5)
        const z = at - 0.1 * x + 1.4 * (wave(k + 5) - 0.5)
        if (!low && !open(x, z)) continue
        trees.push({
          x,
          z,
          height: 16.2 + 3 * wave(k + 9),
          // Boughs beside the Italian hall were kept off its walls.
          width: (0.92 + 0.14 * wave(k + 3)) * (narrow(x, z) ? 0.56 : 1),
          angle: 6.283 * wave(k + 7),
          within: true,
          lift: low ? -5.98 : 0,
        })
      }
    }
  return trees
}
