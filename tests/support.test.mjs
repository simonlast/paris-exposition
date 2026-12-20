import * as T from 'three'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Masonry } from '../src/quayStone.ts'
import { support } from '../src/quayPortal.ts'
import { quay } from '../src/quay.ts'
import { lens } from './galleryRoof.mjs'

test('Inner upright spans the bright gap and seats on the rolled foot and through the paving', () => {
  const body = new Masonry()
  support(body)
  const bounds = body.parts
    .map((g) => {
      g.computeBoundingBox()
      return g.boundingBox
    })
    .sort((a, b) => a.min.y - b.min.y)
  const shaft = bounds.at(-1)
  assert.ok(shaft.min.z < -2.24 && shaft.max.z > -1.77, 'short upright')
  // Stay ~20 mm inside the bevels at the shaft corners. Every box,
  // including the narrowest moulding, must carry this entire rectangle.
  for (const [i, box] of bounds.entries()) {
    assert.ok(box.max.z < -1.61, 'touches the reveal')
    if (i) assert.ok(bounds[i - 1].max.y > box.min.y + 0.0005, 'gap under tier ' + i)
    for (const x of [shaft.min.x + 0.02, shaft.max.x - 0.02])
      for (const z of [shaft.min.z + 0.02, shaft.max.z - 0.02])
        assert.ok(box.containsPoint(new T.Vector3(x, (box.min.y + box.max.y) / 2, z)))
  }

  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const floor = scene.getObjectByName('Western paving')
  const shell = scene.getObjectByName('Western passage')
  const ray = new T.Raycaster()
  const down = (x, z) => ray.set(floor.localToWorld(new T.Vector3(x, -5.82, z)), new T.Vector3(0, -1, 0))
  // Begin within the dark base. A front-sided ray exits the base unseen
  // and hits the paving underneath it. Check exposed corners near the wall.
  for (const x of [-2.84, -2.57])
    for (const z of [bounds[0].min.z + 0.025, bounds[0].max.z - 0.025]) {
      down(x, z)
      const hit = ray.intersectObject(floor, false)[0]
      assert.ok(hit && hit.point.y > bounds[0].min.y && hit.point.y < -5.95)
    }
  // The shaft disappears into the intrados along its whole visible width.
  for (const z of [shaft.min.z + 0.015, -2.0, shaft.max.z - 0.015]) {
    ray.set(floor.localToWorld(new T.Vector3(shaft.max.x, -4.54, z)), new T.Vector3(0, 1, 0))
    const hit = ray.intersectObject(shell, false)[0]
    assert.ok(hit && hit.point.y < shaft.max.y && hit.point.y > shaft.min.y)
  }

  // Rol judge crop, half-size from native origin (6520,2960). The end
  // picks avoid the weak edge transitions in the original.
  const camera = lens('751')
  for (const [u, post] of [
    [568, false],
    [585, true],
    [632, true],
    [653, true],
    [675, false],
  ]) {
    ray.setFromCamera(
      new T.Vector2((2 * (6520 + 2 * u + 1)) / 8470 - 1, 1 - (2 * (2960 + 2 * 662 + 1)) / 6167),
      camera,
    )
    const hit = ray.intersectObjects([floor, shell], false)[0]
    assert.equal(hit.object, post ? floor : shell)
    if (post) assert.ok(shaft.distanceToPoint(floor.worldToLocal(hit.point)) < 1e-6)
  }
})
