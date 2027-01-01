import assert from 'node:assert/strict'
import test from 'node:test'
import { foremost, wishes } from '../../src/marquetry/wishes.ts'

const turn = () => new Promise((done) => setTimeout(done))

test('What is missed most goes first, however late it was asked for', async () => {
  const wanted = wishes(2)
  const went = []
  const ends = new Map()
  const add = (id, by) =>
    wanted.add(id, by, () => (went.push(id), new Promise((...end) => ends.set(id, end))))
  add(1, 2)
  add(2, 9)
  add(3, 5)
  add(4, 5)
  await turn()
  assert.deepEqual(went, [2, 3])
  // The first one is given up, and a far worse one comes last.
  assert.equal(wanted.rank(1, 0), true)
  add(5, 1)
  add(6, 40)
  ends.get(2)[0]()
  await turn()
  assert.deepEqual(went, [2, 3, 6])
  // One is missed more by now. What went cannot be given up, and one that fails makes room too.
  wanted.rank(5, 7)
  assert.equal(wanted.rank(3, 0), false)
  ends.get(3)[1](Error('Away'))
  await turn()
  assert.deepEqual(went, [2, 3, 6, 5])
  ends.get(5)[0]()
  ends.get(6)[0]()
  await turn()
  assert.deepEqual(went, [2, 3, 6, 5, 4])
  assert.ok(wanted.busy())
  ends.get(4)[0]()
  await turn()
  assert.ok(!wanted.busy())
})

test('The foremost never waits for others to end', async () => {
  const wanted = wishes(1)
  const went = []
  for (const [id, by] of [
    [1, 2],
    [2, 9],
    [3, 5],
  ])
    wanted.add(id, by, () => (went.push(id), new Promise(() => {})))
  await turn()
  wanted.rank(3, foremost + 1)
  wanted.add(4, foremost + 2, () => (went.push(4), new Promise(() => {})))
  await turn()
  assert.deepEqual(went, [2, 4, 3])
})

test('When somebody gets the line, what is under way takes no place from them', async () => {
  const wanted = wishes(2)
  const went = []
  const ends = new Map()
  const add = (id, by) =>
    wanted.add(id, by, () => (went.push(id), new Promise((end) => ends.set(id, end))))
  add(1, 2)
  add(2, 2)
  await turn()
  wanted.makeWay()
  for (const id of [3, 4, 5]) add(id, 2)
  await turn()
  assert.deepEqual(went, [1, 2, 3, 4])
  // That one of those before ends makes no room either.
  ends.get(1)()
  await turn()
  assert.deepEqual(went, [1, 2, 3, 4])
  ends.get(3)()
  await turn()
  assert.deepEqual(went, [1, 2, 3, 4, 5])
  for (const id of [2, 4, 5]) ends.get(id)()
  await turn()
  assert.ok(!wanted.busy())
})
