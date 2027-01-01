import assert from 'node:assert/strict'
import test from 'node:test'
import { inOrder, pairOf, pairOrder, twoByTwo } from '../../src/marquetry/pairs.ts'
import { looseOrder } from '../../src/marquetry/loosely.ts'

// A triangle by its corners, beginning with the least, so that how it is turned makes no odds.
const nameOf = ([a, b, c]) =>
  (a <= b && a <= c ? [a, b, c] : b <= a && b <= c ? [b, c, a] : [c, a, b]).join()
const triangles = (list) =>
  Array.from({ length: list.length / 3 }, (_, t) => [...list.slice(3 * t, 3 * t + 3)])
const real = (list) =>
  triangles(list)
    .filter(([a, b, c]) => a !== b && b !== c && c !== a)
    .map(nameOf)
    .sort()
// What the card draws of it, by the one list of numbers.
const drawn = (list) => list.map((_, i) => list[i - (i % pairOf) + pairOrder[i % pairOf]])

const net = []
for (let y = 0; y < 7; y++)
  for (let x = 0; x < 7; x++) {
    const a = 8 * y + x
    net.push(a, a + 1, a + 8, a + 1, a + 9, a + 8)
  }
const shapes = {
  'a net': net,
  'one triangle': [4, 2, 9],
  'loose ones': [0, 1, 2, 3, 4, 5, 6, 7, 8],
  'a leaf with two faces': [0, 1, 2, 2, 1, 0, 5, 6, 7, 7, 6, 5],
  'three round one edge': [0, 1, 2, 1, 0, 3, 1, 0, 4],
}
for (const [name, list] of Object.entries(shapes))
  test(`${name}: the same triangles, drawn with shared corners`, () => {
    const out = twoByTwo(Uint16Array.from(list))
    assert.equal(out.length % pairOf, 0)
    assert.deepEqual(real(out), triangles(list).map(nameOf).sort())
    assert.deepEqual(drawn(out), out)
    // However a packed list has turned them, they are found again.
    const turned = Uint16Array.from(
      triangles(out).flatMap(
        ([a, b, c], t) =>
          [
            [a, b, c],
            [b, c, a],
            [c, a, b],
          ][t % 3],
      ),
    )
    const again = inOrder(turned)
    assert.deepEqual(drawn(again), again)
    assert.deepEqual(real(again), real(out))
  })
test('nearly all triangles of a net find another one', () => {
  assert.ok(twoByTwo(Uint16Array.from(net)).length <= net.length + 2 * pairOf)
})
test('loose triangles lie one behind the other, and both orders name each by its first corner', () => {
  // As the card works it out (`triangle` in glsl.ts). A card takes what a corner says from the first of three.
  const nameBy = (at) => Math.floor((at + (at % 3 === 2 ? 1 : 0)) / 3)
  for (const order of [pairOrder, looseOrder]) assert.deepEqual([order[0], order[3]].map(nameBy), [0, 1])
  const by = (list) => list.map((_, i) => list[i - (i % pairOf) + looseOrder[i % pairOf]])
  // No blank among them, and what was laid two by two stays the same.
  const loose = Uint16Array.from({ length: 30 }, (_, i) => i)
  assert.deepEqual(real(by(loose)), triangles(loose).map(nameOf).sort())
  const paired = twoByTwo(Uint16Array.from(net))
  assert.deepEqual(real(by(paired)), triangles(net).map(nameOf).sort())
})
