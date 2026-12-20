import { test } from 'node:test'
import assert from 'node:assert/strict'
import { walkable } from '../src/model.ts'

test('The parapet stops walkers even where it crosses onto dry land', () => {
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      for (let z = 0; z <= 70; z += 0.25) {
        assert.ok(!walkable(side * 19.78, end * z))
        assert.ok(walkable(side * 18, end * z))
        // Both western openings replace the old flat bank. The upper
        // walk resumes past the north opening before the end of the rail.
        if (z > 60) assert.equal(walkable(side * 20.65, end * z), side > 0 || (end < 0 && z >= 68))
      }
      // A full sprint frame (12 m/s for 70 ms) cannot skip the rail.
      for (const x of [19.36, 20.2]) assert.ok(!walkable(side * x, end * 63))
      for (let x = 18; x <= (side < 0 && end > 0 ? 19.8 : 20.65); x += 0.1)
        assert.ok(walkable(side * x, end * 70.6))
    }
  }
})

test('A continuous path passes the lamps and bends around the wide plinths', () => {
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      for (const z of [6, 17, 28, 39, 50]) {
        assert.ok(!walkable(side * 19.4, end * z))
        assert.ok(walkable(side * 19.11, end * z))
      }
      for (const x of [18.5, 19, 19.25]) assert.ok(!walkable(side * x, end * 55.9))
      assert.ok(walkable(side * 18.25, end * 55.9))
    }
  }
})

test('Legacy river cameras and both abutment shadow probes remain reachable', () => {
  // Bookmarks shared before the pylon survey. Current positions are checked in matches.test.mjs.
  assert.ok(walkable(-50.5382, 85.5521))
  assert.ok(walkable(-225.0006, 13.1769))
  for (const x of [20.9997, 21.0003]) {
    assert.ok(walkable(x, 62))
    assert.ok(walkable(x, 75))
  }
})
