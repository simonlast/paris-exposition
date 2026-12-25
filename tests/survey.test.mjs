import { test } from 'node:test'
import assert from 'node:assert/strict'
import { edge, inFair } from '../src/world/fair.ts'
import { existsSync } from 'node:fs'
import { matches, comparisonViews, departureHeight, findMatch } from '../src/archive/matches.ts'
import { survey } from '../src/archive/surveys/survey.ts'
import { airspace, extent, flightFloor, places, stops } from '../src/world/model.ts'
import { sizeOf } from './jpeg.mjs'
import { canLeave } from './leave.mjs'
import { future } from '../src/places/bridge/shops/future.ts'
import crops from '../src/archive/surveys/plateCrops.json' with { type: 'json' }
import images from '../public/data/images.json' with { type: 'json' }

test('Each camera study opens a credited original, separate from the fixed benchmark', () => {
  assert.equal(new Set(comparisonViews.map((m) => m.id)).size, matches.length + survey.length)
  for (const m of survey) {
    assert.equal(findMatch(m.id), m)
    assert.ok(m.scope && !matches.includes(m))
    if (m.plate) {
      const t = future.find((v) => v.id === m.id)
      assert.ok(t?.source && t.credit && t.licenseUrl, m.id)
      const [sheet, [left, top, right, bottom]] = crops[m.id]
      assert.equal(t.full, 'photos/' + sheet)
      assert.equal(m.aspect, (right - left) / (bottom - top), m.id)
      assert.ok(existsSync('public/photos/plates/' + m.id + '.jpg'), m.id)
      continue
    }
    const source = images.find((p) => p.id === m.id)
    assert.ok(source?.url && source.license && source.date && source.author, m.id)
    // Previews stand in for the few plates whose scans are still missing.
    assert.equal(!m.preview, !!source.scan, m.id)
    const [w, h] = source.scan ?? sizeOf('public/photos/' + m.id + '.jpg')
    assert.equal(m.aspect, w / h, m.id)
    for (const prefix of m.preview ? [''] : ['', 'full/'])
      assert.ok(existsSync('public/photos/' + prefix + m.id + '.jpg'), m.id)
  }
})
test('Each study can be left at the camera station, including over water', () => {
  for (const m of survey) {
    for (const k of ['x', 'z', 'y', 'eye', 'fov', 'shift', 'pitch', 'yaw'])
      assert.ok(Number.isFinite(m[k]), m.id + ' ' + k)
    assert.ok(stops[m.stop] && (!m.ref || places.some((p) => p.ref === m.ref)), m.id)
    assert.ok(m.flight ? m.y >= flightFloor(m.x, m.z) : canLeave(m), m.id)
    const { west, east } = m.flight ? airspace : extent
    assert.ok(
      m.x > west && m.x < east && m.z < airspace.south && departureHeight(m) < airspace.top,
      m.id + ' can be linked',
    )
  }
})
