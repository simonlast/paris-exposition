// Four-cap frame and fitted centre lines. See research/bridge-survey/axes.
// x is the transverse ordinate at midspan. b is distance along the oblique row.
// The ordinary station pitch is independent of clear span and masonry.
// Reference surface in the reconstruction. Actual levels varied.
export const waterLevel = -8
// Full rectangle, including the parts buried below the bank masonry.
export const waterPlane = { halfLength: 1600, halfWidth: 220, gradient: 0.1 }
// Origin and signed normalized coordinate scale of the two western figures.
export const seineFrame = { x: -21, y: 0, z: 2.2, scale: 5.25 }
// Southern bank coordinate along the straight wall. Start of the
// modeled transition beyond the walk, not a surveyed historical point.
export const southTurn = 370
// The straight banks end here. The surveyed river of backdrop/paris.ts carries
// on, west past the Pont de l'Alma and east past the Concorde.
export const landWest = 1005,
  landEast = 480
export const northBollard = { x: -30.6, z: -52.87 }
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

// Lower quay, measured in metres from the southwest opening. Positive run
// extends west. The lighting bake and paving mesh need the same perimeter.
export const quayPlan = {
  radius: 2.875,
  springHeight: 1.5,
  depth: 16,
  back: 15,
  rows: 44,
  north: -5.39,
  south: 14.8,
  slope: 0.1,
}
