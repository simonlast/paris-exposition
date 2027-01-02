import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { britain } from '../src/places/britain/index.ts'
import { group, flush } from '../src/kit/kit.ts'
import { britishPlaster } from './britishScene.mjs'
import { places, rad, groundHeight } from '../src/world/model.ts'
import { findMatch } from '../src/archive/matches.ts'

const site = places.find((p) => p.ref === '76' && p.w > 40)
const meshes = []
group(0, 0, 1.75 - site.w / 2, 90, () => britain(site))
// The pooled chairs also add a holder that has no shape of its own.
flush({ add: (...items) => meshes.push(...items.filter((o) => o.geometry)) }, null)
const plaster = britishPlaster()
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
  assert.ok(portal.length > 0 && portal.length <= 20, 'finishes ' + portal.length)
  assert.ok(tris < 60000, 'triangles ' + tris)
})
test('The arch opens into the hall, with a real setback to the fanlight', () => {
  function z(x, y) {
    const ray = new T.Raycaster(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1))
    return ray.intersectObjects([...meshes, ...plaster], false)[0].point.z
  }
  assert.ok(z(0, 3.7) < -5)
  assert.ok(z(0.19, 2.02) < -3.9 && z(0.19, 2.02) > -5)
  assert.ok(z(0, 7.27) < -1.24)
  assert.ok(z(0, 7.27) < z(1.26, 7.27) - 0.14)
  assert.ok(z(0, 6) > -0.6)
})
const frame = new T.Matrix4()
  .makeRotationY(-site.rot * rad)
  .setPosition(site.x, 0, site.z)
  .multiply(new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(site.w / 2 - 1.75, 0, 0))
function camera(id) {
  const m = findMatch(id)
  const cam = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  cam.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  cam.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
  cam.projectionMatrix.elements[9] = m.shift * 2
  cam.updateMatrixWorld()
  return cam
}
test('British arch · measured roundels project onto both 2560 px plates', () => {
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
    const cam = camera(id)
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
test('British canopy · upper edge in both plates and seated end supports', () => {
  const edge = []
  const vertices = []
  for (const mesh of portal) {
    const pos = mesh.geometry.getAttribute('position')
    const model = new T.Matrix4()
    mesh.getMatrixAt(0, model)
    for (let k = 0; k < pos.count; k++) {
      const p = new T.Vector3().fromBufferAttribute(pos, k).applyMatrix4(model)
      if (p.y > 5.8 && p.y < 6.42 && p.z > -0.95) vertices.push(p)
    }
  }
  // Highest point in each vertical section of the projecting lip.
  for (let j = -8; j <= 8; j++) {
    const row = vertices.filter((p) => Math.abs(p.x - (1.74 * j) / 8) < 0.012)
    assert.ok(row.length)
    edge.push(row.reduce((p, q) => (p.y > q.y ? p : q)))
  }
  for (const [id, tip, limit, marks] of [
    [
      'A45534',
      1320,
      3.5,
      [
        [1015, 1055],
        [1035, 1052],
        [1060, 1047],
        [1095, 1031],
        [1125, 1025],
        [1155, 1021],
        [1165, 1021],
        [1180, 1022],
        [1205, 1027],
        [1220, 1030],
        [1280, 1049],
        [1315, 1053],
      ],
    ],
    [
      'A45536',
      2000,
      8,
      [
        [1805, 1009],
        [1835, 1012],
        [1860, 1006],
        [1895, 1001],
        [1910, 1001],
        [1920, 1003],
        [1945, 1015],
        [1980, 1051],
        [1990, 1054],
        [2000, 1057],
      ],
    ],
  ]) {
    const cam = camera(id)
    const lip = edge.map((v) => {
      const p = v.clone().applyMatrix4(frame).project(cam)
      return [1280 * (1 + p.x), 950 * (1 - p.y)]
    })
    const err = marks.map(([u, v]) => {
      const i = lip.findIndex(([x]) => x >= u)
      assert.ok(i > 0)
      const [x, y] = lip[i - 1]
      const [xx, yy] = lip[i]
      return y + ((u - x) / (xx - x)) * (yy - y) - v
    })
    const rms = Math.hypot(...err) / Math.sqrt(err.length)
    console.log(id, 'cap height RMS', rms.toFixed(2), 'tip x', lip.at(-1)[0].toFixed(1))
    assert.ok(rms < limit && Math.abs(lip.at(-1)[0] - tip) < 6)
  }

  // The dark socket of the leaning lance should reach the underside across its width.
  for (const side of [-1, 1]) {
    const x = 1.414 * side
    const hit = new T.Raycaster(new T.Vector3(x, 5.77, 0), new T.Vector3(0, 0, -1))
    const collar = hit.intersectObjects(portal)[0]
    const top = collar.object.geometry.attributes.position
    let y = -Infinity
    for (const i of [collar.face.a, collar.face.b, collar.face.c]) y = Math.max(y, top.getY(i))
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * i) / 4
      const p = new T.Vector3(x + 0.036 * Math.sin(angle), 5.77, -0.932 + 0.036 * Math.cos(angle))
      const up = new T.Raycaster(p, new T.Vector3(0, 1, 0))
      const seat = up.intersectObjects(portal)[0].point.y
      assert.ok(y >= seat && y - seat < 0.035)
    }
  }
})

test('British landing · one flush finish on the fifth tread and across the display floor', () => {
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0), 0, 0.08)
  const tint = new T.Color()
  // Stay below the furniture, crossing the old stair and both hall slabs.
  for (const x of [-1.38, -0.62, 0.076, 0.735, 1.392, -1.799, 1.799, -1.801, 1.801, -2.302, 2.302]) {
    const centre = Math.abs(x) < 1.8
    for (const z of [
      0.132, -0.941, -1.008, -1.01, -1.45, -1.782, -1.814, -2.67, -3.22, -4.75, -5.46, -6.158, -6.16,
    ]) {
      ray.ray.origin.set(x, 1.015, z)
      const hits = ray.intersectObjects(meshes, false)
      const top = hits.filter((hit) => Math.abs(hit.point.y - 1) < 0.0001)
      assert.equal(top.length, 1, 'exposed finish at ' + [x, z])
      const { object, instanceId } = top[0]
      object.getColorAt(instanceId, tint)
      const floor = centre && z < -1.009 && z > -6.159
      assert.equal(tint.getHex(), floor ? 0x564537 : 0xded4c2)
      if (floor)
        assert.ok(
          hits.some((hit) => Math.abs(hit.point.y - 0.97) < 0.0001),
          'support under inlay',
        )
    }
  }
})
