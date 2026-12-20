import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {
  archSoffit,
  bridgeIron,
  ironPitch,
  lampCentres,
  underBridge,
  visibleIron,
} from '../src/bridgeIron.ts'
import { ribTop } from '../src/bridgeProfile.ts'
import { closeCity, reflectedCity } from '../src/kit.ts'
import { deck, groundHeight } from '../src/model.ts'
import { bridgeLights, lampShadow } from '../src/bridgeLights.ts'

const scene = new T.Scene()
bridgeIron(scene)
scene.updateMatrixWorld()
const on = (layer) => scene.children.filter((m) => m.layers.isEnabled(layer))

// Intersect the generated triangles with a section. Count separated lengths
// of metal without depending on construction order or a particular topology.
function section(meshes, distance, axis, ceiling = Infinity) {
  const cuts = []
  const corners = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  for (const { geometry, matrixWorld } of meshes) {
    const pos = geometry.attributes.position,
      index = geometry.index.array
    for (let i = 0; i < index.length; i += 3) {
      for (let j = 0; j < 3; j++)
        corners[j].fromBufferAttribute(pos, index[i + j]).applyMatrix4(matrixWorld)
      const a = distance(corners[0]),
        b = distance(corners[1]),
        c = distance(corners[2])
      if (Math.min(a, b, c) >= 0 || Math.max(a, b, c) < 0) continue
      if (Math.min(corners[0].y, corners[1].y, corners[2].y) > ceiling) continue
      const heights = [a, b, c],
        hits = []
      for (let j = 0; j < 3; j++) {
        const k = (j + 1) % 3
        if (Math.min(heights[j], heights[k]) >= 0 || Math.max(heights[j], heights[k]) < 0) continue
        hits.push(
          T.MathUtils.lerp(corners[j][axis], corners[k][axis], heights[j] / (heights[j] - heights[k])),
        )
      }
      cuts.push([Math.min(...hits), Math.max(...hits)])
    }
  }
  const spans = []
  for (const [left, right] of cuts.sort((a, b) => a[0] - b[0])) {
    const last = spans.at(-1)
    if (!last || left > last[1] + 0.0001) spans.push([left, right])
    else last[1] = Math.max(last[1], right)
  }
  return spans
}

test('Rol 751 · nine waisted balusters per bay and continuous rails to the end plinths', () => {
  for (const mesh of on(closeCity)) {
    const waist = section([mesh], (p) => p.y - deck(0, p.z) - 0.91, 'z')
    const posts = waist.filter(([a, b]) => b - a > 0.4)
    assert.equal(posts.length, 32)
    for (let i = 1; i < posts.length; i++)
      assert.equal(waist.filter(([a, b]) => a > posts[i - 1][1] && b < posts[i][0]).length, 9)
    const cap = section([mesh], (p) => p.y - deck(0, p.z) - 1.214, 'z')
    assert.equal(cap.length, 1)
    assert.ok(cap[0][0] <= -54.83 && cap[0][1] >= 54.83)
  }
})

test('All 28 lamp shoes sit on the cap across their full 996 mm diameter', () => {
  const ray = new T.Raycaster()
  ray.layers.set(closeCity)
  const down = new T.Vector3(0, -1, 0)
  for (const mesh of on(closeCity)) mesh.geometry.computeBoundingBox()
  assert.equal(lampCentres.length, 7)
  for (const x of [-19.78, 19.78])
    for (const sign of [-1, 1])
      for (const distance of lampCentres) {
        const z = distance * sign,
          y = deck(0, z) + 1.42
        for (const [u, v] of [
          [0.498, 0],
          [-0.498, 0],
          [0, 0.498],
          [0, -0.498],
        ]) {
          ray.set(new T.Vector3(x + u, y + 0.25, z + v), down)
          const [hit] = ray.intersectObjects(on(closeCity), false)
          assert.ok(hit && Math.abs(hit.point.y - y) < 1e-5)
        }
      }
})

test('AFGC · 15 separate steel ribs and 1:17 rise over 107 m', () => {
  const ribs = section(on(underBridge), (p) => p.z - 0.01, 'x', archSoffit(0) + 0.42)
  assert.equal(ribs.length, 15)
  assert.ok(Math.abs(archSoffit(0) - archSoffit(53.5) - 107 / 17) < 1e-6)
})

test('Only fully occluded iron leaves the street view. Mirrors retain the low-detail mesh.', () => {
  const eye = new T.PerspectiveCamera()
  eye.layers.enable(closeCity)
  for (const sign of [-1, 1]) {
    eye.position.set(sign * 14, deck(0, 50) + 3.499, sign * 50)
    visibleIron(eye)
    assert.equal(eye.layers.isEnabled(underBridge), false)
    assert.equal(eye.layers.isEnabled(closeCity), true)
    eye.position.x = sign * 14.001
    visibleIron(eye)
    assert.equal(eye.layers.isEnabled(underBridge), true)
  }
  const p = on(underBridge)[0].geometry.attributes.position
  let high = -Infinity,
    far = 0
  for (let i = 0; i < p.count; i++) {
    far = Math.max(far, Math.abs(p.getX(i)))
    high = Math.max(high, p.getY(i) - deck(0, p.getZ(i)))
    assert.ok(Math.abs(p.getZ(i)) <= 53.85)
  }
  // The most exposed line of sight still meets the sill below its top.
  assert.ok(high <= -0.1 && far <= 20.65)
  assert.ok((3.5 * (far - 20) + high * 6) / (far - 14) < 0.29)
  for (const [layer, limit] of [
    [closeCity, 48000],
    [underBridge, 104000],
    [reflectedCity, 7600],
  ]) {
    const [left, right] = on(layer)
    assert.equal(left.geometry, right.geometry)
    assert.ok(left.geometry.index.count / 3 < limit)
    assert.ok(left.geometry.attributes.normal.array.every(Number.isFinite))
  }
})

test('DELZA walk · lamp culling preserves every offscreen caster and reflection', () => {
  const scene = new T.Scene(),
    update = bridgeLights(scene)
  const rows = (layer) => scene.children.filter((m) => m.isInstancedMesh && m.layers.isEnabled(layer))
  const eye = rows(closeCity),
    sun = rows(lampShadow),
    mirror = rows(reflectedCity)
  const triangles = (meshes) => meshes.reduce((t, m) => t + (m.count * m.geometry.index.count) / 3, 0)
  const keys = (meshes) =>
    meshes
      .flatMap((m) =>
        Array.from(
          { length: m.count },
          (_, i) =>
            m.geometry.id + ' ' + m.instanceMatrix.array.slice(16 * i + 12, 16 * i + 15).join(','),
        ),
      )
      .sort()
  const fixed = keys(mirror)
  assert.equal(fixed.length, 56)
  const camera = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  const frustum = new T.Frustum(),
    matrix = new T.Matrix4()
  const submit = () => {
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    update(camera.position, frustum)
  }
  const savings = []
  camera.rotation.x = (14 * Math.PI) / 180
  for (let i = 0; i <= 180; i++) {
    const z = 5.75 - i / 16
    camera.position.set(11.25, groundHeight(11.25, z) + 1.72, z)
    submit()
    assert.equal(
      sun.reduce((sum, m) => sum + m.count, 0),
      56,
    )
    assert.ok(triangles(eye) > 0)
    savings.push(triangles(sun) - triangles(eye))
  }
  assert.ok(savings.sort((a, b) => a - b)[90] > 140000)
  const all = keys(sun)
  camera.rotation.set(Math.PI / 2, 0, 0)
  submit()
  assert.equal(triangles(eye), 0)
  assert.deepEqual(keys(sun), all)
  assert.deepEqual(keys(mirror), fixed)
})

test('Outer flanges follow the variable rib section and run into both abutments', () => {
  const ray = new T.Raycaster()
  for (const layer of [underBridge, reflectedCity]) {
    ray.layers.set(layer)
    for (const x of [-19.65, 19.65]) {
      for (const z of [-53.74, -50.3, 0.01, 50.3, 53.74]) {
        // Shoot towards each flange from 10 cm outside the nominal section.
        const soffit = archSoffit(z)
        const top = soffit + 1 + 0.42 * (z / 53.5) ** 2
        for (const [y, sign] of [
          [soffit, 1],
          [top, -1],
        ]) {
          ray.set(new T.Vector3(x, y - sign * 0.1, z), new T.Vector3(0, sign, 0))
          const hits = ray.intersectObjects(on(layer), false)
          assert.ok(
            hits.some((h) => Math.abs(h.point.y - y) < 0.008),
            [layer, x, y, z],
          )
        }
      }
    }
  }
})

test('Rol 751 · steel bearings project above the continuous ledge at each bank', () => {
  const ray = new T.Raycaster()
  ray.layers.set(underBridge)
  const web = on(underBridge)
  const ribs = section(web, (p) => p.z - 0.01, 'x', archSoffit(0) + 0.42)
  const centres = ribs.map(([a, b]) => (a + b) / 2)
  const spring = archSoffit(53.5)
  for (const sign of [-1, 1]) {
    const hit = (x, y) => {
      ray.set(new T.Vector3(x, y, sign * 51), new T.Vector3(0, 0, sign))
      return ray.intersectObjects(web, false)[0]?.distance
    }
    // Below the last flange each rib centre has a support. The spaces
    // in between are open to the abutment, except at the waterline.
    for (const [i, x] of centres.entries()) {
      assert.ok(hit(x, spring - 0.29) < 2.55)
      if (!i) continue
      const gap = (x + centres[i - 1]) / 2
      assert.equal(hit(gap, spring - 0.29), undefined)
      assert.ok(hit(gap, spring - 0.808) < 2.55)
    }
  }
})

test('The two ends show transverse steel crosses behind the outside columns', () => {
  const ray = new T.Raycaster()
  ray.layers.set(underBridge)
  for (const side of [-1, 1])
    for (const direction of [-1, 1]) {
      const z = direction * 13.5 * ironPitch,
        lo = ribTop(z) - 0.111,
        hi = deck(0, z) - 0.925
      const gap = 19.78 / 7
      for (const u of [0.25, 0.75]) {
        const x = side * (6 + u) * gap
        const hit = (v) => {
          ray.set(new T.Vector3(x, lo + v * (hi - lo), z - 0.25), new T.Vector3(0, 0, 1))
          return ray.intersectObjects(scene.children, false)[0]?.distance < 0.5
        }
        assert.ok(hit(u) && hit(1 - u), 'incomplete diagonal pair')
        assert.ok(!hit(0.5), 'closed web')
      }
    }
})
