import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { workshop, acropoleZ } from '../src/boutiques.ts'
import { matches } from '../src/matches.ts'
import { deck, groundHeight, rad, places } from '../src/model.ts'

// Assemble the actual shop in its street frame without a renderer or textures.
const plate = matches.find((m) => m.id === 'A47195')
const frame = new T.Matrix4().makeRotationY(-Math.PI / 2).setPosition(8.5, deck(0, acropoleZ), acropoleZ)
const pane = new T.MeshStandardMaterial({ transparent: true })
const meshes = []
function put(shape, material, _color, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) {
  const mesh = new T.Mesh(shape, material)
  mesh.position.set(x, y, z)
  mesh.rotation.set(rx, ry, rz)
  mesh.scale.set(w, h, d)
  mesh.applyMatrix4(frame)
  mesh.updateMatrixWorld()
  meshes.push(mesh)
}
const shop = workshop(put, {
  opal: new T.MeshStandardMaterial(),
  glass: { acropole: { material: pane } },
})
shop.acropole()
// Also assemble the real masonry. A wall between the cases and the
// backing would pass a test of the shop alone.
const row = places.find((p) => p.kind === 'shops' && p.x > 0 && Math.abs(p.z - acropoleZ) < p.d / 2)
frame.makeTranslation(row.x, deck(0, row.z), row.z)
const start = meshes.length
shop.core(row, 0)
const core = meshes.slice(start)
test('Only the Acropole bay has a deep pocket. The opposite shop keeps its backing.', () => {
  const ray = new T.Raycaster()
  const distance = (z, direction = 1) => {
    ray.set(new T.Vector3(row.x - (direction * row.w) / 2, 2.2, z), new T.Vector3(direction, 0, 0))
    return ray.intersectObjects(core)[0]?.distance
  }
  assert.ok(distance(acropoleZ) > 3 && distance(acropoleZ) < 3.1)
  for (const z of [acropoleZ - 4, acropoleZ + 4]) {
    assert.ok(Math.abs(distance(z) - 1.82) < 1e-4)
    assert.ok(Math.abs(distance(z, -1) - 1.82) < 1e-4)
  }
  assert.ok(Math.abs(distance(acropoleZ, -1) - 1.82) < 1e-4)
})

function camera() {
  const c = new T.PerspectiveCamera(plate.fov, plate.aspect, 0.12, 2500)
  c.position.set(plate.x, groundHeight(plate.x, plate.z) + plate.eye, plate.z)
  c.rotation.set(plate.pitch * rad, -plate.yaw * rad, 0, 'YXZ')
  c.projectionMatrix.elements[9] = plate.shift * 2
  c.updateMatrixWorld()
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
  return c
}
test('A47195 folded glazing meets at the seven photographed head joints', () => {
  // Estimated centres in the native 1520 × 2048 scan, including the two outer stiles.
  const observed = [
    [267, 1048],
    [432, 1065],
    [625, 1060],
    [757, 1048],
    [912, 1062],
    [1110, 1052],
    [1261, 1043],
  ]
  const c = camera()
  const heads = meshes
    .filter((m) => m.material === pane)
    .map((m) => [-0.5, 0.5].map((x) => m.localToWorld(new T.Vector3(x, 0.5, 0))))
  assert.equal(heads.length, 6)
  const joints = [heads[0][0]]
  for (const [a, b] of heads) {
    assert.ok(a.distanceTo(joints.at(-1)) < 1e-6, 'Gap in folded glass')
    joints.push(b)
  }
  const errors = joints.map((p, i) => {
    const { x, y } = p.project(c)
    const [u, v] = observed[i]
    return (760 * (1 + x) - u) ** 2 + (1024 * (1 - y) - v) ** 2
  })
  const rms = Math.sqrt(errors.reduce((a, b) => a + b) / errors.length)
  assert.ok(rms < 8, 'Joint RMS ' + rms + ' px')
})

test('Both L feet and the bottom of E clear the projecting fascia from the plate and pavement', () => {
  const letters = meshes.find((m) => m.geometry.name === 'L ACROPOLE')
  assert.ok(letters)
  const ray = new T.Raycaster()
  for (const [x, z, h] of [
    [plate.x, plate.z, plate.eye],
    [5.58, -26.84, 1.72],
    [5.58, -21.4, 1.72],
    [5.68, -24.125, 1.72],
  ]) {
    const eye = new T.Vector3(x, groundHeight(x, z) + h, z)
    // Sample the lower strokes in normalized local lettering coordinates.
    for (const u of [-0.44, 0.35, 0.47])
      for (const v of [-0.48, -0.44, -0.4]) {
        const target = letters.localToWorld(new T.Vector3(u, v, 0.45))
        ray.set(eye, target.sub(eye).normalize())
        assert.ok(
          ray.intersectObjects(meshes)[0]?.object === letters,
          'Occluded base at ' + [x, z, u, v],
        )
      }
  }
})
test('A47195 rear surround lies behind the wire cap and projects to the recessed opening', () => {
  const c = camera()
  const ray = new T.Raycaster()
  function at(x, y) {
    ray.setFromCamera(new T.Vector2(x / 760 - 1, 1 - y / 1024), c)
    return ray.intersectObjects(meshes.filter((o) => o.material !== pane))[0]?.point.x - 8.5
  }
  // Clear of the foreground stiles. The photograph gives the reveal
  // edges at x692 and x873 and the sill at y1280. Only test depth order.
  for (const y of [1110, 1180, 1200]) {
    for (const [jamb, opening] of [
      [673, 707],
      [885, 856],
    ]) {
      const inner = at(opening, y)
      assert.ok(Number.isFinite(inner) && inner > at(jamb, y) + 0.12)
      assert.ok(inner > at(opening, 1290) + 0.12)
    }
  }
})
test('A47195 · upper shelf envelopes clear the hangers and follow the two light silhouettes', () => {
  const c = camera()
  const forms = meshes.filter((m) => m.geometry.name === 'Acropole upper shelf')
  assert.equal(forms.length, 2)
  const visible = meshes.filter((m) => m.material !== pane)
  const ray = new T.Raycaster()
  // Row limits read from the native scan. Glare and fine dark details
  // obscure the edges, especially at the small upper ends.
  const rows = [
    [1198, 331, 350, 1211, 1226],
    [1207, 327, 343, 1197, 1240],
    [1219, 318, 343, 1192, 1247],
    [1231, 315, 349, 1189, 1247],
    [1240, 314, 349, 1187, 1245],
  ]
  for (const [i, form] of forms.entries()) {
    const delta = []
    for (const [v, ...edges] of rows) {
      const hits = []
      for (let u = edges[2 * i] - 15; u <= edges[2 * i + 1] + 15; u++) {
        ray.setFromCamera(new T.Vector2((u + 0.5) / 760 - 1, 1 - (v + 0.5) / 1024), c)
        if (ray.intersectObjects(visible)[0]?.object === form) hits.push(u)
      }
      assert.ok(hits.length)
      delta.push(hits[0] - edges[2 * i], hits.at(-1) - edges[2 * i + 1])
    }
    const rms = Math.sqrt(delta.reduce((a, x) => a + x * x, 0) / delta.length)
    assert.ok(rms < 6, `Shelf ${i} outer silhouette RMS ${rms} px`)
    // The X axis runs into the case. Check the footprint in world XZ.
    const vertices = form.geometry.attributes.position
    const support = new T.Box3()
    const bounds = new T.Box3().setFromObject(form)
    for (let k = 0; k < vertices.count; k++) {
      if (vertices.getY(k) === 0)
        support.expandByPoint(form.localToWorld(new T.Vector3().fromBufferAttribute(vertices, k)))
    }
    assert.ok(!support.isEmpty())
    const rest = visible.filter((m) => m !== form)
    ray.set(support.getCenter(new T.Vector3()).add(new T.Vector3(0, 0.01, 0)), new T.Vector3(0, -1, 0))
    const { object, distance } = ray.intersectObjects(rest)[0]
    assert.ok(Math.abs(distance - 0.01) < 1e-5)
    assert.ok(new T.Box3().setFromObject(object).expandByScalar(1e-5).containsBox(support))
    for (const m of rest.filter((m) => m.geometry.type === 'CylinderGeometry'))
      assert.ok(!bounds.intersectsBox(new T.Box3().setFromObject(m)))
  }
})
