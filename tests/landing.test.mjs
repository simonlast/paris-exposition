import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { visibility } from './sampleSky.mjs'
import { landing } from '../src/places/bridge/landing.ts'
import { quay } from '../src/places/quays/quay.ts'

test('Northern landing · the paving receives local shade beneath every fixed foot', () => {
  const sample = visibility(readFileSync(new URL('../src/baked/landing-sky.png', import.meta.url)))
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const floor = scene.getObjectByName('Steps to the north quay')
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0))
  function check(name, count, clearance, drop) {
    const mesh = scene.getObjectByName(name)
    const pos = mesh.geometry.attributes.position
    const roots = []
    for (let i = 0; i < pos.count; i++) {
      const point = mesh.localToWorld(new T.Vector3().fromBufferAttribute(pos, i))
      if (point.y >= landing.y) continue
      roots.push(point)
      ray.ray.origin.copy(point).y += 0.16
      const { face } = ray.intersectObject(floor, false)[0]
      for (const j of [face.a, face.b, face.c]) assert.equal(floor.geometry.attributes.color.getY(j), 2)
    }
    const feet = []
    for (const point of roots.sort((a, b) => a.x - b.x)) {
      if (!feet.length || point.x > feet.at(-1).max.x + 0.8) feet.push(new T.Box3())
      feet.at(-1).expandByPoint(point)
    }
    assert.equal(feet.length, count)
    for (const box of feet) {
      const { x, z } = box.getCenter(new T.Vector3())
      // Compare just outside the measured footprint with exposed paving.
      function ring(radius) {
        let sum = 0
        for (let k = 0; k < 24; k++) {
          const a = (k * Math.PI) / 12
          sum += sample({
            x: (x + radius * Math.cos(a) - landing.x) / landing.width,
            y: (landing.z - z - radius * Math.sin(a)) / landing.height,
          })
        }
        return sum / 24
      }
      const near = ring(clearance),
        far = ring(clearance + 0.42)
      assert.ok(far - near > drop, name + ' at ' + x + ': ' + near + ' to ' + far)
    }
  }
  check('North landing bollard', 1, 0.69, 0.15)
  check('North quay sign', 1, 0.14, 0.1)
  check('North landing rail', 5, 0.055, 0.04)
})
