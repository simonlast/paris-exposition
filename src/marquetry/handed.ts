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
