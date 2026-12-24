// Has the card pack the pictures of the fair in blocks once they lie there, a part at a time
// (src/marquetry/blocks.ts). Packing takes the card a few seconds in all. While nobody looks it
// gets all the time there is, and beside a visitor's frames about a millisecond of each.
type Pack = ((dots: number) => boolean) & { ready: Promise<void> }

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export function packAway(pack: Pack, idle: () => Promise<unknown>) {
  let drawn = -Infinity
  // How many dots the card packs in a millisecond, once it was seen doing nothing else.
  let speed = 0
  const some = 1 << 21
  void (async () => {
    await pack.ready
    for (;;) {
      const looks = performance.now() - drawn < 200
      if (looks) {
        const share = speed ? Math.min(1 << 20, Math.max(1 << 16, speed)) : 1 << 17
        // Pictures also come later, so look again now and then.
        await pause(pack(share) ? 12 : 2000)
        continue
      }
      const start = performance.now()
      const left = pack(some)
      await idle()
      const took = performance.now() - start
      if (left && performance.now() - drawn > took) speed = Math.max(speed, some / Math.max(1, took))
      await pause(left ? 0 : 1000)
    }
  })()
  return {
    /** Called for each frame that a visitor sees. */
    frame: () => void (drawn = performance.now()),
  }
}
