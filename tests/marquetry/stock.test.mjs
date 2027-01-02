import assert from 'node:assert/strict'
import test from 'node:test'
import { stockOf } from '../../src/marquetry/stock.ts'

const device = {
  made: 0,
  createBuffer({ size, usage }) {
    device.made += size
    return { size, usage, mapState: 'unmapped', destroy() {} }
  },
  createTexture({ size: [w, h], sampleCount }) {
    device.made += 4 * w * h * sampleCount
    return { destroy() {} }
  },
}

test('a list gets the room that another one left', () => {
  const stock = stockOf(device, undefined, 1000, 5)
  const [long, longer] = [stock.room(100, 1), stock.room(150, 1)]
  assert.equal(device.made, 250)
  stock.give(longer)
  stock.give(long)
  // The smallest that will do, for this use, and none that is far too long.
  assert.equal(stock.room(80, 1), long)
  assert.notEqual(stock.room(80, 2), longer)
  assert.notEqual(stock.room(60, 1), longer)
  assert.notEqual(stock.room(160, 1), longer)
  assert.equal(stock.room(150, 1), longer)
  assert.equal(stock.bytes(), 0)
})

test('views whose lists go to and fro in size make nothing new', () => {
  const stock = stockOf(device, undefined, 1000, 5)
  const sizes = [90, 97, 88, 100, 92]
  let list = stock.room(100, 1)
  const before = device.made
  for (let i = 0; i < 40; i++) {
    stock.give(list)
    list = stock.room(sizes[i % 5], 1)
  }
  assert.equal(device.made, before)
})

const pictures = (stock, side) =>
  ['rg11b10ufloat', 'depth32float'].map((f) => stock.texture(f, side, side, 4, 16).thing)

test('two sizes of one picture take turns, and no more is on the card than with the large one', async () => {
  device.made = 0
  const stock = stockOf(device, undefined, 600, 50)
  let now = pictures(stock, 5)
  for (const side of [4, 5, 4, 5]) {
    now.forEach(stock.give)
    now = pictures(stock, side)
    await null
    const used = 32 * side ** 2
    assert.ok(stock.bytes() + used <= 800 + 600, `${stock.bytes()} wait, ${used} are in use`)
  }
  assert.equal(device.made, 800 + 512)
})

test('what waits is let go only once the picture is through', async () => {
  const stock = stockOf(device, undefined, 1000, 50)
  const small = pictures(stock, 4)
  const large = pictures(stock, 5)
  small.forEach(stock.give)
  const before = device.made
  large.forEach(stock.give)
  assert.deepEqual(new Set(pictures(stock, 4)), new Set(small))
  assert.equal(device.made, before)
})
