import { test } from 'node:test'
import assert from 'node:assert/strict'
import { walkStep, walkable } from '../src/world/model.ts'

import { bridgePoint, railOffset, surveyPitch } from '../src/archive/surveys/bridgeSurvey.ts'
import { candelabraSeats } from '../src/places/bridge/bridgeCandelabrum.ts'

const clear = (u, b) => {
  const { x, z } = bridgePoint(u, b)
  return walkable(x, z)
}
test('The parapet stops walkers even where it crosses onto dry land', () => {
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      for (let b = 0; b <= 70; b += 0.25) {
        // A full sprint frame (12 m/s for 70 ms) cannot skip the rail.
        for (const x of side > 0 && b > 59
          ? [21.84, 22.31, 22.78]
          : [railOffset - 0.47, railOffset, railOffset + 0.47])
          assert.ok(!clear(side * x, end * b), [side, x, end, b].join(','))
        assert.ok(clear(side * 18, end * b), [side, end, b].join(','))
      }
      for (let x = 18; x <= 20.65; x += 0.1) assert.ok(clear(side * x, end * 79))
    }
})
test('A continuous path passes the lamps and bends around the wide plinths', () => {
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      for (let i = 1.5; i <= 13.5; i += 2) {
        const b = end * i * surveyPitch
        assert.ok(!clear(side * 19.6, b))
        assert.ok(clear(side * 19.45, b))
      }
      for (const x of [18.25, 18.5, 19, 19.25]) assert.ok(clear(side * x, end * 55.9))
    }
  for (const { x, z } of candelabraSeats)
    for (const dx of [-0.8, 0, 0.8])
      for (const dz of [-0.8, 0, 0.8]) assert.ok(!walkable(x + dx, z + dz))
})

test('Legacy river cameras and both abutment shadow probes remain reachable', () => {
  // Bookmarks shared before the pylon survey. Current positions are checked in matches.test.mjs.
  assert.ok(walkable(-50.5382, 85.5521))
  for (const x of [20.9997, 21.0003]) {
    assert.ok(walkable(x, 62))
    assert.ok(walkable(x, 75))
  }
})

test('The Pont des Invalides is open from balustrade to balustrade, and leads onto the quay', () => {
  // Its axis in `westBridges`, 17.2 m wide (D-117_0024).
  const axis = (z) => -228.1 + 0.1074 * (z - 27.4)
  for (let z = -24; z < 64; z += 4)
    for (const s of [-1, 1]) {
      assert.ok(walkable(axis(z) + s * 7.7, z), 'footway at ' + z)
      assert.ok(!walkable(axis(z) + s * 8.7, z), 'over the water at ' + z)
    }
  for (const s of [-5.8, 0, 5.8, 7.2]) {
    const v = { x: axis(66) + s, z: 66 }
    for (let i = 0; i < 220; i++) walkStep(v, 0, 0.06)
    assert.ok(v.z > 79, 'stopped at ' + v.z)
  }
})

test('Diagonal walks slide along both measured rails at variable refresh rates', () => {
  for (const side of [-1, 1])
    for (const end of [-1, 1])
      for (const fps of [15, 30, 60, 120]) {
        const v = { x: side * 18.148, z: end * 6.642 }
        for (let i = 0; i < 4 * fps; i++) {
          walkStep(v, (side * 1.54) / fps, (end * 3.69) / fps)
          assert.ok(walkable(v.x, v.z))
        }
        assert.ok(Math.abs(v.z) > 21 && Math.abs(v.x) > 19)
      }
})
