import { bridgePoint, railOffset } from '../../archive/surveys/bridgeSurvey.ts'
import { lampCentres, lampSeat } from './bridgeIron.ts'

// Globe centres 4.05 m and plinths 1.165 m above the pavement in Rol 751.
// Scale the complete cast uniformly. All densities share the same seat.
export const ordinaryScale = (4.05 - 1.165) / 3.58

/** The 28 ordinary lamps, south to north on each side. `b` is the station along the bridge. */
export const lampSites = [-railOffset, railOffset].flatMap((axis) =>
  [-1, 1].flatMap((direction) =>
    lampCentres.map((distance) => {
      const b = direction * distance
      return { ...bridgePoint(axis, b), y: lampSeat(b), b }
    }),
  ),
)
