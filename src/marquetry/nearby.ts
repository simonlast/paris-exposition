// Which part of a library is fetched next while nobody waits for one. Files hold the rough steps
// first, and in each stretch of them neighbours lie together. So what lies beside something that
// was just asked for is what a visitor sees a few steps further on.

/** A stretch of blocks in a file, the last one included. */
export type Part = { file: number; first: number; last: number; beside?: true }

/**
 * `sizes` says how long each block of each file is, `has` whether one is there. `far` is how many
 * bytes of the first files are worth having wherever somebody goes, and `near` how many may come
 * because they lie beside something that was asked for.
 */
export function nearby(
  sizes: number[][],
  has: (file: number, block: number) => boolean,
  far: number,
  near = far / 2,
) {
  // The file that was asked for last is the last one here.
  const touched = new Set<number>()
  // What somebody has set out for. If it fails it is not tried again here: whoever needs it asks.
  const taken = sizes.map((blocks) => new Uint8Array(blocks.length))
  // Files with nothing left to fetch.
  const done = new Set<number>()
  let rest = 0
  const lengths = sizes.map((blocks) => blocks.reduce((a, b) => a + b, 0))
  function missing(file: number, most: number): Part | undefined {
    if (!lengths[file] || done.has(file)) return
    const free = (block: number) => !taken[file][block] && !has(file, block)
    const many = sizes[file].length
    let first = 0
    while (first < many && !free(first)) first++
    if (first === many) return void done.add(file)
    let last = first
    while (last + 1 < many && last + 1 - first < most && free(last + 1)) last++
    taken[file].fill(1, first, last + 1)
    return { file, first, last }
  }
  function beside(most: number) {
    if (near <= 0) return
    const latest = [...touched].reverse()
    for (const away of [0, 1, -1])
      for (const file of latest) {
        const part = missing(file + away, most)
        if (!part) continue
        for (let k = part.first; k <= part.last; k++) near -= sizes[part.file][k]
        return { ...part, beside: true as const }
      }
  }
  function rough(most: number) {
    while (rest < sizes.length && far > 0) {
      const part = missing(rest, most)
      if (part) return part
      far -= lengths[rest++]
    }
  }
  return {
    /** Of a part that `next` told these blocks didn't come after all, and are told again. */
    back({ file, first, last, beside }: Part) {
      taken[file].fill(0, first, last + 1)
      done.delete(file)
      if (beside) for (let k = first; k <= last; k++) near += sizes[file][k]
      // Whoever goes through the files from the first one on starts there again.
      while (rest > file) far += lengths[--rest]
    },
    /** Somebody asked for a block of this file. */
    touch(file: number) {
      touched.delete(file)
      touched.add(file)
    },
    /** The next part, of at most so many blocks: from around the visitor first, or from everywhere. */
    next: (most: number, around: boolean) =>
      around ? (beside(most) ?? rough(most)) : (rough(most) ?? beside(most)),
  }
}
