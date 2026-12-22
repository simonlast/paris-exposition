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
    [120.4, 418.4],
  ],
  'Fence Constantine middle': [
    [120.4, 404.2],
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
} as const satisfies Record<string, readonly Point[]>
export type FenceRun = keyof typeof runs
export const fenceRuns = Object.keys(runs) as FenceRun[]

export function fenceHit(x: number, z: number, pad: number) {
  if (Math.abs(x) < 60 || z < 220) return false
  for (const k of fenceRuns) {
    const line: readonly Point[] = runs[k]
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

// Gas lamps placed by the solved cameras of A47114 and A48046S.
export const lamps: readonly Point[] = [
  [138.79, 300.66],
  [127.4, 300.34],
  [-126, 313.69],
  [-126, 286.67],
]
// Stair of the Métro Invalides, from A47114.
export const metro = { x: 105.4, z: 301.4 }
