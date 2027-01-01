import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { bridgeLights } from '../src/places/bridge/bridgeLights.ts'
import { closeCity, reflectedCity } from '../src/kit/kit.ts'
import { whyApart } from '../src/marquetry/joined.ts'

test('Lamps of the bridge: one metal and one glass at 28 places, for every eye, the sun and the river', () => {
  const scene = new T.Scene()
  bridgeLights(scene)
  const lamps = scene.children.filter((m) => m.isInstancedMesh && m.count === 28)
  assert.equal(lamps.length, 2)
  assert.equal(lamps[0].instanceMatrix, lamps[1].instanceMatrix)
  const { array } = lamps[0].instanceMatrix
  assert.equal(new Set(Array.from({ length: 28 }, (_, i) => array.slice(16 * i + 12).join())).size, 28)
  for (const mesh of lamps) {
    assert.ok(mesh.layers.isEnabled(closeCity) && mesh.layers.isEnabled(reflectedCity))
    assert.ok(mesh.castShadow && mesh.receiveShadow)
    // Drawn in pieces, which bring their own levels.
    assert.equal(whyApart(mesh), undefined)
  }
})
