import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { emptied, gistOf, isEmptied, turned, wayOf, whereOf } from '../../src/marquetry/apart.ts'
import { Packer, unpack } from '../../src/loading/workshop/pack.ts'

const layout = []
// A ball whose numbers stayed behind, and one with all of them, as the site keeps them.
function lean() {
  const packer = new Packer()
  packer.add(new T.SphereGeometry())
  packer.add(new T.BoxGeometry())
  const { arrays, shapes } = packer.pack
  const lists = shapes[0].attributes
  const index = shapes[0].index
  const count = arrays[index].array.length
  const behind = new Set([...lists.map(([, i]) => i), index])
  return {
    count,
    pack: {
      shapes,
      arrays: arrays.map((a, i) =>
        behind.has(i)
          ? { ...a, array: new a.array.constructor(0), empty: [a.array.length / a.size, true] }
          : a,
      ),
      pieces: [{ lists, index, from: 0, count, scale: 1, way: 0, where: [3, 4] }],
      ways: [wayOf(undefined, layout)],
    },
  }
}

test('A shape without its numbers knows its size and where its pieces are', () => {
  const { pack, count } = lean()
  const [ball, box] = unpack(pack)
  assert.equal(ball.index.count, count)
  assert.equal(ball.attributes.position.count, new T.SphereGeometry().attributes.position.count)
  assert.ok(isEmptied(ball.attributes.position))
  assert.ok(!isEmptied(box.attributes.position))
  assert.deepEqual(whereOf(ball, 0, count, 1, layout), [3, 4])
  assert.equal(whereOf(box, 0, box.index.count, 1, layout), undefined)
})

test('Another shape of the same lists has the same pieces', () => {
  const { pack, count } = lean()
  const [ball] = unpack(pack)
  const other = new T.BufferGeometry()
  for (const [name, a] of Object.entries(ball.attributes)) other.setAttribute(name, a)
  other.setIndex(ball.index)
  assert.deepEqual(whereOf(other, 0, count, 1, layout), [3, 4])
})

test('Whatever makes a cut differ has pieces of its own', () => {
  const { pack, count } = lean()
  const [ball] = unpack(pack)
  assert.equal(whereOf(ball, 0, count - 3, 1, layout), undefined)
  assert.equal(whereOf(ball, 0, count, 2, layout), undefined)
  ball.userData.massed = 1
  assert.equal(whereOf(ball, 0, count, 1, layout), undefined)
  delete ball.userData.massed
  ball.setAttribute('normal', ball.attributes.normal.clone())
  assert.equal(whereOf(ball, 0, count, 1, layout), undefined)
})

test('A shape that was given another list on the way is known by what that comes to', () => {
  const { pack, count } = lean()
  const white = () => new T.BufferAttribute(new Float32Array(3 * 561).fill(1), 3)
  const { array } = white()
  pack.pieces[0].added = { color: gistOf({ array, size: 3 }) }
  const [ball] = unpack(pack)
  assert.equal(whereOf(ball, 0, count, 1, layout), undefined)
  ball.setAttribute('color', white())
  assert.deepEqual(whereOf(ball, 0, count, 1, layout), [3, 4])
  const red = white()
  red.setY(300, 0.5)
  ball.setAttribute('color', red)
  assert.equal(whereOf(ball, 0, count, 1, layout), undefined)
})

test('A list that is written in other numbers on the way still leads to the pieces', () => {
  const { pack, count } = lean()
  pack.pieces[0].turned = { normal: 'Int16Array4' }
  const [ball] = unpack(pack)
  assert.equal(whereOf(ball, 0, count, 1, layout), undefined)
  const { normal } = ball.attributes
  const short = (a) => (turned(a, normal), a)
  ball.setAttribute(
    'normal',
    short(emptied(new T.BufferAttribute(new Int16Array(0), 4, true), normal.count)),
  )
  assert.deepEqual(whereOf(ball, 0, count, 1, layout), [3, 4])
  // In numbers that nothing was cut from.
  ball.setAttribute(
    'normal',
    short(emptied(new T.BufferAttribute(new Float32Array(0), 3), normal.count)),
  )
  assert.equal(whereOf(ball, 0, count, 1, layout), undefined)
})

test('A list that was written anew twice is still known by the first', () => {
  const { pack, count } = lean()
  pack.pieces[0].turned = { normal: 'Int16Array4' }
  const [ball] = unpack(pack)
  const { normal } = ball.attributes
  const three = new T.BufferAttribute(new Int16Array(3 * normal.count), 3, true)
  const four = new T.BufferAttribute(new Int16Array(4 * normal.count), 4, true)
  turned(three, normal)
  turned(four, three)
  ball.setAttribute('normal', three)
  assert.equal(whereOf(ball, 0, count, 1, layout), undefined)
  ball.setAttribute('normal', four)
  assert.deepEqual(whereOf(ball, 0, count, 1, layout), [3, 4])
})
