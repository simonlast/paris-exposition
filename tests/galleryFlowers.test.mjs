import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { pomoneGarden } from '../src/pomoneGarden.ts'
import { flush } from '../src/kit.ts'

test('Gallery · tapered chest, offset spray and curled wreath across the seven piers', () => {
  const scene = new T.Scene()
  pomoneGarden(scene, new T.Texture(), new T.MeshStandardMaterial(), new T.Texture())
  flush(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const cap = scene.getObjectByName('Gallery').children[2]
  assert.equal(cap.count, 7)
  const model = new T.Matrix4()
  const inverse = new T.Matrix4()
  const ray = new T.Raycaster()
  ray.far = 1
  function hit(u, y, d, up = false) {
    ray.ray.origin.set(u, y, d).applyMatrix4(model)
    ray.ray.direction.set(0, up ? 1 : 0, up ? 0 : -1).transformDirection(model)
    const h = ray.intersectObject(scene, true)[0]
    assert.ok(h, 'unbacked gallery relief')
    return h.point.applyMatrix4(inverse)
  }
  const depth = (u, y) => hit(u, y, 0.9).z
  for (let i = 0; i < cap.count; i++) {
    cap.getMatrixAt(i, model)
    inverse.copy(model.premultiply(cap.matrixWorld)).invert()
    // Cadé, La Construction Moderne, 6 Sept 1925 p.577 and A47099.
    // A shorter hanging cluster over a dark apron with two clipped corners.
    assert.ok(depth(0.041, 3.145) > depth(-0.041, 3.145) + 0.07)
    for (const s of [-1, 1]) {
      const cheek = depth(s * 0.186, 3.09)
      assert.ok(cheek > 0.5 && cheek < depth(s * 0.156, 3.09) - 0.02)
      assert.ok(depth(s * 0.186, 3.17) > cheek + 0.008)
      const underside = hit(s * 0.17, 2.84, 0.51, true)
      assert.ok(Math.abs(underside.y - 3.015) < 0.004, 'open underside')
      // The two dark eyes are staggered, surrounded by a raised rim,
      // a fold across the centre and curled ends above the top rail.
      const y = 2.869 - 0.015 * s
      const eye = depth(s * 0.108, y)
      assert.ok(eye > 0.355 && eye < 0.38)
      assert.ok(depth(s * 0.108, y + 0.07) > eye + 0.04)
      assert.ok(depth(s * 0.186, 2.78) > eye + 0.05)
    }
    assert.ok(depth(0, 2.912) > 0.43)
  }
})
