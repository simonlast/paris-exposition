// What a worker hands over a browser doesn't count when it decides whether to clear up. So lists
// that nobody reads any more stay until something else makes it look: of 1.5 GB of pieces that went
// to the card 1.45 GB were still there, however busy the page was.

/** Gives back the room of numbers at once. Views of the buffer are empty afterwards. */
export function spent(buffer: ArrayBufferLike) {
  if (buffer instanceof ArrayBuffer && !buffer.detached) buffer.transfer(0)
}

/**
 * The answer of a worker, with its lists taken over so that the browser counts them as the page's
 * own and clears them up in time. Nothing is copied. Everything else in it stays as it is.
 */
export function owned<V>(answer: V): V {
  // As soon as a buffer is taken over, its old views no longer know where they lay.
  const views = new Map<ArrayBufferView, [from: number, long: number]>()
  each(answer, (one) => {
    if (one instanceof ArrayBuffer) return one
    views.set(one, [one.byteOffset, (one as Uint8Array).length ?? one.byteLength])
    return one
  })
  const moved = new Map<ArrayBuffer, ArrayBuffer>()
  const move = (from: ArrayBuffer) => {
    let to = moved.get(from)
    if (!to) moved.set(from, (to = from.transfer()))
    return to
  }
  return each(answer, (one) => {
    if (one instanceof ArrayBuffer) return move(one)
    if (!(one.buffer instanceof ArrayBuffer)) return one
    return new (one.constructor as Uint8ArrayConstructor)(move(one.buffer), ...views.get(one)!)
  }) as V
}
/** Puts something else in the place of each list in an answer. */
function each(value: unknown, change: (one: ArrayBuffer | ArrayBufferView) => unknown): unknown {
  if (!value || typeof value !== 'object') return value
  if (value instanceof ArrayBuffer || ArrayBuffer.isView(value)) return change(value)
  if (Array.isArray(value)) {
    // Long rows of plain numbers hold no list.
    if (typeof value[0] !== 'number') value.forEach((one, i) => (value[i] = each(one, change)))
  } else if (Object.getPrototypeOf(value) === Object.prototype)
    for (const [key, one] of Object.entries(value))
      (value as Record<string, unknown>)[key] = each(one, change)
  return value
}

/**
 * Has the browser look once for what nobody holds any more, and tells whether it could. A page that draws
 * all the time is never idle enough for it to do so by itself: 1.5 GB from the opening of a large scene
 * were still there minutes later. It counts room that is asked for, whether or not anything is ever
 * written there, so asking for much and giving it back at once is enough. Most of the looking goes on
 * beside the page, but the page stands still for the end of it.
 */
export function search() {
  try {
    // One alone was not always enough.
    const asked = [new ArrayBuffer(2 ** 30), new ArrayBuffer(2 ** 30)]
    asked.forEach(spent)
    return true
  } catch {
    return false // Where there is no such room the browser looks often enough.
  }
}
/**
 * Searches until something that was held for a while is gone, but not for ever. As each search holds the page
 * up, it waits for a moment that is `quiet`, though not for good.
 */
export function clearUp(quiet = () => true, searches = 2, tries = 6, held?: object, waits = 60) {
  if (waits && !quiet())
    return void setTimeout(() => clearUp(quiet, searches, tries, held, waits - 1), 500)
  // Whatever is new can go in a small search of new things alone, and then looks as if all had been
  // looked through. So only what has been held for a while tells, from the second time on.
  const left = held && new WeakRef(held),
    next = {}
  held = undefined
  if (!search()) return
  setTimeout(() => {
    // The first search may have begun long ago, and what was still held then stays until the next.
    const more = left && !left.deref() ? searches - 1 : searches
    if (more && tries > 1) clearUp(quiet, more, tries - 1, next)
  }, 10_000)
}
