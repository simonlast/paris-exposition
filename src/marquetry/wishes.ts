// What a page still wants to have fetched. What is missed most goes first, however late it was
// asked for, and what nobody wants any more never goes.

/**
 * From here on something is so plainly wrong where somebody goes that all else waits for it, on the
 * line as well.
 */
export const foremost = 1e5

type Wish = { id: number; by: number; start: () => Promise<unknown> }

/** Starts at most `most` wishes at a time, the worst one first. The foremost never wait. */
export function wishes(most: number) {
  const waiting = new Map<number, Wish>()
  // The same, the worst one last. It is put in order once for all that came in one moment.
  let order: Wish[] = []
  let sorted = true,
    planned = false,
    busy = 0
  // Those that were under way when others got the line (`makeWay`). They don't count until they end.
  let aside = 0,
    since = {}
  const plan = (urges = false) => {
    if (planned || !waiting.size || (busy >= most && !urges)) return
    planned = true
    queueMicrotask(go)
  }
  function go() {
    planned = false
    if (!sorted) {
      order = [...waiting.values()].sort((a, b) => a.by - b.by || b.id - a.id)
      sorted = true
    }
    while (order.length && (busy < most || order.at(-1)!.by >= foremost)) {
      const { id, start } = order.pop()!
      if (!waiting.delete(id)) continue
      busy++
      const mine = since
      const end = () => {
        if (mine === since) busy--
        else aside--
        plan()
      }
      start().then(end, end)
    }
  }
  return {
    /** Whether anything is waiting or under way. */
    busy: () => busy + aside + waiting.size > 0,
    /** Whoever asks from now on finds all places free, as what is under way waits for the line. */
    makeWay() {
      aside += busy
      busy = 0
      since = {}
      plan()
    },
    add(id: number, by: number, start: Wish['start']) {
      waiting.set(id, { id, by, start })
      sorted = false
      plan(by >= foremost)
    },
    /** How much it is missed by now, or 0 to give it up. True if it was still waiting and is gone. */
    rank(id: number, by: number) {
      const wish = waiting.get(id)
      if (!wish) return false
      if (by <= 0) return waiting.delete(id)
      if (wish.by !== by) sorted = false
      wish.by = by
      plan(by >= foremost)
      return false
    },
  }
}
