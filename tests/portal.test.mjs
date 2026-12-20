import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { britain } from '../src/britain.ts'
import { group, flush } from '../src/kit.ts'
import { places, rad, groundHeight } from '../src/model.ts'
import { findMatch } from '../src/matches.ts'

const site = places.find((p) => p.ref === '76' && p.w > 40)
const meshes = []
group(0, 0, 1.75 - site.w / 2, 90, () => britain(site))
flush({ add: (...items) => meshes.push(...items) }, null)
const portal = meshes.filter((mesh) => mesh.geometry.name === 'British entrance')
test('British entrance · no coincident fan triangles or collapsed wire normals', () => {
  let tris = 0
  const tri = new T.Triangle()
  for (const { geometry: g } of portal) {
    const { position, normal } = g.attributes,
      idx = g.index.array
    for (let i = 0; i < idx.length; i += 3) {
      tri.a.fromBufferAttribute(position, idx[i])
      tri.b.fromBufferAttribute(position, idx[i + 1])
      tri.c.fromBufferAttribute(position, idx[i + 2])
      assert.ok(tri.getArea() > 1e-9)
    }
    tris += idx.length / 3
    for (let i = 0; i < normal.count; i++)
      assert.ok(Math.abs(tri.a.fromBufferAttribute(normal, i).length() - 1) < 1e-5)
  }
  assert.ok(portal.length > 0 && portal.length <= 12)
  assert.ok(tris < 54000)
})
test('The arch opens into the hall, with a real setback to the fanlight', () => {
  function z(x, y) {
    const ray = new T.Raycaster(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1))
    return ray.intersectObjects(meshes, false)[0].point.z
  }
  assert.ok(z(0, 3.7) < -5)
  assert.ok(z(0.19, 2.02) < -3.9 && z(0.19, 2.02) > -5)
  assert.ok(z(0, 7.27) < -1.24)
  assert.ok(z(0, 7.27) < z(1.26, 7.27) - 0.14)
  assert.ok(z(0, 6) > -0.6)
})
test('British arch · measured roundels project onto both 2560 px plates', () => {
  const frame = new T.Matrix4()
    .makeRotationY(-site.rot * rad)
    .setPosition(site.x, 0, site.z)
    .multiply(new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(site.w / 2 - 1.75, 0, 0))
  // A disc is a triangle fan. Extract its centre from the built surface.
  const centres = []
  for (const mesh of portal) {
    const { attributes, index } = mesh.geometry
    const counts = new Uint16Array(attributes.position.count)
    for (const i of index.array) counts[i]++
    const transform = new T.Matrix4()
    mesh.getMatrixAt(0, transform)
    for (let i = 0; i < counts.length; i++)
      if (counts[i] === 32)
        centres.push(new T.Vector3().fromBufferAttribute(attributes.position, i).applyMatrix4(transform))
  }
  assert.equal(centres.length, 11)
  const right = centres.filter((p) => p.x > 1.27).sort((a, b) => b.y - a.y)
  assert.equal(right.length, 5)
  for (const [id, x, y, marks] of [
    [
      'A45534',
      863,
      620,
      [
        [427, 209],
        [481, 363],
        [481, 504],
        [483, 646],
        [483, 783],
      ],
    ],
    [
      'A45536',
      1902,
      711,
      [
        [124, 85],
        [160, 270],
        [165, 431],
        [165, 592],
        [165, 752],
      ],
    ],
  ]) {
    const m = findMatch(id)
    const cam = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
    cam.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
    cam.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
    cam.projectionMatrix.elements[9] = m.shift * 2
    cam.updateMatrixWorld()
    const errors = marks.map(([u, v], i) => {
      const p = right[i].clone().applyMatrix4(frame).project(cam)
      return Math.hypot((1 + p.x) * 1280 - x - u, (1 - p.y) * 950 - y - v)
    })
    const rms = Math.hypot(...errors) / Math.sqrt(marks.length)
    console.log(
      id,
      'setting centres',
      errors.map((v) => v.toFixed(1)),
      rms,
    )
    assert.ok(rms < 14)
  }
})
