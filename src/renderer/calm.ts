// The calm fair, which is what every visitor gets: a picture that is a function of the
// place alone. Whether one moves or stands it has the same dots, shapes, light and mirrors, so nothing changes as
// one sets off or stops.
// It may show less than the other, and every number of it stands here. Never ask in it whether one moves.
const usual = {
  /** So many dots at most, and so many to one of the page. */
  dots: 1.2e6,
  ratio: 1.5,
  /**
   * How far off a shape may be, in dots of a picture of 1,300 lines. The full fair allows .75. The first part of a
   * place's file has what 3 needs, and the views ask for what else they miss.
   */
  error: 3,
  /** The same for thin lines, such as strokes of letters. From 2 on they have gaps. */
  lines: 1.5,
  /**
   * The same for plants, with their trunks and boughs, for carvings, and for walls with rows of narrow slots and
   * reeds. At 3 leaves are large splinters, thin boughs go and thick ones end in mid-air, and of a row of slots some
   * are there and some are not. Plain walls show none of that.
   */
  fine: 1.5,
  /**
   * The same for all shadows but those of lines, in dots of the map round the visitor, 23 mm wide. They are never finer
   * either, or a place would look other on the way back. At 2 a jump to Moser's garden asks for 27 MB more.
   */
  shade: 4,
  /** What is less than so many of those dots wide is left out. */
  least: 0.4,
  /**
   * No picture is longer than so many dots. Those of the first view come before the door opens, all others right
   * behind it, 0.5 GB once they are packed. Then they keep this size, and nothing grows or shrinks on the way.
   */
  picture: 1024,
  /** So many bytes on the card for shapes, and for pictures before those far away get smaller. */
  shapes: 2 ** 31,
  pictures: 7e8,
  /**
   * From so many bytes of pictures on that wait to be packed the card packs some beside each picture of a walk too.
   * All of them are 2 GB, so that never happens: it took 1.4 to 2.7 ms of every picture in the first half minute.
   */
  unpacked: 3e9,
  /** Whoever stands still for so many milliseconds leaves the card the time to pack them instead. */
  rests: 700,
  /** Whether all surfaces are lit in the short way (plainLight.ts), 1 or 0. */
  plain: 1,
  /**
   * From this roughness down a surface asks what stands on the side it mirrors, 0 for none: three looks at the traced
   * light. Without it dark polished columns mirrored open sky all the way down, in pale upright bars.
   */
  polish: 0.55,
  /**
   * Whether tiny triangles have programs of their own, which light them at their corners, 1 or 0. They are a third
   * of all ways to lay colour on, but without them the card takes .6 to 1.2 ms longer for a picture, short light or not.
   */
  small: 1,
  /**
   * All that anybody in the fair (`within`) needs of what is so many metres away or more comes in the first half
   * minute and stays: 1.6 GB, 330 MB on the line. Whoever rises or flies finds it there, and only what is closer
   * still comes.
   */
  from: 90,
  /**
   * Whether the door waits until the card has made all ways of drawing, 1 or 0. It waits for those that show at the
   * gate and on the first steps from there anyway (tools/firstPage.js), and the rest take 7 s more on a first visit.
   */
  ways: 0,
  /**
   * So many milliseconds the last picture stays at most before a place one has jumped to, until that is whole. 0 is
   * not at all. Places seen before take .05 to .45 s, first visits more than .6, and what shows then is in shreds.
   */
  cover: 1500,
  /** Every picture takes in so many bytes of shapes, whether one moves or stands. */
  each: 1.5e6,
  /** So many bytes of what lies on the card are kept in the page as well. */
  recalls: 6.4e7,
  /**
   * How many dots high a mirror of the whole view is. Every picture draws the pools and the river that it shows, for
   * just this eye, so their mirrors never lag, jump or tear.
   */
  mirrors: 448,
  /** So many dots the shop window or sign that stands largest before the eye has for its own mirror, 0 for none. */
  panes: 2e5,
  /**
   * How many times as far off as in the view a shape may be in them, in dots of their own, which are larger already.
   * At 3 a low hedge in a shop window was a bush with leaves as large as hands.
   */
  rough: 1,
  /** The same for the river. At 3 posts of the bridge were missing in it, and a bank ended in a hard upright edge. */
  river: 1,
  /**
   * How many times as wide something may be that the mirrors of the river and the windows leave out: what is under
   * one of their dots. The river's had three times as rough shapes once, and then it was three dots.
   * It sees all that stands behind the banks as well, and sent three times the triangles of the view itself.
   */
  sparse: 2.5,
  /** Whether corners take light of the sky from what stands close, 1 or 0. */
  corners: 0,
  /**
   * Whether a picture takes in what the ones before have shown, 1 or 0. Without that the last one in motion is the one
   * at rest, to a hundredth of a per cent of the dots, and it is sharper and no less steady in motion.
   */
  keeps: 0,
  /** How much the last step sharpens, always. */
  crisp: 0,
}

/** Where one can walk and fly, in metres: the least x, y and z and the largest. */
export const within = [-700, 0, -420, 620, 130, 620]

/**
 * For trials other numbers can stand in the address, as in `?calm=dots:1.2e6,corners:0`. Only pages that the tools and
 * tests open under names of their own still have the older way without `?calm`, until that is gone.
 */
export function calmFrom(search: string, path = ''): typeof usual | undefined {
  const asked = new URLSearchParams(search).get('calm') ?? (/\/(index\.html)?$/.test(path) ? '' : null)
  if (asked === null) return
  const found = { ...usual }
  for (const part of asked.split(',')) {
    const [name, value] = part.split(':')
    if (name in usual && value && Number.isFinite(+value)) found[name as keyof typeof usual] = +value
  }
  return found
}
export const calm =
  typeof location === 'undefined' ? undefined : calmFrom(location.search, location.pathname)
/** How many times as far off as all else what is fine may be (`rough` in a geometry's `userData`). */
export const fineRough = calm ? calm.fine / calm.error : 1
