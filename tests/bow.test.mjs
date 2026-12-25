import * as T from 'three'
import { berth, places } from '../src/world/model.ts'
import { quayBoat } from '../src/places/quays/quayBoat.ts'
import { group } from '../src/kit/kit.ts'
import { flush } from './boatFlush.mjs'
import { visibility } from './sampleSky.mjs'
import { lens } from './galleryRoof.mjs'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
test('Rol 751 · eight upholstered chair feet contact the deck around an open oval', () => {
  const p = places.find((p) => p.kind === 'boat' && berth(p).blue)
  const scene = new T.Scene()
  group(p.x, 0, p.z, p.rot, () => quayBoat(p))
  flush(scene, new T.MeshBasicMaterial())
  scene.updateMatrixWorld()
  const sample = visibility(readFileSync(new URL('../src/baked/deck-sky.png', import.meta.url)))
  const deck = scene.children.find((o) => o.geometry.name === 'Poiret bow')
  const seats = scene.children.find((o) => o.geometry.name === 'Poiret upholstered seat')
  assert.equal(seats.count, 2)
  const feet = []
  const pos = seats.geometry.attributes.position,
    rol = lens('751'),
    ray = new T.Raycaster(),
    m = new T.Matrix4()
  const toPlate = (v) => {
    const q = v.clone().project(rol)
    return new T.Vector2(4235 * (1 + q.x), 3083.5 * (1 - q.y))
  }
  function hit(v) {
    ray.set(v.clone().add(new T.Vector3(0, 0.5, 0)), new T.Vector3(0, -1, 0))
    const h = ray.intersectObject(deck)[0]
    assert.ok(h && Math.abs(h.point.y - v.y) < 0.001)
    return sample(h.uv)
  }
  for (let i = 0; i < seats.count; i++) {
    seats.getMatrixAt(i, m)
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const v = new T.Vector3()
        let n = 0
        for (let j = 0; j < pos.count; j++)
          if (pos.getY(j) < 0.001 && pos.getX(j) * sx > 0 && pos.getZ(j) * sz > 0) {
            const c = new T.Vector3().fromBufferAttribute(pos, j)
            hit(c.clone().applyMatrix4(m))
            v.add(c)
            n++
          }
        assert.equal(n, 4)
        v.multiplyScalar(0.25).applyMatrix4(m)
        let ring = 0
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4
          ring += hit(v.clone().add(new T.Vector3(0.07 * Math.cos(a), 0, 0.07 * Math.sin(a)))) / 8
        }
        const centre = hit(v)
        feet.push(toPlate(v))
        assert.ok(
          centre < 0.8 && ring - centre > 0.07 && ring > 0.5,
          'Missing foot contact at ' + v.toArray(),
        )
      }
  }
  // Five foot tips visible on the full Rol plate. The near standard
  // covers the near-right foot and fabric overlaps the remaining two.
  for (const [x, y] of [
    [2691, 5303],
    [2746, 5341],
    [2791, 5347],
    [2861, 5391],
    [2961, 5327],
  ]) {
    assert.ok(
      feet.some((q) => q.distanceTo(new T.Vector2(x, y)) < 12),
      'Missing projected foot ' + [x, y],
    )
  }
  // The two arm faces must sample the correct halves of the shared atlas.
  for (const [x, y, instance] of [
    [2938, 5233, 0],
    [2718, 5160, 1],
  ]) {
    ray.setFromCamera(new T.Vector2(x / 4235 - 1, 1 - y / 3083.5), rol)
    const h = ray.intersectObject(seats)[0]
    assert.equal(h.instanceId, instance)
    assert.ok(h.uv.x > 0)
  }
  // Native widths 16, 34 and 51 px above the four clear feet on 751.
  // Test the projected shaft at each model foot, independently of lateral error.
  let error = 0
  for (const [x, y, ...target] of [
    [2691, 5303, 7, 9, 10],
    [2746, 5341, 8, 9, 10],
    [2791, 5347, 8, 10, 9],
    [2861, 5391, 9, 11, 12],
  ]) {
    const q = feet.find((v) => v.distanceTo(new T.Vector2(x, y)) < 12)
    for (const [k, rise] of [16, 34, 51].entries()) {
      let width = 0
      for (let dx = -12; dx < 12; dx += 0.5) {
        ray.setFromCamera(new T.Vector2((q.x + dx) / 4235 - 1, 1 - (q.y - rise) / 3083.5), rol)
        if (ray.intersectObject(seats)[0]?.uv.x === 0) width += 0.5
      }
      error += Math.abs(width - target[k])
    }
  }
  assert.ok(error / 12 <= 1.2, 'Mean leg width error ' + error / 12)
  deck.getMatrixAt(0, m)
  // Bracket the dark oval at five native columns on 751. Allow 6 px
  // for the defocused boundary, inner shadow and lighting ambiguity.
  const top = new T.Vector3(0, 0.86, 0).applyMatrix4(m).y
  for (const [x, a, b] of [
    [3120, 5268, 5289],
    [3160, 5258, 5291],
    [3200, 5253, 5289],
    [3240, 5255, 5285],
    [3280, 5254, 5274],
  ]) {
    for (const [y, open] of [
      [a - 6, false],
      [a + 6, true],
      [b - 6, true],
      [b + 6, false],
    ]) {
      ray.setFromCamera(new T.Vector2(x / 4235 - 1, 1 - y / 3083.5), rol)
      const hit = ray.intersectObject(deck)[0]
      assert.equal(!hit || hit.point.y < top - 0.0001, open, 'Oval at ' + [x, y])
    }
  }
  // The opening should expose the opaque hull beneath the platform.
  for (const [x, z] of [
    [14.9, 0.37],
    [14.75, 0.31],
    [15.07, 0.4],
  ]) {
    const p = new T.Vector3(x, 1, z).applyMatrix4(m)
    ray.set(p, new T.Vector3(0, -1, 0))
    const h = ray.intersectObjects(scene.children, false)[0]
    assert.ok(h && h.distance > 0.385 && h.distance < 0.41)
  }
})
