// Has the card pack the pictures of the fair in blocks once they lie there, a part at a time
// (src/marquetry/blocks.ts). Packing takes the card a few seconds in all. While nobody looks it
// gets all the time there is, and beside a visitor's frames about a millisecond of each.
type Pack = ((dots: number) => boolean) & { ready: Promise<void> }

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

// The smallest part there is (src/marquetry/blocks.ts), about a millisecond of an M4 Pro.
const part = 1 << 16
const some = 1 << 21
/** How long nothing is packed after the eye has leapt: what it sees now comes first. */
const calm = 1500

/**
 * `idle` ends when the card has done all it was handed. Nothing is packed before that: parts
 * handed over by the clock pile up on a card that is late already, and make it later.
 */
export function packAway(pack: Pack, idle: () => Promise<unknown>, now = () => performance.now()) {
  let ready = false
  let drawn = -Infinity
  let free = true
  let from = -Infinity
  void pack.ready.then(() => (ready = true))
  const unseen = () => drawn < 0 || globalThis.document?.hidden

  function hand(dots: number) {
    free = false
    // Pictures also come later, so look again now and then.
    if (!pack(dots)) from = Math.max(from, now() + 1000)
    // The work is handed over once this frame's code has ended, and only then can be waited for.
    void pause(0)
      .then(idle)
      .then(() => (free = true))
  }
  void (async () => {
    await pack.ready
    for (;;) {
      // Without a visitor's frames, one part after the other. A late frame isn't that: whoever
      // looks at a picture that stands still gets none for a while, so parts stay small there.
      const rests = unseen() || now() - drawn > 1000
      if (rests && free && now() >= from) hand(unseen() ? some : part)
      await pause(unseen() ? 4 : 16)
    }
  })()
  return {
    /** Called for each frame that a visitor sees. `busy` while its picture still lacks something. */
    frame(busy = false) {
      drawn = now()
      if (busy) from = Math.max(from, drawn + calm)
      else if (ready && free && drawn >= from) hand(part)
    },
  }
}
