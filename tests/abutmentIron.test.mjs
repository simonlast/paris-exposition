import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { bridgeIron, ironDatum, railLimit, underBridge } from '../src/bridgeIron.ts'
import { bridgePoint, station, transverse } from '../src/bridgeSurvey.ts'
import { bed } from '../src/ground.ts'
import { closeCity, reflectedCity } from '../src/kit.ts'
import { deck, groundHeight, rad } from '../src/model.ts'
import { quay } from '../src/quay.ts'
import { lens } from './galleryRoof.mjs'

const scene = new T.Scene()
bridgeIron(scene)
quay(scene, new T.MeshStandardMaterial())
scene.updateMatrixWorld()

test('Rol 751 and A73764X · a separate lower elbow behind the thin post', () => {
  const ray = new T.Raycaster()
  ray.layers.enable(underBridge)
  ray.layers.enable(closeCity)
  const pipe = scene.getObjectByName('Southwest upright')
  const rol = lens('751'),
    leon = lens('A73764X')
  function hit(camera, x, y) {
    const [w, h] = camera === rol ? [8470, 6167] : [2560, 1899]
    ray.setFromCamera(new T.Vector2((2 * x) / w - 1, 1 - (2 * y) / h), camera)
    return ray.intersectObjects(scene.children)[0]
  }
  // Both sides of the bend are visible in Rol. Check the penultimate
  // bay in Léon, where the bright edge is a weak secondary control.
  for (const [x, y] of [
    [6415, 4000],
    [6490, 4056],
    [6535, 4030],
    [6585, 3988],
  ]) {
    const h = hit(rol, x, y)
    assert.ok(h?.object === pipe, 'Rol elbow at ' + [x, y])
    assert.ok(h.point.y < -3.9 && h.point.x > -21)
  }
  for (const [x, y] of [
    [1577, 1080],
    [1585, 1076],
    [1597, 1071],
  ]) {
    assert.ok(hit(leon, x, y)?.object === pipe, 'Léon elbow at ' + [x, y])
  }
  const web = hit(leon, 1606, 1066)
  assert.ok(web?.object.layers.isEnabled(underBridge), 'Léon foreground web at 1606,1066')
  assert.ok(Math.abs(transverse(web.point.x, web.point.z) + 19.91) < 0.12)
  assert.ok(Math.abs(station(web.point.x, web.point.z) - 51.23) < 0.12)
  assert.ok(ray.intersectObject(pipe)[0].distance > web.distance)
})

test('The stepped fascia reaches the rail return in eye and reflected views', () => {
  const ray = new T.Raycaster()
  const dir = bridgePoint(1, 0)
  for (const layer of [closeCity, reflectedCity]) {
    ray.layers.set(layer)
    for (const b of [54.04, 54.65, railLimit - 0.02]) {
      const p = bridgePoint(-22, b)
      ray.set(new T.Vector3(p.x, ironDatum(b) - 0.52, p.z), new T.Vector3(dir.x, 0, dir.z).normalize())
      const [h] = ray.intersectObjects(scene.children)
      assert.ok(h && transverse(h.point.x, h.point.z) < -20.42)
    }
  }
})

test('The skew return meets the pedestal without breaking through the footway', () => {
  const walk = new T.Mesh(bed(-13.13, 13.48, deck))
  const stone = scene.getObjectByName('Bridge bearings')
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(-17.4, 1.72 + groundHeight(-17.4, 60), 60)
  eye.rotation.set(0, 65 * rad, 0, 'YXZ')
  eye.updateMatrixWorld()
  const ray = new T.Raycaster()
  for (const [x, y] of [
    [540, 804],
    [580, 816],
    [623, 833],
    [641, 832],
    [686, 855],
  ]) {
    ray.setFromCamera(new T.Vector2(x / 720 - 1, 1 - y / 450), eye)
    const [p] = ray.intersectObject(walk)
    const [s] = ray.intersectObject(stone)
    assert.ok(p && s && s.distance > p.distance + 0.02)
  }
  const end = bridgePoint(-20.14, railLimit)
  // Aim along the true horizontal normal to the diagonal panel.
  const outward = new T.Vector3(59.22 - end.z, 0, 22.82 + end.x).normalize()
  for (let i = 0; i <= 16; i++) {
    const x = T.MathUtils.lerp(end.x, -22.82, i / 16)
    const z = T.MathUtils.lerp(end.z, 59.22, i / 16)
    for (const y of [0.145, 0.162, 0.22, 0.72, 1.16]) {
      ray.set(new T.Vector3(x, y, z).addScaledVector(outward, 1), outward.clone().negate())
      const [hit] = ray.intersectObject(stone)
      assert.ok(hit && hit.distance < 0.75)
    }
  }
})

test('The short end swags preserve both 1925 profiles in the eye and reflection meshes', () => {
  const ray = new T.Raycaster()
  for (const layer of [closeCity, reflectedCity]) {
    ray.layers.set(layer)
    ray.layers.enable(0)
    if (layer === closeCity) ray.layers.enable(underBridge)
    // In Rol the opposite end is almost head on. Léon sees the nearer
    // end along the river. Both show daylight between head and leaves.
    for (const [id, w, h, x, hole, upper, lower, below] of [
      ['751', 8470, 6167, 2020, 3080, 3096, 3115, 3134],
      ['A73764X', 2560, 1899, 1665, 998, 1007, 1013, 1021],
    ]) {
      const camera = lens(id)
      for (const y of [hole, upper, lower, below]) {
        ray.setFromCamera(new T.Vector2((2 * x) / w - 1, 1 - (2 * y) / h), camera)
        const hit = ray.intersectObjects(scene.children)[0]
        const swag = hit?.object.layers.isEnabled(layer) && transverse(hit.point.x, hit.point.z) < -21
        assert.equal(Boolean(swag), y === upper || y === lower, [layer, id, x, y].join(' '))
      }
    }
  }
})

test('All four iron returns enter the stone behind the last gathered leaves', () => {
  const ray = new T.Raycaster()
  for (const side of [-1, 1])
    for (const bank of [-1, 1]) {
      for (const u of [21.91, 22.04, 22.11])
        for (const y of [-0.5, -0.72, -0.84]) {
          const at = (b) => {
            const p = bridgePoint(side * u, bank * b)
            return new T.Vector3(p.x, y, p.z)
          }
          // Probe the abutment from the river and the end cap from the
          // masonry. A gap would put the cap closer to the midspan.
          const dir = at(56).sub(at(53)).normalize()
          ray.layers.set(0)
          ray.set(at(53), dir)
          const face = ray.intersectObjects(scene.children)[0].point
          ray.set(at(56), dir.clone().negate())
          for (const layer of [closeCity, reflectedCity]) {
            ray.layers.set(layer)
            const cap = ray.intersectObjects(scene.children)[0].point
            const overlap = bank * (station(cap.x, cap.z) - station(face.x, face.z))
            assert.ok(overlap > 0.04 && overlap < 0.5, [side, bank, u, y, layer, overlap].join(' '))
          }
        }
    }
})
