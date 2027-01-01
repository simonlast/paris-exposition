/**
 * What was given back on the card and will soon be wanted again. Mirrors change their size as one
 * walks past, and each answer of the card needs a buffer to be read from. To make such things
 * anew takes the card time, a hundred megabytes in one picture hold it up. So they wait here for
 * a minute, and the one that waited longest goes first. Together with what is in use they take at most
 * `most` bytes more than was ever in use at once. So whoever moves, with fewer dots, keeps the large
 * pictures of a rest waiting, and no more is on the card than at that rest.
 */
export function stockOf(
  device: GPUDevice,
  /** Destroys what nobody wanted again, once the card needs it no more. */
  drop: (thing: { destroy(): void }) => void = (thing) => thing.destroy(),
  most = 256 * 2 ** 20,
  rest = 60000,
) {
  type Thing = GPUBuffer | GPUTexture
  type One = { thing: Thing; bytes: number; since: number }
  const kinds = new WeakMap<Thing, { key: string; bytes: number }>()
  // The oldest first, in all and of each kind.
  const all = new Set<One>()
  const shelves = new Map<string, One[]>()
  let bytes = 0,
    used = 0,
    mostUsed = 0
  let turn: ReturnType<typeof setTimeout> | undefined,
    full = false
  function out(one: One) {
    const { key } = kinds.get(one.thing)!
    const shelf = shelves.get(key)!
    shelf.splice(shelf.indexOf(one), 1)
    if (!shelf.length) shelves.delete(key)
    all.delete(one)
    bytes -= one.bytes
    return one.thing
  }
  const room = () => most + mostUsed - used
  function sweep() {
    full = false
    const now = performance.now()
    for (const one of all) {
      if (bytes <= room() && now - one.since < rest) break
      drop(out(one))
    }
    clearTimeout(turn)
    turn = all.size ? setTimeout(sweep, rest) : undefined
  }
  // Not before the picture is through. Whoever sets off gives the large pictures back and then asks for the
  // small ones, which have waited longest.
  function look() {
    if (full || bytes <= room()) return
    full = true
    queueMicrotask(sweep)
  }
  function take<A extends Thing>(key: string, size: number, make: () => A) {
    // The one that came last, as the others may then rest long enough to go.
    const found = shelves.get(key)?.at(-1)
    if (found) stock.again++
    else stock.made++
    const thing = found ? (out(found) as A) : make()
    if (!found) kinds.set(thing, { key, bytes: size })
    used += size
    mostUsed = Math.max(mostUsed, used)
    look()
    return { thing, used: !!found }
  }
  /** Of those that were given back, the smallest buffer for this use from `least` to `largest` bytes. */
  function fitting(usage: number, least: number, largest: number) {
    let best: One | undefined
    for (const one of all) {
      const { thing, bytes } = one
      if (!('usage' in thing) || !('mapState' in thing) || thing.usage !== usage) continue
      if (bytes >= least && bytes <= largest && !(best && best.bytes <= bytes)) best = one
    }
    return best
  }
  const stock = {
    /** How many were made, and how many were handed out again. */
    made: 0,
    again: 0,
    bytes: () => bytes,
    /** Holds what it held before, if it was used. */
    buffer: (size: number, usage: number) =>
      take(`${size} ${usage}`, size, () => device.createBuffer({ size, usage })).thing,
    /** One for a list that has no length of its own: up to twice as long as asked for. */
    room(size: number, usage: number, largest = 2 * size) {
      const { bytes = size } = fitting(usage, size, largest) ?? {}
      return stock.buffer(bytes, usage)
    },
    /** A flat picture. Tells whether it was used, and so holds something. */
    texture(format: GPUTextureFormat, w: number, h: number, samples: number, usage: number, levels = 1) {
      const each = format === 'rgba32float' ? 16 : /^rgba16/.test(format) ? 8 : 4
      return take([format, w, h, samples, usage, levels].join(), w * h * samples * each, () =>
        device.createTexture({
          size: [w, h],
          format,
          sampleCount: samples,
          usage,
          mipLevelCount: levels,
        }),
      )
    },
    /** Hand back what came from here, once nothing on the page uses it any more. */
    give(thing: Thing) {
      const kind = kinds.get(thing)
      if (!kind) return drop(thing)
      const one = { thing, bytes: kind.bytes, since: performance.now() }
      all.add(one)
      const shelf = shelves.get(kind.key)
      if (shelf) shelf.push(one)
      else shelves.set(kind.key, [one])
      bytes += one.bytes
      used -= one.bytes
      look()
      turn ??= setTimeout(sweep, rest)
    },
  }
  return stock
}
export type Stock = ReturnType<typeof stockOf>
