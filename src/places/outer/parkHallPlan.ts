// The hall of the amusement park on the left bank, plot 60, just west of the Pont des Invalides.
// The slanted air photograph A-144_0048 is the only view of it known. Its camera gives the west
// gable, the ridge and the eaves to about 0.3 m. Metres from the foot of the west gable below the
// ridge: x east along the hall, z south. Plain data, no three.js.
export const hall = { long: 30.9, hip: 26.9, half: 7.75, eave: 2.7, ridge: 6.85 } as const
// A little hut before its north-west corner, towards the river.
export const hut = { l: -4.4, r: 0.6, n: -13.6, s: -9.4, eave: 2.7, top: 3.4 } as const
// Pairs of small windows in the gable: middle and sill.
export const panes = [
  [-4.9, 1.45],
  [-1.7, 3.95],
  [1.7, 3.95],
  [4.9, 1.45],
] as const
export const door = { half: 1.35, top: 2.75 } as const

export function parkHallHit(u: number, v: number, pad: number) {
  if (u > -pad && u < hall.long + pad && Math.abs(v) < hall.half + pad) return true
  return u > hut.l - pad && u < hut.r + pad && v > hut.n - pad && v < hut.s + pad
}
