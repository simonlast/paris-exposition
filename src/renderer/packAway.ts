// Has the card pack the pictures of the fair in blocks once they lie there, a part at a time
// (src/marquetry/blocks.ts). Packing takes the card a few seconds in all. While nobody looks it
// gets all the time there is, and beside a visitor's frames as much as doesn't hold them up.
type Pack = ((dots: number) => boolean) & { ready: Promise<void> }

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

// An M4 Pro packs some 65 thousand dots in a millisecond.
const least = 1 << 16
const walking = 1 << 17
const standing = 3 << 16
const unlooked = 1 << 21
// The card is two or three frames behind where there is much to see, without being late.
const most = 6
/** How long nothing is packed after the eye has leapt: what it sees now comes first. */
const calm = 1500

/**
 * `idle` ends when the card has done all it was handed. It gets no more than
 * `most` at once: parts handed over by the clock pile up on a card that is late, and make it later.
 */
export function packAway(pack: Pack, idle: () => Promise<unknown>, now = () => performance.now()) {
  let ready = false
  let drawn = -Infinity
  let under = 0
  let from = -Infinity
  let share = least
  // What a frame takes of late.
  let usual = 0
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
      // A picture that stands still may not be drawn again for a while. A late frame isn't that.
      const rests = nobody || now() - drawn > 1000
      if (rests && !under && now() >= from) hand(nobody ? unlooked : standing)
      await pause(nobody ? 4 : 16)
    }
  })()
  return {
    /** Called for each frame that a visitor sees. `busy` while its picture still lacks something. */
    frame(busy = false, still = false) {
      const at = now()
      const took = at - drawn
      drawn = at
      if (busy) {
        from = Math.max(from, at + calm)
        share = least
        usual = 0
        return
      }
      if (!ready || at < from) return
      if (took < 1000) {
        const late = usual > 0 && took > usual * 1.4
        usual = usual ? usual + (took - usual) * 0.05 : took
        share = late || under >= most ? share / 2 : share * 1.2
      }
      share = Math.round(Math.min(still ? standing : walking, Math.max(least, share)))
      if (under < most) hand(share)
    },
  }
}
