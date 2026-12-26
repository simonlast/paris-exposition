// The pavilion of the publisher Georges Crès et Cie, I 17 on plan IV of the report. Walls are read
// from the plan, heights through the solved camera of the ministry's photograph 00158918, which
// shows the front mirrored: A46181X has the door on the right. Site metres. Plain data, no three.js.
export const axis = 205
// Three wedges stand out from the front, narrow and rounded at the nose. `out` is the plain outer
// side of the end ones, `at` the middle of the nose.
export const wedges = [
  { at: 200.07, nose: 11.4, north: 199.65, south: 201.3 },
  { at: axis, nose: 11, north: 204.25, south: 205.75 },
  { at: 209.93, nose: 11.4, north: 208.7, south: 210.35 },
] as const
export const half = 0.42
export const front = 14.4
export const wing = { l: 14.5, r: 20.6, far: 7, near: 5.15 }
export const attic = { l: 14.95, r: 19.7, half: 3.95 }
export const back = { r: 23.5, half: 4.1 }
// Behind it a wall in two layers with flowers between them, the inner one climbing in steps from
// both corners: right edge of A45532S. A step is its half width and its top; the lowest stands on
// the roofs of the porches.
export const terrace = {
  l: 23.5,
  r: 24.4,
  half: 4.2,
  low: 3.85,
  in: 22.9,
  steps: [
    [5.38, 4.12],
    [5.15, 4.38],
    [4.86, 4.65],
  ],
} as const
// The walled lawn at the back, with a round bay at each end. Plan IV and the vertical photograph.
export const yard = { l: 24.55, r: 30, half: 4.05, mid: 27.2, bay: 1.95, thick: 0.34, h: 0.5 } as const
export const heights = {
  wedge: 5.33,
  frieze: [4.18, 4.76],
  bay: 4.85,
  wing: 4.45,
  eave: 2.9,
  slope: 6.05,
  attic: 6.65,
  step: 6.35,
  back: 4.2,
  flat: 4.6,
  porch: 3.85,
} as const
// Openings on the slanted sides, by distance from the site's west, and the doors between them.
export const window = { l: 12.08, r: 13.55, b: 0.62, t: 2.52 }
export const doors = [
  { z: 202.88, name: '' },
  { z: 207.12, name: 'ENTRÉE' },
] as const
export const door = { half: 0.75, b: 0.13, t: 2.5 }
// Round flower tubs under the noses.
export const tub = 0.95

export function cresHit(x: number, z: number, pad: number) {
  const v = Math.abs(z - axis)
  if (x > front - pad && x < wing.r + pad && v < wing.far + pad) return true
  if (x > front && x < back.r + pad && v < 6.8 + pad && v < 6.8 + 1.4 * pad - 1.033 * (x - 21.6))
    return true
  for (const w of wedges) {
    if (Math.hypot(x - w.nose - 0.3, z - w.at) < tub + pad) return true
    const t = Math.max(0, Math.min(1, (x - w.nose) / (front - w.nose)))
    const [a, b] = [w.at - half + (w.north - w.at + half) * t, w.at + half + (w.south - w.at - half) * t]
    if (x > w.nose && x < front && z > a - pad && z < b + pad) return true
  }
  return false
}
