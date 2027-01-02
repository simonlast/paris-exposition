// Has the card pack the pictures of the fair in blocks once they lie there, a part at a time
// (src/marquetry/blocks.ts). Packing takes the card a few seconds in all. While nobody looks it
// gets all the time there is, and an eye that rests leaves as much as doesn't hold up its frames.
// While the eye moves nothing is packed: it only saves memory, and at the bridge it took 3.4 of 15.7 ms.
type Pack = ((dots: number) => boolean) & { ready: Promise<void>; owed(): number }

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

// An M4 Pro packs some 65 thousand dots in a millisecond.
// The smallest part is one strip of a picture, whatever is asked for.
const least = 1 << 16
/**
 * Whoever walks for minutes and never stops must not run out of memory. From so many bytes on that wait
 * to be packed, the smallest part goes beside each picture of a walk as well.
 */
const tooMuch = 1e9
const standing = 3 << 16
const unlooked = 1 << 21
// The card is two or three frames behind where there is much to see, without being late.
const most = 6
/** How long nothing is packed after the eye has leapt: what it sees now comes first. */
const calm = 1500
/** A picture that stands still and is older than this isn't late: nothing asked for a new one. */
const restful = 40
/** How long the packing waits for an eye that stands still to have its picture drawn less often. */
const patience = 20000
/** How long nothing is packed after a late picture, where even the smallest part is too much. */
const rest = 250

/**
 * `idle` ends when the card has done all it was handed. It gets no more than
 * `most` at once: parts handed over by the clock pile up on a card that is late, and make it later. From
 * `crowded` bytes on it packs beside a walk as well, and after `waits` beside an eye that stands still.
 */
export function packAway(
  pack: Pack,
  idle: () => Promise<unknown>,
  now = () => performance.now(),
  crowded = tooMuch,
  waits = patience,
) {
  let ready = false
  let drawn = -Infinity
  let stands = false
  let moved = -Infinity
  let under = 0
  let from = -Infinity
  let share = least
  let owes = false
  let looked = -Infinity
  // What the last frames took. The quicker ones tell how fast the page can be here. Their mean
  // would rise with every frame that the packing itself holds up, until none seemed late.
  const took: number[] = []
  void pack.ready.then(() => (ready = true))
  const unseen = () => drawn < 0 || globalThis.document?.hidden

  function hand(dots: number) {
    under++
    // Pictures also come later, so look again now and then.
    if (!pack(dots)) from = Math.max(from, now() + 1000)
    // The work is handed over once this frame's code has ended, and only then can be waited for.
    void pause(0)
      .then(idle)
      .then(() => under--)
  }
  void (async () => {
    await pack.ready
    for (;;) {
      const nobody = unseen()
      // While the eye rests, only the clouds ask for a new picture, ten times a second. The card
      // has the time between. A late frame of a walk isn't that.
      const rests = nobody || now() - drawn > (stands ? restful : 1000)
      if (rests && !under && now() >= from) hand(nobody ? unlooked : standing)
      await pause(nobody ? 4 : 16)
    }
  })()
  return {
    /** Called for each frame that a visitor sees. `busy` while its picture still lacks something. */
    frame(busy = false, still = false) {
      const at = now()
      const time = at - drawn
      const rested = time > (stands ? restful : 1000)
      drawn = at
      stands = still
      if (!still || busy || moved < 0) moved = at
      if (busy) {
        from = Math.max(from, at + calm)
        share = least
        took.length = 0
        return
      }
      if (!ready || at < from) return
      if (!still) {
        // To add them up is no work for every picture.
        if (at - looked > 1000) {
          looked = at
          owes = pack.owed() > crowded
        }
        if (!owes) return
      }
      // Soon only the clouds move, and then there is time between the pictures. Beside water that
      // never comes.
      if (still && !rested && at - moved < waits) return
      if (!rested) {
        const usual = [...took].sort((a, b) => a - b)[took.length >> 2] ?? time
        if (took.push(time) > 32) took.shift()
        // Growing slowly, it holds up one picture in a second or two at most, and not every fourth.
        const late = time > usual * 1.4
        if (late && share < least * 1.5) from = at + rest
        share = late || under >= most ? share / 2 : share * 1.01
      }
      share = Math.round(Math.min(still ? standing : least, Math.max(least, share)))
      if (under < most && at >= from) hand(share)
    },
  }
}
