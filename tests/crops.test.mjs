import test from 'node:test'
import assert from 'node:assert/strict'
import { matches } from '../src/matches.ts'
import { crops, cropName } from '../tools/crops.mjs'

test('Every graded photograph has a bounded detail view and a distinct comparison file', () => {
  const files = new Set()
  const plates = new Set()
  for (const [id, label, width, height, x, y, w, h] of crops) {
    const path = cropName(id, label)
    assert.ok(!files.has(path), path)
    files.add(path)
    const plate = matches.find((m) => m.id === id)
    assert.ok(plate, id)
    plates.add(id)
    assert.ok(Math.abs(plate.aspect - width / height) < 0.004, path)
    assert.ok([x, y, w, h, width, height].every(Number.isSafeInteger))
    assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= width && y + h <= height, path)
    assert.ok(Math.round((900 * h) / w) + 62 <= 2240, path)
  }
  assert.deepEqual(plates, new Set(matches.map(({ id }) => id)))
})
