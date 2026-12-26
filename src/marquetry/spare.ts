// What nobody asked for yet may have the line only while nobody else needs it. Six parts of a
// megabyte take half a second there, and whoever waits for one small step after the other would wait
// behind them each time. So they stop at once, and what has come of them is kept.

/** Nobody has needed anything for so many milliseconds. Some ask again once they have drawn. */
const calm = 100

export function spareLine(bring: typeof fetch = fetch, now = () => performance.now()) {
  // How many wait for something, until when nothing else may come, and who would have to stop.
  let waiting = 0,
    last = -Infinity,
    held = false
  const stops = new Set<AbortController>()
  const halt = () => {
    for (const stop of stops) stop.abort()
    stops.clear()
  }
  /** Asks for what can wait, and tells how it went on: `stopped` if somebody else needed the line. */
  async function part(url: string, init: RequestInit, got: (bytes: Uint8Array<ArrayBuffer>) => void) {
    const stop = new AbortController()
    stops.add(stop)
    let status = 0
    try {
      const answer = await bring(url, { ...init, priority: 'low', signal: stop.signal })
      status = answer.status
      if (!answer.ok || !answer.body) return { status, stopped: false, whole: false }
      const reader = answer.body.getReader()
      while (true) {
        const { done, value } = await reader.read()
        if (done) return { status, stopped: false, whole: true }
        got(value)
      }
    } catch {
      return { status, stopped: stop.signal.aborted, whole: false }
    } finally {
      stops.delete(stop)
    }
  }
  return {
    /** Somebody waits for something from now on, until `give`. */
    take() {
      if (!waiting++) halt()
    },
    give() {
      if (!--waiting) last = now()
    },
    /** Nothing that can wait comes while this is on. */
    hold(on: boolean) {
      held = on
      if (on) halt()
    },
    /** Whether the line is free for what can wait. */
    free: () => !waiting && !held && now() - last >= calm,
    part,
  }
}
