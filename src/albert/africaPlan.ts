import { frames, plots, toPlate, toSite } from './plan.ts'

// French West and Equatorial Africa, on plate XI. Plain data, metres of the
// plate: x east, z south. Heights are read from A45405 with the camera solved
// on the plan, and from A45443S and A45444S for the east side.
const [x, z] = toSite('XI', 0, 0)
const [mx, mz] = toSite('XI', 32.4, -0.5)
export const africa = {
  x,
  z,
  box: { x: mx, z: mz }, // middle of the plot
  bearing: frames.XI.bearing,
  axis: -0.65, // of the west porch
  floor: 0.95,
  peak: 21.8,
  outline: plots.A146.outline,
} as const
export const fromAfrica = (u: number, v: number) => toSite('XI', u, v)
// Inside the walls, or within `pad` of them.
export function africaHit(px: number, pz: number, pad: number) {
  const [u, v] = toPlate('XI', px, pz),
    line = africa.outline
  let inside = false,
    near = Infinity
  for (let i = 0; i < line.length; i++) {
    const [a, b] = line[i],
      [c, d] = line[(i + 1) % line.length]
    if (b > v !== d > v && u < a + ((v - b) * (c - a)) / (d - b)) inside = !inside
    const t = Math.max(0, Math.min(1, ((u - a) * (c - a) + (v - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)))
    near = Math.min(near, Math.hypot(u - a - t * (c - a), v - b - t * (d - b)))
  }
  return inside || near < pad
}
type Panel = { x: number; y: number; w: number; h: number }
// The west doorway: half width and top of each frame, from the outside in.
export const porch = {
  foot: 2.62,
  step: 0.12,
  depth: 0.36, // of the carved band behind the front
  sunk: 0.1,
  frame: [4.7, 8.05],
  rings: [
    [4.62, 7.96],
    [4.54, 7.87],
    [3.2, 6.35],
  ],
  inner: [
    [3, 6.15],
    [2.8, 5.95],
  ],
  mouth: [2.5, 5.45],
  // Sideways from the axis to the south.
  panels: [
    { x: 0, y: 6.6, w: 6.5, h: 0.92 },
    ...[-1, 1].flatMap((s) => [
      { x: s * 3.89, y: 6.7, w: 0.93, h: 0.84 },
      { x: s * 3.89, y: 2.85, w: 0.93, h: 3.57 },
    ]),
  ] as Panel[],
} as const satisfies Record<string, unknown>
// Sunk panels with animals. x runs to the right as each front is seen, from
// the axis of its door.
export const beasts: (Panel & { side: 'west' | 'east'; cast: string })[] = [
  { side: 'west', cast: 'africa-whale', x: -4.35, y: 1.25, w: 1.6, h: 1.22 },
  { side: 'west', cast: 'africa-elephant', x: 4.35, y: 1.25, w: 1.6, h: 1.22 },
  { side: 'east', cast: 'africa-lion', x: -2.74, y: 1.25, w: 1.72, h: 1.22 },
  { side: 'east', cast: 'africa-hippo', x: 2.74, y: 1.25, w: 1.72, h: 1.22 },
]
export const masks = { out: 2.8, y: 7.1, w: 0.94, h: 0.86 }
export const frieze: Panel = { x: 0, y: 7.12, w: 4, h: 0.8 }
// Beds of the west terrace, as drawn, moved to where A45405 shows them.
const [dx, dz] = [-1.5, 0.3]
const at = (list: number[][]) => list.map(([a, b]) => [a + dx, b + dz] as [number, number])
export const beds = [
  {
    line: at([[19.1, -12.9], [19.1, -12.1], [15.9, -12.1], [15.9, -11.4], [12.8, -11.4], [12.8, -10.3], [9.6, -10.3], [9.6, -8]]),
    piers: at([[19.5, -12.8], [10.1, -8.4]]),
  },
  { line: at([[10.7, -8], [13.4, -5.3], [13.4, -4.2]]), piers: at([[13.75, -4.3]]) },
  { line: at([[8.3, 9.3], [8.3, 7.9], [9.7, 7.9], [13.3, 4.3], [13.3, 3.3]]), piers: at([[8.9, 8.4], [13.7, 3.3]]) },
]
export const vases = at([[10.1, -8.4], [13.75, -4.3], [8.9, 8.4], [13.7, 3.3]])
// Where the casts of tools/africa.py stand: plate metres, foot and the bearing
// of the wall. `back` is how far the ground of the carving lies behind it. The
// south wing's west end is hidden in every plate and repeats the north one.
type Cast = { cast: string; u: number; v: number; y: number; bearing: number }
const west = (cast: string, x: number, y: number, back: number): Cast => ({ cast, u: 19.1 + back, v: africa.axis + x, y, bearing: 90 })
const east = (cast: string, x: number, y: number, back: number): Cast => ({ cast, u: 45.7 - back, v: -x, y, bearing: 270 })
const band = porch.depth + porch.sunk
export const casts: Cast[] = [
  west('africa-fruit', 0, 6.6, band),
  west('africa-rose-north', -3.89, 6.7, band),
  west('africa-rose-south', 3.89, 6.7, band),
  west('africa-serpent-north', -3.89, 2.85, band),
  west('africa-serpent-south', 3.89, 2.85, band),
  west('africa-whale', -4.35, 1.25, 0.2),
  west('africa-elephant', 4.35, 1.25, 0.2),
  east('africa-lion', -2.74, 1.25, 0.17),
  east('africa-hippo', 2.74, 1.25, 0.17),
  east('africa-signs', 0, 7.12, 0.05),
  east('africa-mask', masks.out, 7.07, 0.05),
  east('africa-mask', -masks.out, 7.07, 0.05),
  { cast: 'africa-mask', u: 24.94, v: -10.47, y: 6.72, bearing: 90 },
  { cast: 'africa-hippo', u: 24.97, v: -10.52, y: 1.25, bearing: 90 },
  { cast: 'africa-mask', u: 24.94, v: 9.68, y: 6.72, bearing: 90 },
  { cast: 'africa-hippo', u: 24.97, v: 9.63, y: 1.25, bearing: 90 },
  { cast: 'africa-mask', u: 36.86, v: 9.68, y: 6.72, bearing: 270 },
  { cast: 'africa-hippo', u: 36.83, v: 9.59, y: 1.25, bearing: 270 },
]
