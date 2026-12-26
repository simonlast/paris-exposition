// How the files of the sun's own view are packed (tools/light/sunview/pages.py).

/** Spots along a page, and pages along a file. */
export const side = 128,
  along = 8
const spots = side * side

/** Which pages a file holds, by their place in it, row by row. */
export function pagesIn(file: Uint8Array) {
  const there: number[] = []
  for (let i = 0; i < along * along; i++) if ((file[i >> 3] >> (i & 7)) & 1) there.push(i)
  return there
}
/** The lowest height of each page that is asked for and there, and its heights above that, in steps. */
export function unpacked(file: Uint8Array, wanted: number[]) {
  const there = pagesIn(file)
  const pages = wanted.filter((page) => there.includes(page))
  const head = (along * along) / 8
  const lows = new DataView(file.buffer, file.byteOffset + head, 4 * there.length)
  const from = head + 4 * there.length,
    high = from + spots * there.length
  const low = new Int32Array(pages.length)
  const heights = new Uint16Array(spots * pages.length)
  pages.forEach((page, k) => {
    const at = there.indexOf(page)
    low[k] = lows.getInt32(4 * at, true)
    // Each number is how far a spot lies off the plane through its three neighbours.
    for (let y = 0, i = 0; y < side; y++)
      for (let x = 0, row = 0; x < side; x++, i++) {
        const told = file[from + spots * at + i] | (file[high + spots * at + i] << 8)
        row += told & 1 ? -(told + 1) / 2 : told / 2
        heights[spots * k + i] = row + (y ? heights[spots * k + i - side] : 0)
      }
  })
  return { pages, low, heights }
}
