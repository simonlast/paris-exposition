import test from 'node:test'
import assert from 'node:assert/strict'
import { due, mentions, parse, scored } from '../tools/notes.mjs'

const note = parse(`---
seen: 2026-12-22T22:40Z
expect: 6
---

# A garden

## The scene now
A garden by
the river. It follows [[A2]].

## What still differs
- The hedge is low. [[A2]] shows it high.
- The path.

## History
- 8: Bare ground.
- 26.1: Planted.
`)

test('A note is read part by part, and its lines run on', () => {
  assert.equal(note.heading, 'A garden')
  assert.equal(note.facts.expect, '6')
  assert.deepEqual(note.sections, [
    { title: 'The scene now', text: 'A garden by the river. It follows [[A2]].' },
    { title: 'What still differs', text: '• The hedge is low. [[A2]] shows it high.\n• The path.' },
  ])
  assert.deepEqual(note.history, [
    { release: '8', text: 'Bare ground.' },
    { release: '26.1', text: 'Planted.' },
  ])
})

test('The other photograph gets the sentences that name it', () => {
  assert.deepEqual([...mentions(note)], [['A2', ['It follows [[A2]].', '[[A2]] shows it high.']]])
})

test('Scores come from the judges, without the mild first look', () => {
  const view = {
    verdicts: [
      { release: 'release-8', by: 'first look', off: 1 },
      { release: 'release-11', by: 'round 1', off: 2 },
      { release: 'release-14', by: 'round 1', off: 3 },
    ],
  }
  const { rows, byRelease } = scored('A1', view)
  assert.deepEqual(rows, [{ name: 'Match', now: 2.5, best: 5 }])
  assert.deepEqual([...byRelease.keys()], ['11', '14'])
})

test('A changed picture asks for a note that nobody read since the release before', () => {
  const releases = { 'release-8': '2026-12-22T03:00Z', 'release-9': '2026-12-22T05:00Z' }
  const pictures = [{ release: 'release-9' }]
  assert.equal(due('2026-12-22T02:00Z', pictures, releases), true)
  assert.equal(due('2026-12-22T04:00Z', pictures, releases), false)
  assert.equal(due('2026-12-22T02:00Z', [], releases), false)
})
