// Long work that can be left off here and there: a generator that yields wherever everything
// is in order and somebody else may have a turn. A tool runs it in one go. A page stops at
// the next such place once it has worked for a few hundredths of a second, so that it goes on
// moving, answering and taking in files while a scene is built.
export type Turns<R> = Generator<void, R, void>

export function atOnce<R>(work: Turns<R>): R {
  for (;;) {
    const { done, value } = work.next()
    if (done) return value
  }
}

// Unlike a timer this is not slowed down in a tab that nobody looks at. An open channel would
// keep a tool from ending, so there is one only while somebody waits.
let channel: MessageChannel | undefined
const waiting: (() => void)[] = []
/** Lets whoever waits have a turn. */
export const turn = () =>
  new Promise<void>((resolve) => {
    if (!channel) {
      channel = new MessageChannel()
      channel.port1.onmessage = () => {
        waiting.shift()?.()
        if (waiting.length) return
        channel?.port1.close()
        channel = undefined
      }
    }
    waiting.push(resolve)
    channel.port2.postMessage(0)
  })

/** `most` milliseconds at a stretch, as far as the places where it can stop allow that. */
export async function inTurns<R>(work: Turns<R>, most = 30): Promise<R> {
  let since = performance.now()
  for (;;) {
    const { done, value } = work.next()
    if (done) return value
    if (performance.now() - since < most) continue
    await turn()
    since = performance.now()
  }
}

/**
 * The same for work that waits here and there by itself. What it waits for is often there already,
 * and then nobody else has a turn. So it asks this in between, which only gives something to wait
 * for once `most` milliseconds are over.
 */
export function resting(most: number | (() => number) = 30) {
  let since = performance.now(),
    pause: Promise<void> | undefined
  return () => {
    if (performance.now() - since >= (typeof most === 'number' ? most : most()))
      pause ??= turn().then(() => {
        since = performance.now()
        pause = undefined
      })
    return pause
  }
}
