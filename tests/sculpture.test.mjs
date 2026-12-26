import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { decodeCast } from '../src/kit/sculpture.ts'
import { sites, stuffs } from '../src/kit/sculptureSites.ts'
const read = (name) => {
  const b = readFileSync('public/sculpture/' + name + '.bin')
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
}
test('Each statue has its files, stands on its foot and closes', () => {
  for (const { cast, stuff } of sites) {
    assert.ok(stuffs[stuff])
    for (const map of ['normal', 'shade']) assert.ok(existsSync(`public/sculpture/${cast}-${map}.webp`))
    const { near, far } = decodeCast(read(cast), cast)
    for (const g of [near, far]) {
      const p = g.attributes.position
      assert.ok(g.index.array.every((i) => i < p.count))
      g.computeBoundingBox()
      const { min, max } = g.boundingBox
      const metres = g.userData.unit
      assert.ok(Math.abs(min.y * metres) < 0.02, cast + ' floats')
      // The fountains of the Place de la Concorde are the tallest, some 9 m.
      assert.ok((max.y - min.y) * metres < 10, cast + ' is too tall')
    }
    // The two long dragons on the roof of Indochina carry the most.
    assert.ok(near.index.count / 3 <= 90000 && far.index.count / 3 <= 10000, cast + ' is too fine')
  }
})
test('A damaged statue file is refused', () => {
  const data = read(sites[0].cast)
  assert.throws(() => decodeCast(data.slice(0, 5000)), /Short|Trailing|offset|length/)
  assert.throws(() => decodeCast(new ArrayBuffer(64)), /Invalid/)
})
