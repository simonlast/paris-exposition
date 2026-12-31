import assert from 'node:assert/strict'
import test from 'node:test'
import { stockOf } from '../../src/marquetry/stock.ts'

const device = {
  made: 0,
  createBuffer({ size, usage }) {
    device.made += size
    return { size, usage, mapState: 'unmapped', destroy() {} }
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
