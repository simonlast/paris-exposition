import * as T from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { maitrise } from '../src/maitrise.ts'
import { maitriseHeight, maitriseHit, sideCentre, glassX } from '../src/maitriseSites.ts'
import { flush } from '../src/kit.ts'
import { seedlings } from '../src/bedding.ts'

const scene = new T.Scene()
maitrise()
const plants = seedlings().flatMap(({ plants }) => plants)
flush(scene, new T.MeshBasicMaterial())
scene.updateMatrixWorld()
const ray = new T.Raycaster()
function hit(x, y, z, dx, dy, dz) {
  ray.ray.origin.set(x, y, z)
  ray.ray.direction.set(dx, dy, dz).normalize()
  return ray.intersectObjects(scene.children, false)[0]?.point
}
const near = (v, t, tol = 0.003) => assert.ok(Math.abs(v - t) < tol, `${v} vs ${t}`)

test('Free headroom and measured rises on the three Galeries Lafayette approaches', () => {
  function step(x, z) {
    const h = maitriseHeight(x, z)
    assert.ok(!maitriseHit(x, z, 0.45))
    const floor = hit(x, h + 1.62, z, 0, -1, 0)?.y ?? 0
    near(h, floor, 0.099)
    const roof = hit(x, h + 0.18, z, 0, 1, 0)
    assert.ok(!roof || roof.y > h + 2.16)
  }
  for (let i = 0; i < 54; i++) {
    const x = -11.13 + i * 0.1
    for (const z of [-1.359, 0, 1.359]) step(x, z)
  }
  // The physical treads extend beyond the collision limit to the portal.
  for (const [x, h] of [
    [-10.166, 1.49 / 9],
    [-7.752, 1.49],
    [-7.266, 1.49 + 1.33 / 8],
    [-5.306, 2.82],
  ])
    near(hit(x, 3.53, 0, 0, -1, 0).y, h)
  assert.ok(maitriseHit(glassX - 0.11, 0, 0.45))
  for (const s of [-1, 1]) {
    for (let i = 0; i < 24; i++) {
      const u = sideCentre + (1.37 - i * 0.094) / Math.SQRT2
      for (const a of [-0.672, 0.02, 0.672]) step(-u + a, (u + a) * s)
    }
    for (const [d, h] of [
      [0.8395, 0.166],
      [-0.4445, 0.83],
      [-0.919, 0.83],
      [-1.866, 0.995],
      [-2.068, 1.16],
    ]) {
      const u = sideCentre + d / Math.SQRT2
      near(hit(-u, 3.34, u * s, 0, -1, 0).y, h)
    }
  }
})
test('Angled lintels stop short of the west light and the display shelves sit above the steps', () => {
  for (let i = -9; i <= 9; i++)
    for (const y of [4.215, 4.813, 5.509]) {
      const x = hit(-12, y, i * 0.177, 1, 0, 0).x
      assert.ok(x > glassX - 0.22 && x < glassX, `Portal blocked at ${x}`)
    }
  near(hit(-10, 8.55, 0, 1, 0, 0).x, glassX - 0.256)
  for (const s of [-1, 1]) {
    for (const x of [-8.454, -7.798, -7.01]) {
      const nose = hit(x, 2.132, 0, 0, 0, s)
      assert.ok(nose && Math.abs(nose.z) > 2.682 && Math.abs(nose.z) < 2.766)
      const below = hit(x, 2.102, nose.z, 0, -1, 0)
      assert.ok(below && below.y < 1.995)
    }
  }
})
test('June triptych and inset planter stay distinct from the single south light', () => {
  const face = (x, z, y) => Math.abs(hit(x, y, z, 0, 0, -Math.sign(z)).z)
  for (const x of [-1.28, 0, 1.28, 3]) assert.ok(face(x, -11, 2.443) > 10.03)
  for (const x of [-1.28, 1.62, 3]) near(face(x, 11, 2.443), 10)
  assert.ok(face(0.272, 11, 2.443) > 10.03)
  for (const z of [-11, 11]) {
    near(face(3.145, z, 5.461), 10)
    // Soil in the trough, below its lip.
    assert.ok(face(0.071, z, 4.97) > 9.931)
    // A full trough stands in the recess and trails over its lip.
    const trough = plants.filter(
      (p) => Math.abs(p.x) < 2.4 && p.y > 4.7 && p.y < 5.2 && p.z * Math.sign(z) > 9.4,
    )
    assert.ok(trough.length > 30)
    assert.ok(trough.every((p) => p.z * Math.sign(z) < 10.2))
  }
})
