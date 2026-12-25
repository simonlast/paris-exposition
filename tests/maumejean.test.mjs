import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { maumejean } from '../src/places/maumejean/maumejean.ts'
import { flush, group } from '../src/kit/kit.ts'
import { places, rad, walkable } from '../src/world/model.ts'
import { lens } from '../tools/lens.mjs'

test('Plot 54 · one straight head, two curved heads and a bank-aligned wall', () => {
  const scene = new T.Scene()
  const hall = places.find((p) => p.ref === '54')
  const { x, z, w, d, rot } = hall
  assert.ok(Math.abs(Math.tan(-rot * rad) - 0.1) < 0.001)
  group(x, 0, z, rot, () => maumejean(w, d))
  flush(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const frame = new T.Matrix4().makeRotationY(-rot * rad).setPosition(x, 0, z)
  const at = (u, h, v) => new T.Vector3(u, h, v).applyMatrix4(frame)
  const ray = new T.Raycaster()
  const probe = (station, y) => {
    ray.set(at(-w / 2 - 1, y, station - d / 2), new T.Vector3(1, 0, 0).transformDirection(frame))
    return ray.intersectObject(scene, true)[0].distance - 1
  }
  for (const centre of [2.58, 6.36, 10.24]) {
    const round = centre > 4
    // Probe the recessed pane inside its jamb. The narrow square light
    // measures about four fifths of the arched width in the oblique.
    const offset = round ? 0.94 : 0.79
    assert.ok(Math.abs(probe(centre + (round ? 1.21 : 1.01), 2.6)) < 0.001)
    for (const dx of [-offset, 0, offset]) {
      assert.ok(probe(centre + dx, 2.6) > 0.08)
      const depth = probe(centre + dx, 4.37)
      assert.ok(
        round && dx !== 0 ? Math.abs(depth) < 0.001 : depth > 0.08,
        'spandrel at ' + [centre, dx],
      )
      assert.ok(Math.abs(probe(centre + dx, 5.1)) < 0.001)
    }
  }
  // Partial sightlines. The May plate has a dark vertical at
  // x1440–1453. Its right edge is still unresolved in the model.
  const hit = (id, u, v) => {
    ray.setFromCamera(new T.Vector2(u / 1280 - 1, 1 - v / (id === 'A73764X' ? 949.5 : 950)), lens(id))
    return ray.intersectObject(scene, true)[0].point.applyMatrix4(frame.clone().invert())
  }
  assert.ok(hit('A73764X', 1446, 908).x > -w / 2 + 0.085)
  assert.ok(Math.abs(hit('A73764X', 1446, 881).x + w / 2) < 0.001)
  // The June plate also shows a pale wall through Pomone's gallery, at x1806
  // to x1858. It was read as this one until the aerial plan moved Pomone.
  for (const dx of [-2, 0, 3]) {
    const inside = at(dx, 0, d / 2 - 0.1)
    const outside = at(dx, 0, d / 2 + 2)
    assert.ok(!walkable(inside.x, inside.z) && walkable(outside.x, outside.z))
  }
})
