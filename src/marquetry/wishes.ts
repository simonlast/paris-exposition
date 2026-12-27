// What a page still wants to have fetched. What is missed most goes first, however late it was
// asked for, and what nobody wants any more never goes.

type Wish = { id: number; by: number; start: () => Promise<unknown> }

/** Starts at most `most` wishes at a time, the worst one first. */
export function wishes(most: number) {
  const waiting = new Map<number, Wish>()
  // The same, the worst one last. It is put in order once for all that came in one moment.
  let order: Wish[] = []
  let sorted = true,
    planned = false,
    busy = 0
  const plan = () => {
    if (planned || busy >= most || !waiting.size) return
    planned = true
    queueMicrotask(go)
  }
  function go() {
    planned = false
    if (!sorted) {
      order = [...waiting.values()].sort((a, b) => a.by - b.by || b.id - a.id)
      sorted = true
    }
    while (busy < most && order.length) {
      const { id, start } = order.pop()!
      if (!waiting.delete(id)) continue
      busy++
      const end = () => {
        busy--
        plan()
      }
      start().then(end, end)
    }
  }
  return {
    /** Whether anything is waiting or under way. */
    busy: () => busy + waiting.size > 0,
    add(id: number, by: number, start: Wish['start']) {
      waiting.set(id, { id, by, start })
      sorted = false
      plan()
    },
    /** How much it is missed by now, or 0 to give it up. True if it was still waiting and is gone. */
    rank(id: number, by: number) {
      const wish = waiting.get(id)
      if (!wish) return false
      if (by <= 0) return waiting.delete(id)
      if (wish.by !== by) sorted = false
      wish.by = by
      return false
    },
  }
}
