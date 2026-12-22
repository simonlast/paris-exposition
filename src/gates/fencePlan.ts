// Lines of the board fence and places of the street furniture, in site metres.
// See docs/places/outline.md for the plans and photographs.
export type Point = readonly [x: number, z: number]
// Each run is walked with the street on the left hand of a map, so that the
// outside is +z of every length. x and z are site metres.
export const runs = {
  'Fence Fabert north': [
    [-121.5, 224],
    [-125.4, 226],
    [-125.4, 232.5],
  ],
  'Fence Fabert Italy': [
    [-124, 236],
    [-125.4, 237.5],
    [-125.4, 272],
    [-124.95, 283],
    [-124.95, 290.2],
  ],
  'Fence Fabert middle': [
    [-124.95, 303.47],
    [-124.95, 314.5],
    [-125.4, 327],
    [-125.4, 413],
    [-121, 416],
  ],
  'Fence Fabert south': [
    [-124.9, 440.55],
    [-125.4, 446],
    [-125.4, 505.5],
  ],
  'Fence Fabert Grenelle': [
    [-125.4, 507.5],
    [-125.5, 585],
    [-124.5, 586],
    [-81, 586],
    [-70.4, 579.5],
    [-70.4, 576.9],
  ],
  'Fence Grenelle Constantine': [
    [66.5, 578.1],
    [66.5, 580.2],
    [76.5, 587],
    [120, 587],
    [120.7, 586],
    [120.6, 508],
  ],
  'Fence Constantine south': [
    [120.6, 508],
    [120.4, 417.6],
  ],
  'Fence Constantine middle': [
    [120.4, 408.8],
    [120.2, 313.5],
    [117, 310],
  ],
  'Fence Constantine Metro': [
    [114, 308.5],
    [111, 305.5],
    [106.8, 304.2],
  ],
  'Fence Constantine north': [
    [119, 277.5],
    [122.2, 274],
    [122.2, 247],
    [120, 245],
    [95, 245.5],
  ],
  // Plan V as far as x 118. The pavement beyond lies open in A45693S, with two
  // booths on it, so the boards step back behind them and the trees. The plan
  // carries this line across the low quay, where A-144_0029 shows none.
  'Fence Orsay': [
    [106.2, 71.7],
    [118.6, 70.5],
    [118.35, 66.6],
    [150, 63.45],
    [186, 59.85],
    [186, 59.2],
  ],
  // Back of the gardens towards the Champs-Élysées, plan VI. The galleries and
  // the pavilion that filled two of these lengths are not built, so the boards
  // run on behind them.
  'Fence Concorde': [
    [335, -188],
    [333, -193.5],
    [317, -200],
    [290, -209.5],
    [250, -225],
  ],
  'Fence Champs-Élysées': [
    [250, -225],
    [178, -250.5],
    [175.5, -253],
    [145.6, -264],
    [138.3, -259],
  ],
  'Fence Petit Palais': [
    [138.3, -259],
    [139.4, -245],
    [141, -236],
    [139.4, -230],
    [125.8, -227.6],
    [122.8, -230.3],
    [120.5, -229.4],
  ],
  // West side, along the avenue Victor-Emmanuel III, plan VII.
  // Both palaces stand some 9 m too far south in the scene, so the boards stop
  // at their walls. See docs/places/outline.md for the lines behind them.
  'Fence Grand Palais': [
    [-205, -195.1],
    [-207, -190.4],
    [-209.6, -189.4],
    [-212.4, -189.1],
    [-215, -191.4],
    [-218, -195],
  ],
  'Fence Victor-Emmanuel III': [
    [-229.8, -194.9],
    [-246.4, -193.6],
    [-240, -133.8],
    [-239.5, -129.6],
    [-238.2, -116.8],
  ],
  'Fence nº 89': [
    [-240.5, -114.3],
    [-238.9, -101],
  ],
  'Fence Victor-Emmanuel gate': [
    [-236.8, -98.9],
    [-230.7, -94.3],
    [-223.6, -95],
    [-220.5, -92.2],
  ],
  // The banks west of the Pont des Invalides, plans IX to XI. The long straight
  // lengths between these are in `reaches`.
  'Fence Albert east end': [
    [-275.5, -85.6],
    [-280, -90.6],
  ],
  'Fence Albert first street': [
    [-450, -71.5],
    [-452.2, -68.2],
    [-457.9, -67.7],
    [-460.7, -70.4],
  ],
  'Fence Albert second street': [
    [-524.4, -63.1],
    [-526.7, -60.7],
    [-530.7, -60.3],
    [-532.7, -62],
  ],
  'Fence Albert west end': [
    [-660.2, -54],
    [-659.7, -46.9],
    [-666, -45.4],
    [-681, -45.7],
    [-692.8, -34.8],
    [-691.6, -15.1],
  ],
  'Fence Albert gate east': [
    [-580.3, -58.9],
    [-582.4, -58.2],
  ],
  'Fence Albert gate west': [
    [-605.9, -56.5],
    [-608.8, -57.1],
  ],
  'Fence Alma': [
    [-863, 157],
    [-861, 179],
    [-855, 194],
    [-848, 196],
  ],
  'Fence Invalides quay': [
    [-315, 143],
    [-311, 141],
    [-302, 142],
    [-245, 137.5],
    [-243, 133],
    [-243.4, 126.5],
  ],
} as const satisfies Record<string, readonly Point[]>
export type FenceRun = keyof typeof runs
export const fenceRuns = Object.keys(runs) as FenceRun[]

// Straight lengths of the far banks. One stretch of boards is drawn over and over.
export const reaches: readonly (readonly [Point, Point])[] = [
  [
    [-280, -90.6],
    [-351.7, -82.3],
  ],
  [
    [-351.7, -82.3],
    [-450, -71.5],
  ],
  [
    [-460.7, -70.4],
    [-524.4, -63.1],
  ],
  [
    [-532.7, -62],
    [-580.3, -58.9],
  ],
  [
    [-608.8, -57.1],
    [-660.2, -54],
  ],
  [
    [-848, 196],
    [-705, 181],
  ],
  [
    [-705, 181],
    [-549, 165],
  ],
  [
    [-549, 165],
    [-385, 149],
  ],
  [
    [-385, 149],
    [-315, 143],
  ],
]
export const stretch = 24
// Where each copy starts, which way it runs and how far it is drawn out.
export const copies = reaches.flatMap(([[x, z], [X, Z]]) => {
  const l = Math.hypot(X - x, Z - z),
    n = Math.round(l / stretch)
  return Array.from({ length: n }, (_, i) => ({
    x: x + ((X - x) * i) / n,
    z: z + ((Z - z) * i) / n,
    bearing: (Math.atan2(Z - z, X - x) * 180) / Math.PI,
    scale: l / n / stretch,
  }))
})

export function fenceHit(x: number, z: number, pad: number) {
  if (Math.abs(x) < 60 || (x > -240 && ((z < 220 && z > 74) || (z < 38 && z > -91)))) return false
  if (x < -240 && z > -10 && z < 120) return false
  const lines: readonly (readonly Point[])[] =
    x < -240 ? [...Object.values(runs), ...reaches] : Object.values(runs)
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1],
        dx = line[i][0] - a,
        dz = line[i][1] - b
      const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
      if (Math.hypot(x - a - dx * t, z - b - dz * t) < pad + 0.1) return true
    }
  }
  return false
}
// Middle of a run, which is the origin of its form.
export const heart = (k: FenceRun): Point => {
  const line: readonly Point[] = runs[k]
  const x = line.map((p) => p[0]),
    z = line.map((p) => p[1])
  return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...z) + Math.max(...z)) / 2]
}

// The nails are drawn in pieces of this many metres, each only from close by.
export const nailPiece = 16,
  nailReach = 18
export const nailForms = fenceRuns.flatMap((run) => {
  const line: readonly Point[] = runs[run]
  const length = line
    .slice(1)
    .reduce((sum, [x, z], i) => sum + Math.hypot(x - line[i][0], z - line[i][1]), 0)
  return Array.from({ length: Math.ceil(length / nailPiece) }, (_, piece) => ({
    name: `Nails ${run} ${piece}`,
    run,
    piece,
  }))
})

// Gas lamps placed by the solved cameras of A47114 and A48046S.
export const lamps: readonly Point[] = [
  [138.79, 300.66],
  [127.4, 300.34],
  [-126, 313.69],
  [-126, 286.67],
]
// Stair of the Métro Invalides, from A47114.
export const metro = { x: 105.4, z: 301.4 }
