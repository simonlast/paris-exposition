import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { keyCasting } from '../src/places/bridge/keyCasting.ts'

test('The pendant has six distinct curled lips around a recessed domed boss', () => {
  const m = new T.Mesh(keyCasting())
  function relief(r, a) {
    const origin = new T.Vector3(-24, 0.043 + r * Math.sin(a), 2.18 + r * Math.cos(a))
    const ray = new T.Raycaster(origin, new T.Vector3(1, 0, 0))
    const hit = ray.intersectObject(m)[0]
    assert.ok(hit, 'missing pendant surface')
    return -hit.point.x - 20
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    // C10 and b2 show six bracts above the darker seat, between the
    // longer points. These are relief bounds, not survey precision.
    const lip = relief(0.21, a)
    assert.ok(lip > 0.58 && lip < 0.64)
    assert.ok(lip - relief(0.21, a + Math.PI / 6) > 0.035)
    assert.ok(lip - relief(0.17, a) > 0.035)
    assert.ok(relief(0.1, a) - relief(0.17, a) > 0.04)
    assert.ok(relief(0, a) - relief(0.05, a) > 0.018)
  }
})
