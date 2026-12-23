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
// The same wall upstream, behind the floating baths, to where the next low quay juts
// out: A-144_0005 shows its first 30 m, and the row of trees along the rest.
export const upstreamWall: [a: number, d: number][] = [
  [landEast, 88.8],
  [545, 116],
  [629, 143],
  [629, 131.6],
]
// Today's lower road stands in the river of 1925 before that wall. Convex pieces in
// site metres, clockwise from above, to take out of the surveyed city.
const [turnC, turnS] = [1 / Math.hypot(1, 0.1), 0.1 / Math.hypot(1, 0.1)]
const inSite = (a: number, d: number): [number, number] => [
  a * turnC + d * turnS,
  56 + d * turnC - a * turnS,
]
export function formerRiver(): [x: number, z: number][][] {
  const line = [...concordeWall, ...upstreamWall.slice(1, -1)]
  return line.slice(1).map(([b, e], i) => {
    const [a, d] = line[i]
    return [inSite(a, -3), inSite(b, -3), inSite(b, e), inSite(a, d)]
  })
}
// The water that this gives back upstream, between today's wall and that of 1925.
export function formerWater(): [x: number, z: number][] {
  const today: [number, number][] = [
    [629, 131],
    [596.8, 120.9],
    [landEast, 65.1],
  ]
  return [...upstreamWall.slice(0, -1), ...today].map(([a, d]) => inSite(a, d))
}
// The row of trees that stood along it, about 5 m behind the parapet. Their height is inferred.
export function quayTrees() {
  const row: [x: number, z: number, high: number][] = []
  const [, turn, end] = upstreamWall
  for (let a = 492, i = 0; a < end[0] - 4; a += 7.6, i++) {
    const [p, q] = a < turn[0] ? [upstreamWall[0], turn] : [turn, end]
    const d = p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0])
    const [x, z] = inSite(a + 0.5 * Math.sin(i * 2.3), d + 5.2 + 0.4 * Math.sin(i * 4.1))
    row.push([x, z, 11 + 1.6 * Math.sin(i * 1.7)])
  }
  return row
}
const river = formerRiver()
export const inFormerRiver = (x: number, z: number) =>
  river.some((piece) =>
    piece.every(([a, b], i) => {
      const [c, d] = piece[(i + 1) % piece.length]
      return (c - a) * (z - b) - (d - b) * (x - a) > 0
    }),
  )

// The low quay of the right bank just upstream of the Pont de la Concorde, where today's
// street stands farther out (A-144_0005). The rest of it is drawn in river/concordeQuay.ts.
const northBank = ([a, d]: readonly number[]): [x: number, z: number] => [
  (a - 0.1 * d) / Math.sqrt(1.01),
  -56 - (d + 0.1 * a) / Math.sqrt(1.01),
]
export const upstreamLowQuay = [
  [
    [468, -32.2],
    [480, -38.4],
    [480, -45],
    [468, -45],
  ],
  [
    [480, -38.4],
    [504, -48.2],
    [527, -62.6],
    [480, -43.8],
  ],
].map((piece) => piece.map(northBank))
// And the street beyond it, which then stood farther out than today's.
export const upstreamStreet = [
  [527, -62],
  [530, -65],
  [567.8, -84.9],
  [580, -91.9],
  [585, -97.8],
  [601, -105.3],
  [620, -109.3],
  [640, -110.8],
  [617.1, -97.4],
].map(northBank)
