// Work of a worker that must not hold up what somebody waits for. All of it takes turns in one line,
// and as long as anything more urgent is under way it gets a small share of the time only.

/** What it needs to know of the time. Tests bring their own. */
export type Clock = { now: () => number; wait: (ms: number) => Promise<void> }
const real: Clock = {
  now: () => performance.now(),
  wait: (ms) => new Promise((done) => setTimeout(done, ms)),
}

export type Aside = {
  /** Waits for the next turn. It lasts until `over` says no more, and ends with `leave`. */
  enter: () => Promise<void>
  over: () => boolean
  leave: () => void
}
/** `urgent` tells whether something else is under way. A turn takes `long` ms, or then one every `rare` ms. */
export function aside(urgent: () => boolean, { long = 8, rare = 80, clock = real } = {}): Aside {
  let line = Promise.resolve(),
    leave = () => {},
    since = 0,
    left = -Infinity
  return {
    async enter() {
      const before = line
      let done = () => {}
      line = new Promise((end) => (done = end))
      await before
      leave = done
      // Everybody who has a message waiting is heard first.
      await clock.wait(0)
      while (urgent() && clock.now() - left < rare) await clock.wait(4)
      since = clock.now()
    },
    over: () => clock.now() - since >= (urgent() ? long / 4 : long),
    leave() {
      left = clock.now()
      leave()
    },
  }
}
