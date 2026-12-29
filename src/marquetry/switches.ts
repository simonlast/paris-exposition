// What a test may set on `window.renderProbe` before the page starts, to compare one
// way of drawing with another.
export interface Switches {
  // Pack all pieces before the card gets them, also those that no worker has read.
  packs?: boolean
  // How far off a piece may be, in pixels.
  error?: number
  // Draw the frame as without pieces. Set to true or false before the scene opens,
  // so that whole shapes stay beside them.
  plain?: boolean
  // Still choose the pieces on the processor.
  lists?: boolean
  // Also draw what stands behind something else.
  unhidden?: boolean
  // After a leap ask for what mirrors lack or stands around the eye as early as at any other time.
  sameRank?: boolean
  /** What a new place brings goes to the card in the same small shares as all else. */
  sipped?: boolean
  /** Places have no store of what they share (commons.ts), so all comes step by step. */
  uncommon?: boolean
  /** What somebody sees who comes to a stand is asked for step by step, and not all at once (foreseen.ts). */
  unforeseen?: boolean
  /** The same, but as if nothing hid anything, for a page without a card. */
  seenThrough?: boolean
  /** What the card asks for step by step never comes from the store of what places share. */
  stepwise?: boolean
  /** After a leap the sun and mirrors take their share beside the eye, as up to release 55.8. */
  mixed?: boolean
  /** Nothing that went to the card stays in memory. */
  forgetful?: boolean
  /** Shapes go to the card only with a picture, also after a leap. */
  unfed?: boolean
  // Leave out objects on the processor too, before the card chooses.
  sorted?: boolean
  /** While the eye moves a copy of many equal things is drawn in parts, those that showed lately. */
  parted?: boolean
  /** In how many pictures each piece is drawn whole once (recalled.ts). 0: always, 1: always, but noted. */
  turns?: number
  // For how many further pictures a choice may serve while the eye moves (1). 0: for its own.
  serves?: number
  // Also draw triangles that make no dot in the picture.
  uncut?: boolean
  // How far off shapes in the sun's shadow may be, as a share of its texel (0.2).
  flat?: number
  // Make every draw anew instead of repeating those that were written down.
  anew?: boolean
  // Hears of every shape whose numbers joining needs, as it has no pieces.
  whole?: (g: import('three').BufferGeometry) => void
  // Hears of every simpler version that is never drawn, as the first ones come in pieces.
  spare?: (g: import('three').BufferGeometry, firsts: import('three').BufferGeometry[]) => void
  // Draw all copies bare that stand in balls (`staysIn`), also hidden ones. Can change any time.
  unsifted?: boolean
  // Go through every pair of a copy and a chunk for each picture (ranges.ts). Can change any time.
  unranged?: boolean
  // Hears for every picture how many triangles stand in balls (`staysIn`), how many of them
  // were drawn bare at once, and how many in the second go.
  sifted?: (all: number, first: number, second: number) => void
  // The share of that room that views may fill (0.94).
  share?: number
  // Lets go of what was needed a moment ago as readily as of what nobody ever did, as before.
  forgets?: boolean
  /** Steps that came with gaps keep them, to see how such a place looks. */
  gaps?: boolean
  // Has everything get coarser too when what the mirrors need does not fit.
  hardMirrors?: boolean
  // Fetch nothing that is only needed after a turn or a step to the side.
  noAhead?: boolean
  /** Tells the milliseconds, where pictures are drawn slower than a visitor's. */
  clock?: () => number
  /** Asks for nothing that the eye sees only in a second. */
  noForward?: boolean
  /** Whether room in the store is only made when something needs it, and not with a choice before. */
  noRoomAhead?: boolean
  /** Gaps that cost time are filled right after a leap too, beside what the new place lacks. */
  gapsAtOnce?: boolean
  /** How many workers read shapes. */
  readers?: number
  /** A new place takes no more in while one stands still than while one walks. */
  shy?: boolean
  /** The first picture after a leap draws its mirrors too. */
  mirrorsAtOnce?: boolean
  /** Whether mirrors and the sun take sets over at once that were filled again, even if the eye waits. */
  mirrorsFill?: boolean
  /** Shapes go to the card as before 27 December 2026: more after a jump, however long the picture took. */
  untimed?: boolean
  // Bytes on the card for shapes in pieces.
  room?: number
  // At which block the list of what is drawn bare begins, to test with numbers as large as those
  // of a large scene. Set before the page opens.
  listsFrom?: number
  /** How many pictures may wait at the card behind the one it draws (1), 0 for no limit. Can change any time. */
  queued?: number
  // After how many pictures without use a view gives its room back (600).
  rest?: number
  // How often groups of pictures that nobody needs any more are looked for, in epochs (1200).
  groups?: number
  // How many corners a view may have at first, and how many pieces.
  corners?: number
  pieces?: number
  // For timing: `dull=<name of a material>` set to true lays that finish on in one colour, the
  // same dots with next to no work. `dull=unnamed` takes those without a name, `dull=all` all.
  // For timing: finish at the dots what asks to be finished at its corners (corners.ts).
  atDots?: boolean
  // For timing: `corners=<name of a material>` set to true finishes it at its corners everywhere.
  /** For timing: steps that choose what is drawn share one pass. Can change any time. */
  shared?: boolean
  // For timing: numbers go over those that the last picture is still drawn with, as before.
  waits?: boolean
  // For timing: which things not to draw at all, to see what the rest costs.
  leaveOut?: (object: import('three').Object3D) => boolean
}
/** Cutting also runs in workers, which have no window. */
export const probe =
  typeof window === 'undefined' ? undefined : (window as { renderProbe?: Switches }).renderProbe
/** Finishes to lay on in one colour, for timing. */
export const dull = named('dull=')
/** Finishes to lay on at their corners, for timing. */
export const cornered = named('corners=')
function named(kind: string) {
  return Object.keys(probe ?? {}).flatMap((k) => (k.startsWith(kind) ? [k.slice(kind.length)] : []))
}
