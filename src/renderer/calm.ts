// The calm fair, opened with `?calm` in the address: a picture that is a function of the place alone. Whether one
// moves or stands it has the same dots, shapes, light and mirrors, so nothing changes as one sets off or stops.
// It may show less than the other, and every number of it stands here. Never ask in it whether one moves.
const asked =
  typeof location !== 'undefined' && new URLSearchParams(location.search).get('calm') !== null

export const calm = asked
  ? {
      /** So many dots at most, and so many to one of the page. */
      dots: 1.6e6,
      ratio: 1.5,
      /** How far off a shape may be, in dots of the picture: for the eye, and for what mirrors and sun see. */
      error: 2,
    }
  : undefined
