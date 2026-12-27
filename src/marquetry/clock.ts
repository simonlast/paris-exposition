// How long the card works on a picture. A page can't tell that from outside: it hears that a
// picture is done only when it has time to listen, and pictures come as evenly from a card that is
// busy for 5 ms as from one that is busy for 16. So the card notes its own time where a
// picture begins and where it ends.

/** So many pictures can be under way at once. One more goes untimed. */
const slots = 6

export type Clock = ReturnType<typeof clockOf>
export function clockOf(device: GPUDevice) {
  const times = device.createQuerySet({ type: 'timestamp', count: 2 * slots })
  const free = Array.from({ length: slots }, (_, slot) => ({
    slot,
    // What a set of times is written to starts at a multiple of 256.
    answers: device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC,
    }),
    back: device.createBuffer({ size: 16, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }),
  }))
  let now: (typeof free)[number] | undefined,
    begun = false,
    // The number of the picture, and when the card was done with the one before.
    picture = 0,
    last = { picture: 0, end: 0n },
    hears: ((ms: number) => void) | undefined
  return {
    /** Who wants to know how many milliseconds each picture took, some pictures later. */
    tells: (to: (ms: number) => void) => void (hears = to),
    /** Work begins, perhaps for a picture. Only the first of each picture counts. */
    begins(encoder: GPUCommandEncoder) {
      if (!hears || begun) return
      begun = true
      now ??= free.pop()
      if (!now) return
      encoder
        .beginComputePass({
          timestampWrites: { querySet: times, beginningOfPassWriteIndex: 2 * now.slot },
        })
        .end()
    },
    /** What was written down belonged to no picture. */
    idles: () => void (begun = false),
    /** For the last pass of a picture. */
    ends: (): GPURenderPassTimestampWrites | undefined =>
      now && { querySet: times, endOfPassWriteIndex: 2 * now.slot + 1 },
    /** The picture is written down. Returns what to do once it was handed over. */
    ended(encoder: GPUCommandEncoder) {
      const mine = ++picture
      const one = now
      now = undefined
      begun = false
      if (!one) return
      encoder.resolveQuerySet(times, 2 * one.slot, 2, one.answers, 0)
      encoder.copyBufferToBuffer(one.answers, 0, one.back, 0, 16)
      return () =>
        void one.back.mapAsync(GPUMapMode.READ).then(
          () => {
            const [start, end] = new BigUint64Array(one.back.getMappedRange())
            one.back.unmap()
            free.push(one)
            // A picture may be begun while the card still works on the one before.
            const from = last.picture === mine - 1 && last.end > start ? last.end : start
            last = { picture: mine, end }
            // A card may set its clock back when it wakes.
            if (end > from && start) hears?.(Number(end - from) / 1e6)
          },
          () => {},
        )
    },
  }
}
