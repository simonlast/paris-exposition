// Who comes first and who has to be how fine.
//
// Where somebody has leapt to nobody has seen anything there yet, so the picture is
// finished before all else, whether it shows already or something stands before it meanwhile.

/**
 * From here on something is so plainly wrong where somebody goes that all else waits for it.
 */
export const foremost = 1e5

/** How much less than the eye's own picture all else counts until that is there: next to nothing. With
 * a quarter, a new place had three times as many bytes sent before its picture was whole. */
export const waiting = 1 / 64
/** How much is missed what nobody misses yet but may some day: less than all that any view asks for, a mirror beside an
 * unfinished picture too (`weightOf`). At 2 it took the line from the shade that the door waited for. */
export const someday = 0.005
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

/** Who asks first and who later while a new place comes. */
export const firstly = 0,
  last = 1
/**
 * In what turn somebody may ask while a new place comes. What the eye misses there, or is known to miss,
 * is first, and so is what throws shade into its picture ('cast'), as a wrong shadow shows just like a wrong shape.
 * Once that had to wait for the eye, and a picture stood without its shade for seconds as a few hundred kilobytes
 * were not even asked for. All else waits, however much it is missed, also what the sun sees
 * besides, which is most of it. On a line of 100 Mbit/s the store of the whole scene took so much that the picture
 * was whole after 7.6 s instead of 3, and its shade after 9.
 */
export const turnFor = (who: string, by: number) =>
  by >= foremost ||
  who === 'eye' ||
  who === 'goal' ||
  who === 'first' ||
  who === 'view' ||
  who === 'cast'
    ? firstly
    : last

/**
 * How many dots of its map a shape may be off in a shadow. A map that is drawn part by part (`byParts`) is
 * kept for good or even comes from a file, so it is always fine. Its dots are large too, and what is
 * off by several of them throws another shadow and stands in its own.
 */
export const offInShade = (kept: boolean, shade: number | undefined, rougher: number) =>
  kept ? 0.2 : (shade ?? 0.2 * rougher)

/**
 * With too little room a shadow gives way before the shapes in view do, until it is this many dots of its map off,
 * and from there on together with them. So how many times coarser it may get depends on how coarse it is made
 * to begin with: 32 times what was a fifth of a dot is hardly seen, but of four dots it is a tree that throws
 * splinters as long as a house.
 */
const mostInShade = 6.4
export const yieldsInShade = (off: number) => Math.max(1, mostInShade / off)
