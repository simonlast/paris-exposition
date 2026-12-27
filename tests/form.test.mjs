import test from 'node:test'
import assert from 'node:assert/strict'

const { Form } = await import('../src/places/cours/form.ts')
const { valleyForm } = await import('../src/places/outer/valley.ts')

// One such corner gives the whole mesh a boundary that is no number, and the page never draws it.
test('a face with a corner that is no number is left out', () => {
  const f = new Form(1)
  f.use('stone', 0xffffff)
  f.tri([0, 0, 0], [1, 0, 0], [NaN, 1, 0])
  f.tri([0, 0, 0], [1, 0, 0], [0, 1, 0])
  assert.equal(f.parts.get('stone').count, 3)
})
test('every stone of the sunken garden has its place', () => {
  for (const [name, part] of valleyForm().parts)
    assert.ok(part.p.slice(0, 3 * part.count).every(Number.isFinite), name)
})
