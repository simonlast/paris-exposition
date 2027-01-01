// Who comes first and who has to be how fine.
//
// Where somebody has leapt to nobody has seen anything there yet, so the picture is
// finished before all else, whether it shows already or something stands before it meanwhile.

import { foremost } from './wishes.ts'

/** How much less than the eye's own picture all else counts until that is there: next to nothing. With
 * a quarter, a new place had three times as many bytes sent before its picture was whole. */
export const waiting = 1 / 64
/** So many pictures after a leap a new place has first claim to the line and the card. */
const settles = 60

/**
 * How much what a view misses counts beside what the eye misses. It asks at once all the same, so that
 * its shapes come right behind. The sun's map may need more than a mirror: a shadow that is a little
 * coarse shows less than a leaf that is.
 */
export const weightOf = (view: 'eye' | 'sun' | 'mirror', unfinished: boolean, waits = waiting) =>
  view === 'eye' || !unfinished ? 1 : view === 'sun' ? waits : waits / 2

/**
 * Whether gaps have to wait, as they go before all that is missed. They cost time in each picture, so not
 * for ever, but while something stands before the picture (`covered`) nobody sees how long it takes.
 */
export const gapsWait = (unfinished: boolean, since: number, covered: boolean) =>
  unfinished && (covered || since <= settles)

/** Who asks first, second and last while a new place comes. */
export const firstly = 0,
  then = 1,
  last = 2
/**
 * In what turn somebody may ask while a new place comes. What the eye misses there, or is known to miss,
 * is first. What throws shade into its picture ('cast') fills the time in which the eye lacks nothing that is
 * not on its way, and comes right behind it. All else waits, however much it is missed, also what the sun sees
 * besides, which is most of it. On a line of 100 Mbit/s the store of the whole scene took so much that the picture
 * was whole after 7.6 s instead of 3, and its shade after 9.
 */
export const turnFor = (who: string, by: number) =>
  by >= foremost || who === 'eye' || who === 'goal' || who === 'first' || who === 'view'
    ? firstly
    : who === 'cast'
      ? then
      : last
/** How many steps of those who are second may be on their way at once meanwhile. */
export const fewAtOnce = 64

/**
 * How many dots of its map a shape may be off in a shadow. A map that is drawn part by part (`byParts`) is
 * kept for good or even comes from a file, so it is always fine. Its dots are large too, and what is
 * off by several of them throws another shadow and stands in its own.
 */
export const offInShade = (kept: boolean, shade: number | undefined, rougher: number) =>
  kept ? 0.2 : (shade ?? 0.2 * rougher)
