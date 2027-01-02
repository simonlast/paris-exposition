import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ballPages } from '../../src/marquetry/balls.ts'

test('Balls keep their place on the card, and only what changed is sent', () => {
  const pages = ballPages(600, 'which', 11)
  const { own } = pages
  let card = new Float32Array(0),
    sent = 0
  // As the card does it.
  const send = () => {
    const runs = card.length < own.at.length ? [0, own.used] : own.changed
    if (card.length < own.at.length) card = new Float32Array(own.at.length)
    sent = 0
    for (let i = 0; i < runs.length; i += 2) {
      card.set(own.at.subarray(runs[i], runs[i + 1]), runs[i])
      sent += runs[i + 1] - runs[i]
    }
    own.changed.length = 0
  }
  const held = new Map()
  let seed = 1
  const random = (n) => (seed = (seed * 48271) % 2147483647) % n
  for (let turn = 0; turn < 3000; turn++) {
    const page = random(600)
    if (random(3)) {
      const list = held.get(page) ?? [],
        count = Math.max(list.length, 1 + random(2000))
      const from = pages.take(page, count)
      for (let k = list.length; k < count; k++) {
        list.push(turn + k / 4096)
        own.at.fill(Math.fround(list[k]), 4 * (from + k), 4 * (from + k + 1))
      }
      pages.touch(from, from + count)
      held.set(page, list)
    } else {
      pages.drop(page)
      held.delete(page)
    }
    if (turn % 7) continue
    send()
    for (const [page, list] of held)
      for (const k of [0, list.length >> 1, list.length - 1])
        assert.equal(card[4 * (card[page] + k) + 3], Math.fround(list[k]))
  }
  // Room that was given back is used again.
  assert.ok(own.used / 4 < 3 * [...held.values()].reduce((n, list) => n + list.length, 0) + 150)
  send()
  pages.touch(200, 210)
  pages.touch(210, 220)
  send()
  assert.equal(sent, 80)
})

test('Many copies get the same ball at once, and no others do', () => {
  const pages = ballPages(8, 'which', 11)
  const from = pages.take(3, 100)
  pages.own.changed.length = 0
  pages.fill([1, 2, 3, 4], from + 10, from + 60)
  assert.deepEqual(pages.own.changed, [4 * (from + 10), 4 * (from + 60)])
  for (let i = 0; i < 100; i++)
    assert.deepEqual(
      [...pages.own.at.subarray(4 * (from + i), 4 * (from + i + 1))],
      i < 10 || i >= 60 ? [0, 0, 0, 0] : [1, 2, 3, 4],
    )
})
