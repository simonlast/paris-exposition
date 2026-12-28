// Has the card pack the pictures of the fair in blocks once they lie there, a part at a time
// (src/marquetry/blocks.ts). Packing takes the card a few seconds in all. While nobody looks it
// gets all the time there is, and beside a visitor's frames as much as doesn't hold them up.
type Pack = ((dots: number) => boolean) & { ready: Promise<void> }

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

// An M4 Pro packs some 65 thousand dots in a millisecond where they are plain, and four or five
// times fewer where each block has to be tried in many ways. The smallest part is one strip of
// a picture, whatever is asked for.
const least = 1 << 14
// A little beside every picture. More of it at once made one picture in a few late.
const walking = 1 << 15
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
/** Where even the quicker pictures of a walk take longer, the card has nothing to spare for packing. */
const full = 20
/** How long nothing is packed after a late picture, where even the smallest part is too much. */
const rest = 250

/**
 * `idle` ends when the card has done all it was handed. It gets no more than
 * `most` at once: parts handed over by the clock pile up on a card that is late, and make it later.
 */
export function packAway(pack: Pack, idle: () => Promise<unknown>, now = () => performance.now()) {
  let ready = false
  let drawn = -Infinity
  let stands = false
  let moved = -Infinity
  let under = 0
  let from = -Infinity
  let share = least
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
      // Soon only the clouds move, and then there is time between the pictures. Beside water that
      // never comes.
      if (still && !rested && at - moved < patience) return
      if (!rested) {
        const usual = [...took].sort((a, b) => a - b)[took.length >> 2] ?? time
        if (took.push(time) > 32) took.shift()
        if (!still && usual > full) return
        // Growing slowly, it holds up one picture in a second or two at most, and not every fourth.
        const late = time > usual * 1.4
        if (late && share < least * 1.5) from = at + rest
        share = late || under >= most ? share / 2 : share * 1.01
      }
      share = Math.round(Math.min(still ? standing : walking, Math.max(least, share)))
      if (under < most && at >= from) hand(share)
    },
  }
}
