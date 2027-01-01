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
      /**
       * How far off a shape may be, in dots of a picture of 1,300 lines. Four times what the full fair allows, which is
       * what the first part of a place's file has: so that part is all that is fetched for a place, and nothing after it.
       */
      error: 3,
      /** What is less than so many of those dots wide is left out. */
      least: 0.4,
      /** No picture is longer than so many dots, from the start and for good. */
      picture: 1024,
      /** So many bytes on the card for shapes, and for pictures before those far away get smaller. */
      shapes: 2 ** 31,
      pictures: 7e8,
      /**
       * Everything that anybody in the fair needs of what is so many metres away or more comes in the first half minute
       * and stays: 1.5 GB, 320 MB on the line. Whoever rises or flies finds it there, and only what is closer still
       * comes. The box is where one can walk and fly, in metres.
       */
      stays: { from: 45, within: [-700, 0, -420, 620, 130, 620] },
      /** Every picture takes in so many bytes of shapes, whether one moves or stands. */
      each: 1.5e6,
      /** What stays on the card need not stay in the page as well. */
      recalls: 6.4e7,
    }
  : undefined
