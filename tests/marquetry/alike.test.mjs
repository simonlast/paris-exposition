import assert from 'node:assert/strict'
import test from 'node:test'
import { alike } from '../../tools/alike.mjs'

test('A list knows a shape again when another copy of it stands first', () => {
  const named = [
    [{ name: 'rose', numbers: [1.2, 0.25, 0.01, -0.03, 0.6, -7] }, [1]],
    [{ name: 'rose', numbers: [0.8, 0.25, 0.01, -0.03, 0.6, -7] }, [2]],
    [{ name: 'rose', numbers: [1.2, 0.31, 0.01, -0.03, 0.6, -7] }, [3]],
    [{ name: 'lamp', numbers: [1] }, [4]],
  ]
  const library = {
    named: () => named,
    where: (mark) => named.find(([one]) => String(one.numbers) === String(mark.numbers))?.[1],
  }
  const where = alike(library)
  const rose = (...numbers) => where({ name: 'rose', numbers })
  assert.deepEqual(rose(0.8, 0.25, 0.01, -0.03, 0.6, -7), [2], 'the very same')
  assert.deepEqual(rose(0.7, 0.25, 0.01, -0.03, 0.6, -7), [2], 'the nearest in size')
  assert.deepEqual(rose(1.9, 0.31, 0.01, -0.03, 0.6, -8, 5), [3], 'told by the numbers both have')
  assert.equal(rose(0.8, 0.26, 0.01, -0.03, 0.6, -7), undefined, 'another shape')
  assert.equal(where({ name: 'tree', numbers: [0.8, 0.25, 0.01, -0.03] }), undefined)
  assert.equal(where({ name: 'lamp', numbers: [2] }), undefined, 'one number is not enough')
})
