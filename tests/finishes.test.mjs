import assert from 'node:assert/strict'
import { test } from 'node:test'
import { classify, finishes, readTag, tag } from '../src/kit/finishes.ts'

test('A finish survives in 32-bit red without a visible change of colour', () => {
  for (const [name, id] of Object.entries(finishes))
    for (const box of [false, true])
      for (let i = 0; i <= 255; i++) {
        const red = i / 255
        const stored = Math.fround(tag(red, name, box))
        assert.deepEqual(readTag(stored), { finish: id, box })
        assert.ok(Math.abs(stored - red) <= 1 / 4096)
      }
})

test('Named and typical paints read as the material a visitor expects', () => {
  const expected = {
    0x385259: 'window',
    0x4e5048: 'shopfront',
    0xd69938: 'gilt',
    0xf3e6cd: 'plaster',
    0xe3cba8: 'stone',
    0x665446: 'timber',
    0x526570: 'zinc',
    0x505865: 'slate',
    0x263e40: 'paint',
    0x52662d: 'plain',
  }
  for (const [color, finish] of Object.entries(expected)) assert.equal(classify(+color), finish)
})
