import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { matches, comparisonViews, findMatch } from '../src/matches.ts'
import { survey } from '../src/survey.ts'
import { flightFloor, walkable, places, stops } from '../src/model.ts'
import images from '../public/data/images.json' with { type: 'json' }

test('Each camera study opens a credited original, separate from the fixed benchmark', () => {
  assert.equal(new Set(comparisonViews.map((m) => m.id)).size, matches.length + survey.length)
  for (const m of survey) {
    assert.equal(findMatch(m.id), m)
    assert.ok(m.scope && !matches.includes(m))
    const source = images.find((p) => p.id === m.id)
    assert.ok(source?.url && source.license && source.date && source.author, m.id)
    const [w, h] = source.scan
    assert.equal(m.aspect, w / h, m.id)
    for (const prefix of ['', 'full/'])
      assert.ok(existsSync('public/photos/' + prefix + m.id + '.jpg'), m.id)
  }
})
test('Each study can be left at the camera station, including over water', () => {
  for (const m of survey) {
    for (const k of ['x', 'z', 'y', 'eye', 'fov', 'shift', 'pitch', 'yaw'])
      assert.ok(Number.isFinite(m[k]), m.id + ' ' + k)
    assert.ok(stops[m.stop] && (!m.ref || places.some((p) => p.ref === m.ref)), m.id)
    assert.ok(m.flight ? m.y >= flightFloor(m.x, m.z) : walkable(m.x, m.z), m.id)
  }
})
