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
    [117.4, 277.5],
    [120.45, 274],
    [120.45, 247],
    [118.1, 245],
    [95, 245.5],
  ],
  // Plan V, out past both footbridges of the Pavillon du Vitrail, which open
  // inside the fair. The pavement further on lies open in A45693S, with two booths
  // on it that hide the last of this line, so the boards step back behind them and
  // the trees. The plan carries the line across the low quay, where A-144_0029
  // shows none.
  'Fence Orsay': [
    [106.2, 71.7],
    [127.6, 69.63],
    [127.3, 65.71],
    [150, 63.45],
    [186, 59.85],
    [186, 59.2],
  ],
  // Back of the gardens towards the Champs-Élysées, plan VI. The galleries and
  // the pavilion that filled two of these lengths are not built, so the boards
  // run on behind them.
  'Fence Concorde': [
    [329.9, -178.9],
    [328.3, -184.4],
    [313.1, -190.9],
    [287.5, -200.3],
    [249.6, -215.8],
  ],
  'Fence Champs-Élysées': [
    [249.6, -215.8],
    [181.3, -241.1],
    [179, -243.6],
    [150.6, -254.6],
    [143.2, -249.6],
  ],
  'Fence Petit Palais': [
    [143.2, -249.6],
    [143.4, -235.7],
    [144.4, -226.8],
    [141.3, -220.7],
  ],
  // The back of the architects' club closes the ground in between.
  'Fence behind the club': [
    [129, -218.9],
    [126.4, -221.1],
    // Plan VI runs on to (65.5, -196), where it meets the pale wall of the main gate.
    [67.3, -197.1],
  ],
  // West side, along the avenue Victor-Emmanuel III, plan VII.
  // The boards start at the wall of the Grand Palais.
  'Fence Grand Palais': [
    [-191.4, -194.4],
    [-191.5, -190.6],
    [-195.1, -186.5],
    [-199.5, -186.1],
    [-200.5, -183.7],
    [-202.4, -179.1],
    [-205, -178.1],
    [-207.7, -177.8],
    [-210.3, -180],
    [-213.3, -183.4],
    [-214.1, -184.4],
  ],
  'Fence Victor-Emmanuel III': [
    [-214.1, -184.4],
    [-224.9, -183.2],
    [-241.2, -181.8],
    [-234.5, -123.9],
    [-234, -119.9],
    [-232.7, -107.5],
  ],
  'Fence nº 89': [
    [-234.9, -105.1],
    [-233.3, -92.2],
  ],
  'Fence Victor-Emmanuel gate': [
    [-231.2, -90.2],
    [-225.2, -85.8],
    [-218.2, -86.5],
    [-215.1, -83.8],
  ],
  // The banks west of the Pont des Invalides, plans IX to XI. The long straight
  // lengths between these are in `reaches`.
  'Fence Albert east end': [
    [-275.5, -81.6],
    [-280, -86.6],
  ],
  'Fence Albert first street': [
    [-450, -67.5],
    [-452.2, -64.2],
    [-457.9, -63.7],
    [-460.7, -66.4],
  ],
  'Fence Albert second street': [
    [-524.4, -59.1],
    [-527.4, -58.8],
    [-531.4, -58.2],
    [-533.4, -59.8],
  ],
  'Fence Albert west end': [
    [-660.6, -47.4],
    [-659.8, -40.3],
    [-666.1, -38.6],
    [-681.1, -38.4],
    [-692.5, -27.1],
    [-690.6, -7.5],
  ],
  'Fence Albert gate east': [
    [-580.9, -55.1],
    [-583, -54.3],
  ],
  'Fence Albert gate west': [
    [-606.4, -51.8],
    [-609.3, -52.3],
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
// The pale wall from there to the last gateway of the Porte d'Honneur, plan VII. It bends
// round the corner of the Petit Palais.
export const gardenWall: readonly Point[] = [
  [67.3, -197.1],
  [61.6, -196.9],
  [59.1, -196.1],
  [57.2, -195.6],
  [55.2, -195.3],
  [52.9, -195.1],
  [49.8, -195.2],
  [47.5, -195.5],
  [46.3, -195.8],
  [35.7, -195.8],
]
export const fenceRuns = Object.keys(runs) as FenceRun[]

// Straight lengths of the far banks. One stretch of boards is drawn over and over.
export const reaches: readonly (readonly [Point, Point])[] = [
  [
    [-280, -86.6],
    [-351.7, -78.3],
  ],
  [
    [-351.7, -78.3],
    [-450, -67.5],
  ],
  [
    [-460.7, -66.4],
    [-524.4, -59.1],
  ],
  [
    [-533.4, -59.8],
    [-580.9, -55.1],
  ],
  [
    [-609.3, -52.3],
    [-660.6, -47.4],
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
  const walled = x > 36 && x < 68 && z > -199 && z < -193
  if ((Math.abs(x) < 60 && !walled) || (x > -240 && ((z < 220 && z > 74) || (z < 38 && z > -91))))
    return false
  if (x < -240 && z > -10 && z < 120) return false
  const lines: readonly (readonly Point[])[] =
    x < -240
      ? [...Object.values(runs), ...reaches]
      : walled
        ? [runs['Fence behind the club'], gardenWall]
        : Object.values(runs)
  // Each step of a visitor asks, so only what runs through the square around is looked at.
  const i = Math.floor(x / square),
    j = Math.floor(z / square),
    key = ((i + 512) * 1024 + j + 512) * 4 + (x < -240 ? 0 : walled ? 1 : 2)
  let near = squares.get(key)
  if (!near) {
    const [u, v] = [(i + 0.5) * square, (j + 0.5) * square]
    near = lines
      .flatMap((line) => line.slice(1).map((to, n) => [line[n], to] as const))
      .filter(([from, to]) => away(u, v, from, to) < square * Math.SQRT1_2 + most)
    squares.set(key, near)
  }
  if (pad > most - 0.1) throw Error(`No fence is looked for ${pad} m away`)
  return near.some(([from, to]) => away(x, z, from, to) < pad + 0.1)
}
const square = 16
// No body is wider, in metres.
const most = 2
const squares = new Map<number, (readonly [Point, Point])[]>()
function away(x: number, z: number, [a, b]: Point, to: Point) {
  const dx = to[0] - a,
    dz = to[1] - b
  const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(x - a - dx * t, z - b - dz * t)
}
// Middle of a run, which is the origin of its form.
export const heart = (k: FenceRun): Point => {
  const line: readonly Point[] = runs[k]
  const x = line.map((p) => p[0]),
    z = line.map((p) => p[1])
  return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...z) + Math.max(...z)) / 2]
}

// The nails come in pieces of this many metres.
export const nailPiece = 16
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
  [134.4, 301.18],
  [120.6, 300.73],
  [-126, 313.69],
  [-126, 286.67],
]
// Stair of the Métro Invalides, from A47114.
export const metro = { x: 105.4, z: 301.4 }
