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
// bend to the Pont de la Concorde, read off the straight-down photograph A-145_0002.
export const southTurn = 340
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

// The street wall of the left bank from the end of the low quay to beyond the Pont
// de la Concorde, over the spit of eastQuay.ts, as A-145_0002 shows it. In the frame
// of the bank: along the wall, then inland from the river's edge.
export const concordeWall: [a: number, d: number][] = [
  [southTurn, 21.07],
  [343.2, 24.6],
  [381.5, 43.9],
  [394.86, 48.19],
  // The timber footbridge lands here (river/passerelle.ts).
  [400.25, 49.32],
  [405, 50],
  // The Pont de la Concorde.
  [407.36, 51.22],
  [420.38, 57.97],
  [landEast, 88.8],
]
// Today's lower road stands in the river of 1925 before that wall. Convex pieces in
// site metres, clockwise from above, to take out of the surveyed city.
export function formerRiver(): [x: number, z: number][][] {
  const [c, s] = [1 / Math.hypot(1, 0.1), 0.1 / Math.hypot(1, 0.1)]
  const site = (a: number, d: number): [number, number] => [a * c + d * s, 56 + d * c - a * s]
  return concordeWall.slice(1).map(([b, e], i) => {
    const [a, d] = concordeWall[i]
    return [site(a, -3), site(b, -3), site(b, e), site(a, d)]
  })
}
const river = formerRiver()
export const inFormerRiver = (x: number, z: number) =>
  river.some((piece) =>
    piece.every(([a, b], i) => {
      const [c, d] = piece[(i + 1) % piece.length]
      return (c - a) * (z - b) - (d - b) * (x - a) > 0
    }),
  )
