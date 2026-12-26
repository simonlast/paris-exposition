import { bridgePoint, railOffset, railWalk, surveyPitch } from './bridgeFrame.ts'

// Count from the centre cartouche in A73764X. On the west face the seven
// lamps occupy alternate supports, beginning one and a half bays out.
// Use the same rhythm on the east face pending a similarly clear plate.
export const ironPitch = surveyPitch
export const lampCentres = Array.from({ length: 7 }, (_, i) => (i * 2 + 1.5) * ironPitch)

// Build both halves in one casting frame. Its longitudinal coordinate is
// station b. The existing moulding templates use an origin 255 mm below
// the pavement, giving a 1.015 m rail head and a 1.165 m lamp seat.
export const ironDatum = (b: number) => railWalk(b) - 0.255
export const lampSeat = (b: number) => ironDatum(b) + 1.42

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
