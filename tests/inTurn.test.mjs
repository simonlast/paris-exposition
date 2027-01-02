import assert from 'node:assert/strict'
import test from 'node:test'
import { inTurn } from '../src/renderer/inTurn.ts'

const soon = () => new Promise((done) => setImmediate(done))
function some(most) {
  const by = new Map(),
    begun = [],
    ends = new Map(),
    back = []
  const line = inTurn(
    most,
    (key) => by.get(key),
    (key) => back.push(key),
  )
  const add = (key, n) => {
    by.set(key, n)
    line.add(key, n, () => (begun.push(key), new Promise((done) => ends.set(key, done))))
  }
  return { by, begun, ends, back, line, add }
}

test('what matters most goes first, a few at a time', async () => {
  const { begun, ends, add, line } = some(2)
  add('a', 1)
  add('b', 3)
  add('c', 2)
  await soon()
  assert.deepEqual(begun, ['b', 'c'])
  assert.equal(line.waiting(), 1)
  ends.get('c')()
  await soon()
  assert.deepEqual(begun, ['b', 'c', 'a'])
})
test('what is looked at by now overtakes, and what nobody wants goes back', async () => {
  const { begun, ends, add, by, line, back } = some(1)
  add('now', 9)
  await soon()
  add('behind', 5)
  add('far', 4)
  add('ahead', 1)
  by.set('ahead', 200)
  by.set('far', undefined)
  line.judged()
  assert.deepEqual(back, ['far'])
  ends.get('now')()
  await soon()
  assert.deepEqual(begun, ['now', 'ahead'])
})
test('one that fails makes room for the next', async () => {
  const line = inTurn(
    1,
    () => 1,
    () => {},
  )
  let went = false
  line.add('a', 2, () => Promise.reject(Error('gone')))
  line.add('b', 1, async () => void (went = true))
  await soon()
  await soon()
  assert.ok(went)
})

test('While only what is wanted much may begin, the rest waits, and then it goes on', async () => {
  const began = []
  const line = inTurn(
    4,
    () => 1,
    () => {},
  )
  line.only(200)
  for (const [key, by] of [
    ['far', 3],
    ['seen', 203],
  ])
    line.add(key, by, async () => void began.push(key))
  await new Promise((done) => setTimeout(done))
  assert.deepEqual(began, ['seen'])
  line.only(-Infinity)
  await new Promise((done) => setTimeout(done))
  assert.deepEqual(began, ['seen', 'far'])
})
