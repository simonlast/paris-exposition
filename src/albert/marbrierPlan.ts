import type { P } from '../outer/alsace.ts'

// The marble mason's house beside the graveyard, A 120 on plate IX, in metres of that plate: x runs
// east, z south to the river. The outline is that of the plan of the church and its graveyard.
// Notice 00159200, solved on the east gate, gives the front to the street and the end to the
// graves. Its flat roof 8 m up and the rounded side to the river are on air photograph A-144_0024.
export const corners: P[] = [
  [45.05, 6.8],
  [47.3, 6.8],
  [48.0, 7.08],
  [48.7, 7.2],
  [49.4, 7.08],
  [50.05, 6.72],
  [50.6, 6.3],
  [53.4, 4.55],
  [53.4, 2.2],
  [45.05, 2.2],
]
export const levels = {
  base: 0.42,
  band: [3.52, 3.68],
  floor: [4.2, 4.3],
  eave: [7.35, 7.52],
  top: 8.05,
} as const
export type Opening = {
  edge: number
  l: number
  r: number
  y0: number
  y1: number
  bars: [number, number]
}
// Openings on each edge of the outline, from its first corner. Edge 8 is the street, 9 the graves.
export const openings: readonly Opening[] = [
  // Show window beside the graveyard, a second one, and one at the far end (plan).
  { edge: 8, l: 6.65, r: 8.05, y0: 1.5, y1: 3.15, bars: [1, 1] },
  { edge: 8, l: 4.4, r: 5.9, y0: 1.5, y1: 3.15, bars: [2, 1] },
  { edge: 8, l: 0.25, r: 1.5, y0: 1.5, y1: 3.15, bars: [2, 1] },
  // The upper floor.
  { edge: 8, l: 5.15, r: 5.9, y0: 4.9, y1: 6.35, bars: [2, 3] },
  { edge: 8, l: 2.1, r: 2.85, y0: 4.9, y1: 6.35, bars: [2, 3] },
  { edge: 8, l: 0.5, r: 1.25, y0: 4.9, y1: 6.35, bars: [2, 3] },
  // To the graves.
  { edge: 9, l: 1.9, r: 3.6, y0: 0.95, y1: 3.35, bars: [2, 1] },
  { edge: 9, l: 2.0, r: 2.75, y0: 4.9, y1: 6.35, bars: [2, 3] },
  // Along the river, where the plan draws glass (heights inferred).
  { edge: 0, l: 0.35, r: 1.95, y0: 1.5, y1: 3.15, bars: [2, 1] },
  ...[1, 2, 3, 4].map((edge) => ({
    edge,
    l: 0.07,
    r: 0.66,
    y0: 1.5,
    y1: 3.15,
    bars: [1, 1] as [number, number],
  })),
]
// The half-round balcony over the second window.
export const balcony = { x: 48.55, r: 0.86, y: [4.02, 4.3, 4.88] } as const
export function marbrierHit(x: number, z: number, pad: number) {
  if (x < 44 || x > 54.4 || z < 1.2 || z > 8.2) return false
  let inside = false
  const n = corners.length
  for (let i = 0; i < n; i++) {
    const [a, b] = [corners[i], corners[(i + 1) % n]]
    if (a[1] > z !== b[1] > z && x < a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]))
      inside = !inside
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const t = Math.min(
      1,
      Math.max(0, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / l ** 2),
    )
    if (Math.hypot(x - a[0] - (b[0] - a[0]) * t, z - a[1] - (b[1] - a[1]) * t) < pad) return true
  }
  return inside
}
