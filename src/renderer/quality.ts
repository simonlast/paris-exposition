// How much a picture shows, in one place. A single dial turns all of it together: how far off shapes may be, how
// fine shadows are, how many dots a picture and its mirrors have and how large the pictures on surfaces are. Lower
// only ever means coarser, never missing, late or different from one picture to the next.
// A picture is a function of the place alone, so nothing here, and nobody who reads it, asks whether one moves.

/** Where the dial stands for every visitor. Twice as much is twice as fine, half as much half as fine. */
const usual = 1

/** All numbers for a place of the dial. Those without `dial` are no quality, or are counted in dots already. */
const at = (dial: number) => ({
  /** So many dots at most, and so many to one of the page. */
  dots: 1.2e6 * dial,
  ratio: 1.5 * Math.sqrt(dial),
  /** How far off a shape may be, in dots of a picture of 1,300 lines. */
  error: 3 / dial,
  /** The same for thin lines, such as strokes of letters. From 2 on they have gaps. */
  lines: 1.5 / dial,
  /**
   * The same for plants, with their trunks and boughs, for carvings, and for walls with rows of narrow slots and
   * reeds. At 3 leaves are large splinters, thin boughs go and thick ones end in mid-air, and of a row of slots some
   * are there and some are not. Plain walls show none of that.
   */
  fine: 1.5 / dial,
  /**
   * The same for all shadows but those of lines, in dots of the map round the visitor, 23 mm wide. They are never finer
   * either, or a place would look other on the way back. At 2 a jump to Moser's garden asks for 27 MB more.
   */
  shade: 4 / dial,
  /** What is less than so many dots wide is left out, and in the mirrors of the river and the windows. */
  least: 0.4,
  sparse: 2.5,
  /**
   * No picture on a surface is longer than so many dots, a power of two. Those of the first view come before the
   * door opens, all others right behind it. Then they keep this size, and nothing grows or shrinks on the way.
   */
  picture: 1024 * 2 ** Math.round(Math.log2(dial)),
  /**
   * The same for a picture so close that it would look blurred. It comes after all that is in view, some metres
   * before anybody can tell, and so many bytes of such are on the card at most, counted as if none were packed.
   */
  close: 2048 * 2 ** Math.round(Math.log2(dial)),
  closer: 1.2e9 * Math.max(1, dial),
  /** How many dots high a mirror of the whole view is. */
  mirrors: 640 * Math.sqrt(dial),
  /** How many looks around a dot find the shade of a corner (hollows.ts). */
  hollows: Math.max(6, Math.round(10 * Math.sqrt(dial))),
  /** In how many planes of water or glass a picture is mirrored at most. Each is a pass through the fair. */
  planes: Math.max(1, Math.round(2 * Math.sqrt(dial))),
  /** So many bytes on the card for shapes, and for pictures before those far away get smaller. */
  shapes: 2 ** 31,
  pictures: 7e8 * Math.max(1, dial),
  /**
   * All that anybody in the fair (`within`) needs of what is so many metres away or more comes in the first half
   * minute and stays: 1.6 GB, some 200 MB on the line. Twice as fine from twice as far off is as much.
   */
  from: 90 * dial,
  /**
   * And what anybody needs of what is this far away or more comes to the visitor's disk while the line is free,
   * some 560 MB. A place needs 34 MB of shapes, and with 90 m only 7 would be left to fetch where somebody goes, with
   * this less than 1 (the middle of 289 places).
   */
  ahead: 10 * dial,
  /** Every picture takes in so many bytes of shapes, whether one moves or stands. */
  each: 1.5e6,
  /** So many bytes of what lies on the card are kept in the page as well. */
  recalls: 6.4e7,
  /**
   * From so many bytes of pictures on that wait to be packed the card packs some beside each picture of a walk too.
   * All of them are 2 GB, so that never happens: it took 1.4 to 2.7 ms of every picture in the first half minute.
   * Whoever stands still for so many milliseconds (`rests`) leaves the card the time to pack them instead.
   */
  unpacked: 3e9,
  rests: 700,
  /**
   * So many milliseconds the last picture stays at most before a place one has jumped to, until that is whole.
   * Places seen before take .05 to .45 s, first visits more than .6, and what shows then is in shreds.
   */
  cover: 1500,
})

/** Where one can walk and fly, in metres: the least x, y and z and the largest. */
export const within = [-700, 0, -420, 620, 130, 620]

/** For trials the dial can stand in the address, and single numbers behind it: `?quality=.5` or `?quality=1,dots:2e6`. */
export function qualityFrom(search: string): ReturnType<typeof at> {
  const [dial, ...single] = (new URLSearchParams(search).get('quality') ?? '').split(',')
  const found = at(Math.min(4, Math.max(0.25, +dial || usual)))
  for (const part of single) {
    const [name, value] = part.split(':')
    if (name in found && value && Number.isFinite(+value)) found[name as keyof typeof found] = +value
  }
  return found
}
export const quality = qualityFrom(typeof location === 'undefined' ? '' : location.search)
/** How many times as far off as all else what is fine may be (`rough` in a geometry's `userData`). */
export const fineRough = quality.fine / quality.error
