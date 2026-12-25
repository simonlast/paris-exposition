import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as T from 'three'
import { places } from '../src/world/model.ts'
import { flush } from './boatFlush.mjs'
import { quayBoat } from '../src/places/quays/quayBoat.ts'

import { visibility } from './sampleSky.mjs'

test('Poiret · the deck bake places a local contact at every chair foot and table base', () => {
  const sample = visibility(readFileSync(new URL('../src/baked/deck-sky.png', import.meta.url)))
  const down = new T.Vector3(0, -1, 0),
    ray = new T.Raycaster(),
    m = new T.Matrix4()
  for (const boat of places.filter((p) => p.kind === 'boat')) {
    const scene = new T.Scene()
    quayBoat(boat)
    flush(scene, null)
    const deck = scene.children.find((o) => o.geometry.name === 'Poiret deck')
    function light(p) {
      ray.set(p.clone().addScaledVector(down, -1), down)
      const [hit] = ray.intersectObject(deck)
      assert.ok(hit, 'Furniture misses deck')
      return sample(hit.uv)
    }
    let chairs = 0,
      tables = 0
    // The new furniture of the blue boat lists its feet. Most of it stands on
    // the raised steps, which the bake does not cover.
    for (const mesh of scene.children)
      for (let i = 0; i < mesh.count && mesh.geometry.userData.feet; i++) {
        mesh.getMatrixAt(i, m)
        for (const f of mesh.geometry.userData.feet) {
          const p = new T.Vector3(...f).applyMatrix4(m)
          ray.set(p.clone().addScaledVector(down, -0.2), down)
          const [hit] = ray.intersectObject(deck)
          if (!hit || Math.abs(hit.distance - 0.2) > 0.01) continue
          assert.ok(light(p) < 0.85, 'No contact under ' + mesh.geometry.name + ' ' + p.toArray())
          if (/table/.test(mesh.geometry.name)) tables++
          else chairs++
        }
      }
    for (const mesh of scene.children) {
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m)
        const s = new T.Vector3().setFromMatrixScale(m)
        const foot =
          mesh.geometry.type === 'BoxGeometry' &&
          Math.abs(s.x - 0.027) < 0.001 &&
          Math.abs(s.z - 0.024) < 0.001 &&
          s.y > 0.4
        const base =
          mesh.geometry.type === 'CylinderGeometry' &&
          Math.abs(s.x - 0.047) < 0.001 &&
          Math.abs(s.y - 0.7) < 0.001
        if (!foot && !base) continue
        const p = new T.Vector3(0, -0.5, 0).applyMatrix4(m)
        let ring = 0
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4
          ring += light(p.clone().add(new T.Vector3(0.07 * Math.cos(a), 0, 0.07 * Math.sin(a)))) / 8
        }
        const centre = light(p)
        const label = (foot ? 'chair' : 'table') + ' at ' + p.toArray()
        assert.ok(centre < 0.8 && ring - centre > 0.07, 'Weak or misplaced contact on ' + label)
        assert.ok(ring > 0.5, 'Over-dark contact on ' + label)
        if (foot) chairs++
        else tables++
      }
    }
    assert.ok(chairs > 0 && tables > 0)
  }
})
