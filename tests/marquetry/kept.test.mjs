import assert from 'node:assert/strict'
import test from 'node:test'
import { keep, nameOf, reader } from '../../src/marquetry/kept.ts'

test('Shaders come out of the file as they went in, and what they share is there once', () => {
  const a = 'fn a() {\n  return;\n}\n\n@vertex',
    b = 'fn b() {\n  return;\n}\n\n\nfn a() {\n  return;\n}'
  const kept = JSON.parse(
    JSON.stringify(
      keep([
        ['one', a],
        ['two', b],
      ]),
    ),
  )
  const read = reader(kept)
  assert.equal(read('one'), a)
  assert.equal(read('two'), b)
  assert.equal(read('toString'), undefined)
  assert.equal(kept.lines.length, new Set((a + '\n' + b).split('\n')).size)
  assert.equal(kept.parts.length, 4)
})

test('Names differ by text and by stage, and stay the same', () => {
  const names = new Set()
  for (let i = 0; i < 20000; i++) names.add(nameOf('float x=' + i, i % 2 ? 'vertex' : 'fragment'))
  assert.equal(names.size, 20000)
  assert.notEqual(nameOf('a', 'vertex'), nameOf('a', 'fragment'))
  assert.equal(nameOf('a', 'vertex'), nameOf('a', 'vertex'))
})
