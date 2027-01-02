// Work that is started a few at a time, what matters most first. What matters changes as one walks,
// so it is judged anew again and again, and what nobody wants any more goes back.

type Waits<K> = { key: K; start: () => Promise<unknown>; by: number }

/**
 * Has at most `most` under way. `judge` tells how much one is wanted, or nothing if it isn't any
 * more: then `back` hears of it.
 */
export function inTurn<K>(most: number, judge: (key: K) => number | undefined, back: (key: K) => void) {
  // The one that is wanted most stands last.
  let line: Waits<K>[] = [],
    busy = 0,
    planned = false,
    least = -Infinity
  function go() {
    planned = false
    while (busy < most && line.length && line.at(-1)!.by >= least) {
      const { start } = line.pop()!
      busy++
      const over = () => {
        busy--
        plan()
      }
      start().then(over, over)
    }
  }
  // All that comes in one moment is put in order before the first of them starts.
  function plan() {
    if (planned) return
    planned = true
    queueMicrotask(go)
  }
  const order = () => line.sort((a, b) => a.by - b.by)
  return {
    add(key: K, by: number, start: () => Promise<unknown>) {
      line.push({ key, start, by })
      order()
      plan()
    },
    judged() {
      if (!line.length) return
      const all = line
      line = []
      for (const one of all) {
        const by = judge(one.key)
        if (by === undefined) back(one.key)
        else line.push({ ...one, by })
      }
      order()
      plan()
    },
    /** From now on only what is wanted that much begins. */
    only(from: number) {
      if (from === least) return
      least = from
      plan()
    },
    waiting: () => line.length,
    busy: () => busy,
  }
}
