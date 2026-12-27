import assert from 'node:assert/strict'
import test from 'node:test'
import { shelfOfTexts } from '../../src/marquetry/texts.ts'

test('a text reads the same once it is put away', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { now } = performance
  let clock = 0
  performance.now = () => clock
  try {
    const shelf = shelfOfTexts()
    const all = ['a\nb\nc', 'b\n\nµ ½\nc\n', '', 'a\r\nb'].map((text) => [text, shelf.keep(text)])
    for (const [text, kept] of all) assert.equal(kept.read(), text)
    clock = 9000
    t.mock.timers.tick(9000)
    assert.equal(shelf.waits(), 0)
    for (const [text, kept] of all) assert.equal(kept.read(), text)
    const late = shelf.keep('later\nb')
    clock = 20000
    t.mock.timers.tick(9000)
    assert.equal(shelf.waits(), 0)
    assert.equal(late.read(), 'later\nb')
  } finally {
    performance.now = now
  }
})
