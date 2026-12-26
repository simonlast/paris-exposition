// Four-cap frame and fitted centre lines. See research/bridge-survey/axes.
// x is the transverse ordinate at midspan. b is distance along the oblique row.
// The ordinary station pitch is independent of clear span and masonry.
export const surveyPitch = 3.627
export const skew = 0.106
export const drift = -0.0065
export const railOffset = 20.14
export function bridgePoint(x: number, b: number) {
  return { x: x + drift * b, z: b - skew * x }
}
export const station = (x: number, z: number) => (z + skew * x) / (1 + drift * skew)
export const transverse = (x: number, z: number) => x - drift * station(x, z)

// Piecewise fit through survey medians 1 m inboard of the rail. The walking
// surface meets both existing approaches at the ends of the reconstructed deck.
const profile = [
  1.155, 1.14, 1.09, 1.015, 0.93, 0.84, 0.755, 0.665, 0.58, 0.465, 0.345, 0.22, 0.12, 0.03, 0,
]
export function railWalk(b: number) {
  const u = Math.min(14, Math.abs(b) / 5)
  const i = Math.min(13, Math.floor(u))
  return profile[i] + (profile[i + 1] - profile[i]) * (u - i)
}
