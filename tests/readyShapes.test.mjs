import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fitting } from '../tools/shapes.mjs'

const known = [
  { from: { 'src/plants/bed.ts': 'b2', 'src/marquetry/store.ts': 's2' } },
  { from: { 'src/plants/bed.ts': 'b1', 'src/marquetry/store.ts': 's1' } },
]
const as = (bed, store) => (file) => (file.includes('bed') ? bed : store)

test('ready-made shapes are taken again only from the very same files', () => {
  assert.equal(fitting(known, as('b1', 's1')), known[1])
  assert.equal(fitting(known, as('b2', 's3')), undefined)
})

test('a build for a trial takes them also after a change in what only draws', () => {
  assert.equal(fitting(known, as('b2', 's3'), true), known[0])
  assert.equal(fitting(known, as('b1', 's1'), true), known[1], 'the same files go first')
  assert.equal(fitting(known, as('b3', 's2'), true), undefined, 'a changed shape is made anew')
})
