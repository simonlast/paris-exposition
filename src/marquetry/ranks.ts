// Who comes first where somebody has leapt to. Nobody has seen anything there yet, so the picture is
// finished before all else, whether it shows already or something stands before it meanwhile.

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
