import assert from 'node:assert/strict'
import { test } from 'node:test'
import { along, pagesIn, side, unpacked } from '../src/light/sunPages.ts'

// Packs pages as tools/light/sunview/pages.py does.
function packed(pages) {
  const spots = side * side
  const head = new Uint8Array((along * along) / 8)
  const low = new Int32Array(pages.length)
  const small = new Uint8Array(spots * pages.length),
    large = new Uint8Array(spots * pages.length)
  pages.forEach(({ place, height }, k) => {
    head[place >> 3] |= 1 << (place & 7)
    low[k] = Math.min(...height)
    const at = (x, y) => (x < 0 || y < 0 ? 0 : height[y * side + x] - low[k])
    for (let y = 0; y < side; y++)
      for (let x = 0; x < side; x++) {
        const off = ((at(x, y) - at(x - 1, y) - at(x, y - 1) + at(x - 1, y - 1)) << 16) >> 16
        const told = off < 0 ? -2 * off - 1 : 2 * off
        small[k * spots + y * side + x] = told & 255
        large[k * spots + y * side + x] = told >> 8
      }
  })
  return new Uint8Array(Buffer.concat([head, new Uint8Array(low.buffer), small, large]))
}
const wild = (seed) =>
  Int32Array.from({ length: side * side }, (_, i) => ((i * 7919 * seed) % 60000) - 3000)

test('a file of the sun gives back its heights, for the pages that are asked for', () => {
  const pages = [
    { place: 3, height: wild(1) },
    { place: 17, height: wild(5) },
    { place: 63, height: wild(11) },
  ]
  const file = packed(pages)
  assert.deepEqual(pagesIn(file), [3, 17, 63])
  const got = unpacked(file, [63, 4, 17])
  assert.deepEqual(got.pages, [63, 17])
  for (const [k, page] of [pages[2], pages[1]].entries())
    for (let i = 0; i < side * side; i++)
      assert.equal(got.heights[k * side * side + i] + got.low[k], page.height[i])
})
